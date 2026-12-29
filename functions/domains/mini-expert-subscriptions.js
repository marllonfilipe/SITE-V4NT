// Domínio de assinaturas recorrentes dos planos de Mini Experts (Mercado Pago preapproval + liberação de especialistas).
export const MINI_EXPERT_PLAN_DEFAULTS = {
  "mini-start": { name: "Mini Experts Inicial", amount: 297, maxExperts: 1, expertIds: ["pipeline-strategist"] },
  "mini-pro": { name: "Mini Experts Profissional", amount: 497, maxExperts: 3, expertIds: ["pipeline-strategist", "outbound-copilot", "crm-architect"] },
  "mini-business": { name: "Mini Experts Empresas", amount: 897, maxExperts: 7, expertIds: ["pipeline-strategist", "outbound-copilot", "crm-architect"] },
};

export function createMiniExpertSubscriptionsService({
  db, FieldValue, HttpsError, requireAuth, enforceCheckoutRate, checkoutFingerprint,
  beginCheckoutAttempt, completedCheckoutResult, failCheckoutAttempt, blockCheckoutAttempt,
  subscriptionPeriod, mercadoPagoAccessToken, appBaseUrl, audit, validId, cleanText,
}) {
  async function getMiniExpertPlan(planId) {
    const fallback = MINI_EXPERT_PLAN_DEFAULTS[planId];
    const snapshot = await db.doc(`subscriptionPlans/${planId}`).get();
    if (!snapshot.exists) return fallback || null;
    const value = snapshot.data();
    if (value.active !== true || (value.kind && value.kind !== "mini_expert")) return null;
    const amount = Number(value.price);
    if (!Number.isFinite(amount) || amount <= 0 || amount > 100000) throw new HttpsError("failed-precondition", "Configuração do plano Mini Expert inválida.");
    const expertIds = Array.isArray(value.expertIds) && value.expertIds.length
      ? [...new Set(value.expertIds.map(String).filter(validId))].slice(0, 30)
      : (fallback?.expertIds || []);
    return { name: cleanText(value.name || fallback?.name || planId, 60), amount: Math.round(amount * 100) / 100, expertIds };
  }

  async function hasMiniExpertSubscriptionAccess(uid, expertId) {
    const subSnap = await db.doc(`users/${uid}/subscriptions/mini-experts`).get();
    if (!subSnap.exists) return false;
    const sub = subSnap.data();
    if (sub?.status !== "active" || Number(sub?.expiresAt?.toMillis?.() || 0) <= Date.now()) return false;
    const linked = Array.isArray(sub.expertIds) ? sub.expertIds.map(String) : [];
    return linked.includes(String(expertId)) || linked.includes("*");
  }

  async function processMiniExpertSubscription(request) {
    const { uid, email } = requireAuth(request), data = request.data || {}, planId = cleanText(data.planId, 30), attemptId = String(data.attemptId || "");
    const completed = await completedCheckoutResult(attemptId, "mini_expert_subscription", uid);
    if (completed) return completed;
    const plan = await getMiniExpertPlan(planId);
    if (!plan) throw new HttpsError("invalid-argument", "Plano de Mini Experts inválido.");
    const cardToken = cleanText(data.cardToken, 600), paymentMethodId = cleanText(data.paymentMethodId, 40);
    if (!cardToken || !/^[a-z0-9_-]{2,40}$/i.test(paymentMethodId)) throw new HttpsError("invalid-argument", "Dados tokenizados do cartão incompletos.");
    const current = await db.doc(`users/${uid}/subscriptions/mini-experts`).get();
    if (current.exists && current.data()?.status === "active" && Number(current.data()?.expiresAt?.toMillis?.() || 0) > Date.now()) {
      throw new HttpsError("already-exists", "Esta conta já possui uma assinatura ativa de Mini Experts.");
    }
    const fingerprint = checkoutFingerprint({ uid, planId, amount: plan.amount, currency: "BRL", kind: "mini_expert_subscription" });
    const userLock = checkoutFingerprint({ uid, kind: "mini_expert_subscription" });
    const attempt = await beginCheckoutAttempt({
      attemptId, kind: "mini_expert_subscription", uid, fingerprint, lockKey: userLock,
      pendingResult: { subscriptionId: attemptId, planId, status: "pending", currentPeriodEnd: "", expertIds: plan.expertIds },
    });
    if (attempt.mode !== "process") return attempt.result;
    try { await enforceCheckoutRate(uid); } catch (error) {
      await failCheckoutAttempt(attempt.attemptRef, "", attempt.lockRef);
      throw error;
    }
    const subscriptionId = attemptId;
    let response, provider;
    try {
      response = await fetch("https://api.mercadopago.com/preapproval", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${mercadoPagoAccessToken.value()}`,
          "Content-Type": "application/json",
          "X-Idempotency-Key": subscriptionId,
        },
        body: JSON.stringify({
          reason: plan.name,
          external_reference: subscriptionId,
          payer_email: email,
          card_token_id: cardToken,
          auto_recurring: { frequency: 1, frequency_type: "months", transaction_amount: plan.amount, currency_id: "BRL" },
          back_url: `${appBaseUrl.value().replace(/\/$/, "")}/marketplace.html`,
          status: "authorized",
        }),
      });
      provider = await response.json();
    } catch (error) {
      await failCheckoutAttempt(attempt.attemptRef, "", attempt.lockRef);
      throw error;
    }
    const providerAmount = Number(provider?.auto_recurring?.transaction_amount), providerCurrency = String(provider?.auto_recurring?.currency_id || "");
    if (!response.ok || !validId(provider.id) || provider.status !== "authorized" || String(provider.external_reference || "") !== subscriptionId
      || providerCurrency !== "BRL" || Math.round(providerAmount * 100) !== Math.round(plan.amount * 100)) {
      await blockCheckoutAttempt(attempt.attemptRef, attempt.lockRef, "provider_contract_mismatch");
      throw new HttpsError("failed-precondition", "O provedor não autorizou a assinatura de Mini Experts com os valores esperados.");
    }
    const period = subscriptionPeriod(provider.next_payment_date);
    const record = {
      subscriptionId, providerSubscriptionId: String(provider.id), provider: "mercado_pago", kind: "mini_expert",
      planId, status: "active", expertIds: plan.expertIds, ...period,
      updatedAt: FieldValue.serverTimestamp(), createdAt: FieldValue.serverTimestamp(),
    };
    const result = { subscriptionId, planId, status: "active", currentPeriodEnd: period.currentPeriodEnd, expertIds: plan.expertIds };
    await db.runTransaction(async (transaction) => {
      const subRef = db.doc(`users/${uid}/subscriptions/mini-experts`);
      const curSnap = await transaction.get(subRef);
      if (curSnap.exists && curSnap.data()?.status === "active" && curSnap.data()?.subscriptionId !== subscriptionId) {
        throw new HttpsError("already-exists", "Outra assinatura de Mini Experts já foi ativada para esta conta.");
      }
      transaction.set(subRef, record, { merge: false });
      transaction.set(db.doc(`subscriptionIndex/${provider.id}`), { uid, subscriptionId, planId, kind: "mini_expert", providerSubscriptionId: String(provider.id), createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() }, { merge: false });
      for (const expertId of plan.expertIds) {
        transaction.set(db.doc(`users/${uid}/expertEntitlements/${expertId}`), { expertId, active: true, source: "mini_expert_subscription", planId, subscriptionId, grantedAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() }, { merge: true });
      }
      transaction.set(attempt.attemptRef, { status: "completed", result, providerSubscriptionId: String(provider.id), leaseUntil: 0, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
      transaction.set(attempt.lockRef, { status: "released", leaseUntil: 0, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
    });
    await audit.record({ actorUid: uid, actorRole: "student", action: "mini_expert_subscription.activated", resource: subscriptionId, result: "success", metadata: { planId, expertIds: plan.expertIds } });
    return result;
  }

  async function cancelMiniExpertSubscription(request) {
    const { uid } = requireAuth(request);
    const subRef = db.doc(`users/${uid}/subscriptions/mini-experts`), snap = await subRef.get();
    if (!snap.exists) throw new HttpsError("not-found", "Assinatura de Mini Experts não encontrada.");
    const sub = snap.data();
    if (sub.status === "cancelled") return { status: "cancelled" };
    if (validId(sub.providerSubscriptionId)) {
      const response = await fetch(`https://api.mercadopago.com/preapproval/${sub.providerSubscriptionId}`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${mercadoPagoAccessToken.value()}`, "Content-Type": "application/json" },
        body: JSON.stringify({ status: "canceled" }),
      });
      if (!response.ok) throw new HttpsError("failed-precondition", "Não foi possível cancelar a assinatura no provedor.");
    }
    const batch = db.batch();
    batch.set(subRef, { status: "cancelled", cancelledAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() }, { merge: true });
    const entsSnap = await db.collection(`users/${uid}/expertEntitlements`).where("source", "==", "mini_expert_subscription").get();
    entsSnap.docs.forEach((doc) => batch.set(doc.ref, { active: false, revokedAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() }, { merge: true }));
    await batch.commit();
    await audit.record({ actorUid: uid, actorRole: "student", action: "mini_expert_subscription.cancelled", resource: String(sub.subscriptionId || "mini-experts"), result: "success", metadata: { planId: sub.planId || "" } });
    return { status: "cancelled" };
  }

  return { getMiniExpertPlan, hasMiniExpertSubscriptionAccess, processMiniExpertSubscription, cancelMiniExpertSubscription };
}
