import crypto from "node:crypto";
import { initializeApp } from "firebase-admin/app";
import { FieldValue, getFirestore, Timestamp } from "firebase-admin/firestore";
import { defineSecret, defineString } from "firebase-functions/params";
import { onSchedule } from "firebase-functions/v2/scheduler";
import { HttpsError, onCall, onRequest } from "firebase-functions/v2/https";

initializeApp();
const db = getFirestore();
const REGION = "southamerica-east1";

const mercadoPagoAccessToken = defineSecret("MERCADO_PAGO_ACCESS_TOKEN");
const mercadoPagoWebhookSecret = defineSecret("MERCADO_PAGO_WEBHOOK_SECRET");
const resendApiKey = defineSecret("RESEND_API_KEY");
const whatsappAccessToken = defineSecret("WHATSAPP_ACCESS_TOKEN");
const appBaseUrl = defineString("APP_BASE_URL", { default: "https://example.invalid" });
const webhookUrl = defineString("MERCADO_PAGO_WEBHOOK_URL", { default: "https://example.invalid/webhook" });
const emailFrom = defineString("EMAIL_FROM", { default: "VANT Academy <academy@example.invalid>" });
const whatsappPhoneId = defineString("WHATSAPP_PHONE_NUMBER_ID", { default: "" });
const whatsappGraphVersion = defineString("WHATSAPP_GRAPH_VERSION", { default: "v22.0" });

const cleanText = (value, max = 200) => String(value || "").trim().slice(0, max);
const validId = (value) => /^[A-Za-z0-9_-]{1,80}$/.test(String(value || ""));
const validUid = (value) => typeof value === "string" && value.length > 0 && value.length <= 128 && !value.includes("/");
const nowDate = () => new Date().toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });

function requireAuth(request) {
  if (!request.auth?.uid || !request.auth.token.email) throw new HttpsError("unauthenticated", "Entre novamente para continuar.");
  return { uid: request.auth.uid, email: String(request.auth.token.email) };
}

async function enforceCheckoutRate(uid) {
  const ref = db.doc(`rateLimits/checkout_${uid}`), now = Date.now(), windowMs = 5 * 60 * 1000;
  await db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(ref), data = snapshot.data() || {};
    const windowStart = Number(data.windowStart || now), count = now - windowStart < windowMs ? Number(data.count || 0) : 0;
    if (count >= 5) throw new HttpsError("resource-exhausted", "Muitas tentativas. Aguarde alguns minutos.");
    transaction.set(ref, { windowStart: count ? windowStart : now, count: count + 1, updatedAt: Timestamp.now() });
  });
}

function safePayer(raw, authEmail) {
  const payer = raw && typeof raw === "object" ? raw : {};
  const identification = payer.identification && typeof payer.identification === "object" ? {
    type: cleanText(payer.identification.type, 12),
    number: cleanText(payer.identification.number, 24).replace(/[^0-9A-Za-z]/g, ""),
  } : undefined;
  const address = payer.address && typeof payer.address === "object" ? {
    zip_code: cleanText(payer.address.zip_code || payer.address.zipCode, 12),
    street_name: cleanText(payer.address.street_name || payer.address.streetName, 120),
    street_number: cleanText(payer.address.street_number || payer.address.streetNumber, 20),
    neighborhood: cleanText(payer.address.neighborhood, 80),
    city: cleanText(payer.address.city, 80),
    federal_unit: cleanText(payer.address.federal_unit || payer.address.federalUnit, 4),
  } : undefined;
  return {
    email: authEmail,
    first_name: cleanText(payer.first_name || payer.firstName, 80),
    last_name: cleanText(payer.last_name || payer.lastName, 80),
    ...(identification?.type && identification?.number ? { identification } : {}),
    ...(address?.zip_code ? { address } : {}),
  };
}

function safePaymentForm(raw, authEmail) {
  if (!raw || typeof raw !== "object") throw new HttpsError("invalid-argument", "Dados do pagamento ausentes.");
  const paymentMethodId = cleanText(raw.payment_method_id, 40);
  if (!/^[a-z0-9_-]{2,40}$/i.test(paymentMethodId)) throw new HttpsError("invalid-argument", "Meio de pagamento inválido.");
  const token = cleanText(raw.token, 600);
  const installments = Math.max(1, Math.min(24, Number.parseInt(raw.installments, 10) || 1));
  const issuerId = cleanText(raw.issuer_id, 40);
  return {
    payment_method_id: paymentMethodId,
    installments,
    payer: safePayer(raw.payer, authEmail),
    ...(token ? { token } : {}),
    ...(issuerId ? { issuer_id: issuerId } : {}),
  };
}

async function pricing(courseId, couponCode, includeBump) {
  const courseSnapshot = await db.doc(`catalog/${courseId}`).get();
  if (!courseSnapshot.exists || courseSnapshot.data().published !== true) throw new HttpsError("not-found", "Mentoria indisponível.");
  const course = { id: courseId, ...courseSnapshot.data() }, courseCents = Number(course.priceCents);
  if (!Number.isSafeInteger(courseCents) || courseCents <= 0) throw new HttpsError("failed-precondition", "Preço da mentoria não configurado.");
  let bump = null, bumpCents = 0;
  if (includeBump) {
    const bumpSnapshot = await db.doc("products/order-bump").get();
    if (bumpSnapshot.exists && bumpSnapshot.data().active === true) {
      bump = bumpSnapshot.data(); bumpCents = Number(bump.priceCents) || 0;
    }
  }
  let discountPct = 0;
  const normalizedCoupon = cleanText(couponCode, 40).toUpperCase();
  if (normalizedCoupon) {
    const couponSnapshot = await db.doc(`coupons/${normalizedCoupon}`).get();
    const coupon = couponSnapshot.data();
    if (couponSnapshot.exists && coupon.active === true && (!coupon.expiresAt || coupon.expiresAt.toMillis() > Date.now())) {
      discountPct = Math.max(0, Math.min(100, Number(coupon.discountPct) || 0));
    }
  }
  const subtotalCents = courseCents + bumpCents;
  const totalCents = subtotalCents - Math.round(subtotalCents * discountPct / 100);
  return { course, bump, discountPct, totalCents };
}

async function mercadoPagoPayment(orderId, price, form, uid) {
  const payload = {
    ...form,
    transaction_amount: price.totalCents / 100,
    description: cleanText(price.course.title, 120),
    external_reference: orderId,
    notification_url: webhookUrl.value(),
    metadata: { order_id: orderId, uid, course_id: String(price.course.id || "") },
  };
  const response = await fetch("https://api.mercadopago.com/v1/payments", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${mercadoPagoAccessToken.value()}`,
      "Content-Type": "application/json",
      "X-Idempotency-Key": orderId,
    },
    body: JSON.stringify(payload),
  });
  const result = await response.json();
  if (!response.ok) throw new HttpsError("failed-precondition", "O provedor recusou a criação do pagamento.");
  return result;
}

async function persistPayment(orderId, payment, price, uid) {
  const status = cleanText(payment.status, 30), courseId = String(price.course.id);
  const orderPatch = {
    providerPaymentId: String(payment.id), status, statusDetail: cleanText(payment.status_detail, 80),
    updatedAt: FieldValue.serverTimestamp(),
  };
  const batch = db.batch();
  batch.set(db.doc(`orders/${orderId}`), orderPatch, { merge: true });
  batch.set(db.doc(`users/${uid}/orders/${orderId}`), {
    no: orderId, t: price.course.title, v: price.totalCents / 100, m: cleanText(payment.payment_type_id, 30),
    d: nowDate(), demo: false, ...orderPatch,
  }, { merge: true });
  if (status === "approved") {
    batch.set(db.doc(`users/${uid}/enrollments/${courseId}`), {
      courseId, orderId, active: true, purchasedAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(),
    }, { merge: true });
  }
  await batch.commit();
  if (status === "approved") {
    try {
      await db.doc(`automationEvents/enrollment_${orderId}`).create({
        kind: "matricula", uid, orderId, courseId, status: "queued", channels: ["email", "whatsapp"], attempts: 0,
        createdAt: FieldValue.serverTimestamp(),
      });
    } catch (error) {
      if (Number(error?.code) !== 6 && error?.code !== "already-exists") throw error;
    }
  }
}

export const processMarketplacePayment = onCall({ region: REGION, enforceAppCheck: true, consumeAppCheckToken: true, secrets: [mercadoPagoAccessToken] }, async (request) => {
  const { uid, email } = requireAuth(request), data = request.data || {}, courseId = String(data.courseId || "");
  if (!validId(courseId)) throw new HttpsError("invalid-argument", "Mentoria inválida.");
  await enforceCheckoutRate(uid);
  const price = await pricing(courseId, data.coupon, data.includeBump === true);
  const form = safePaymentForm(data.formData, email), orderId = crypto.randomUUID();
  await db.doc(`orders/${orderId}`).create({
    uid, courseId, expectedCents: price.totalCents, currency: "BRL", status: "creating", provider: "mercado_pago",
    createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(),
  });
  let payment;
  try {
    payment = await mercadoPagoPayment(orderId, price, form, uid);
  } catch (error) {
    await db.doc(`orders/${orderId}`).set({ status: "provider_error", updatedAt: FieldValue.serverTimestamp() }, { merge: true });
    throw error;
  }
  await persistPayment(orderId, payment, price, uid);
  const transaction = payment.point_of_interaction?.transaction_data || {};
  return {
    orderId, status: payment.status, statusDetail: payment.status_detail,
    qrCode: transaction.qr_code || "", qrCodeBase64: transaction.qr_code_base64 || "",
    ticketUrl: payment.transaction_details?.external_resource_url || "",
  };
});

const SUBSCRIPTION_PLANS = {
  start: { name: "VANT Pass Start", amount: 49, courseIds: ["2", "3", "7"], liveCredits: 0 },
  pro: { name: "VANT Pass Pro", amount: 99, courseIds: ["1", "2", "3", "4", "5", "7"], liveCredits: 1 },
  business: { name: "VANT Pass Business", amount: 199, courseIds: ["1", "2", "3", "4", "5", "6", "7", "8"], liveCredits: 2 },
};

async function getSubscriptionPlan(planId) {
  const fallback = SUBSCRIPTION_PLANS[planId];
  if (!fallback) return null;
  const snapshot = await db.doc(`subscriptionPlans/${planId}`).get();
  if (!snapshot.exists) return fallback;
  const value = snapshot.data();
  if (value.active !== true) return null;
  const courseIds = Array.isArray(value.courseIds) ? [...new Set(value.courseIds.map(String).filter(validId))].slice(0, 30) : [];
  const amount = Number(value.price), liveCredits = Number(value.liveCredits);
  if (!courseIds.length || !Number.isFinite(amount) || amount <= 0 || amount > 100000) throw new HttpsError("failed-precondition", "Configuração do plano inválida.");
  return {
    name: cleanText(value.name || fallback.name, 60),
    amount: Math.round(amount * 100) / 100,
    courseIds,
    liveCredits: Number.isFinite(liveCredits) ? Math.max(0, Math.min(20, Math.round(liveCredits))) : fallback.liveCredits,
  };
}

function subscriptionPeriod(value) {
  const parsed = new Date(value || Date.now() + 30 * 86400000);
  const safeDate = Number.isFinite(parsed.getTime()) && parsed.getTime() > Date.now() ? parsed : new Date(Date.now() + 30 * 86400000);
  return { currentPeriodEnd: safeDate.toISOString(), expiresAt: Timestamp.fromDate(safeDate) };
}

export const processMarketplaceSubscription = onCall({ region: REGION, enforceAppCheck: true, consumeAppCheckToken: true, secrets: [mercadoPagoAccessToken] }, async (request) => {
  const { uid, email } = requireAuth(request), data = request.data || {}, planId = cleanText(data.planId, 20), plan = await getSubscriptionPlan(planId);
  if (!plan) throw new HttpsError("invalid-argument", "Plano de assinatura inválido.");
  const cardToken = cleanText(data.cardToken, 600), paymentMethodId = cleanText(data.paymentMethodId, 40);
  if (!cardToken || !/^[a-z0-9_-]{2,40}$/i.test(paymentMethodId)) throw new HttpsError("invalid-argument", "Dados tokenizados do cartão incompletos.");
  await enforceCheckoutRate(uid);
  const subscriptionId = crypto.randomUUID();
  const response = await fetch("https://api.mercadopago.com/preapproval", {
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
  const provider = await response.json();
  if (!response.ok || !validId(provider.id) || provider.status !== "authorized") throw new HttpsError("failed-precondition", "O provedor não autorizou a assinatura.");
  const period = subscriptionPeriod(provider.next_payment_date);
  const record = {
    subscriptionId,
    providerSubscriptionId: String(provider.id),
    provider: "mercado_pago",
    planId,
    status: "active",
    courseIds: plan.courseIds,
    liveCredits: plan.liveCredits,
    ...period,
    updatedAt: FieldValue.serverTimestamp(),
    createdAt: FieldValue.serverTimestamp(),
  };
  const batch = db.batch();
  batch.set(db.doc(`users/${uid}/subscriptions/current`), record, { merge: false });
  batch.set(db.doc(`subscriptionIndex/${provider.id}`), { uid, subscriptionId, planId, providerSubscriptionId: String(provider.id), createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() }, { merge: false });
  await batch.commit();
  return { subscriptionId, planId, status: "active", currentPeriodEnd: period.currentPeriodEnd };
});

export const cancelMarketplaceSubscription = onCall({ region: REGION, enforceAppCheck: true, consumeAppCheckToken: true, secrets: [mercadoPagoAccessToken] }, async (request) => {
  const { uid } = requireAuth(request), ref = db.doc(`users/${uid}/subscriptions/current`), snapshot = await ref.get(), subscription = snapshot.data();
  if (!snapshot.exists || subscription?.status !== "active" || !validId(subscription.providerSubscriptionId)) throw new HttpsError("failed-precondition", "Nenhuma assinatura ativa foi encontrada.");
  const response = await fetch(`https://api.mercadopago.com/preapproval/${encodeURIComponent(subscription.providerSubscriptionId)}`, {
    method: "PUT",
    headers: { Authorization: `Bearer ${mercadoPagoAccessToken.value()}`, "Content-Type": "application/json" },
    body: JSON.stringify({ status: "canceled" }),
  });
  const provider = await response.json();
  if (!response.ok || !["cancelled", "canceled"].includes(String(provider.status))) throw new HttpsError("failed-precondition", "O provedor não confirmou o cancelamento.");
  const batch = db.batch(), now = Timestamp.now();
  batch.set(ref, { status: "cancelled", liveCredits: 0, expiresAt: now, currentPeriodEnd: now.toDate().toISOString(), updatedAt: FieldValue.serverTimestamp() }, { merge: true });
  batch.set(db.doc(`subscriptionIndex/${subscription.providerSubscriptionId}`), { status: "cancelled", updatedAt: FieldValue.serverTimestamp() }, { merge: true });
  await batch.commit();
  return { status: "cancelled" };
});

function verifyWebhook(req, dataId) {
  const signature = String(req.get("x-signature") || ""), requestId = String(req.get("x-request-id") || "");
  const parts = Object.fromEntries(signature.split(",").map((part) => part.trim().split("=", 2)));
  if (!parts.ts || !parts.v1 || !requestId) return false;
  const timestamp = Number(parts.ts), seconds = timestamp > 1e12 ? timestamp / 1000 : timestamp;
  if (!Number.isFinite(seconds) || Math.abs(Date.now() / 1000 - seconds) > 600) return false;
  const manifest = `id:${String(dataId).toLowerCase()};request-id:${requestId};ts:${parts.ts};`;
  const expected = crypto.createHmac("sha256", mercadoPagoWebhookSecret.value()).update(manifest).digest("hex");
  const supplied = String(parts.v1);
  return expected.length === supplied.length && crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(supplied));
}

async function fetchPayment(paymentId) {
  const response = await fetch(`https://api.mercadopago.com/v1/payments/${encodeURIComponent(paymentId)}`, {
    headers: { Authorization: `Bearer ${mercadoPagoAccessToken.value()}` },
  });
  if (!response.ok) throw new Error("Payment lookup failed");
  return response.json();
}

async function fetchMercadoResource(path) {
  const response = await fetch(`https://api.mercadopago.com/${path}`, { headers: { Authorization: `Bearer ${mercadoPagoAccessToken.value()}` } });
  if (!response.ok) throw new Error("Provider lookup failed");
  return response.json();
}

async function syncProviderSubscription(provider, invoice = null) {
  if (!validId(provider?.id)) throw new Error("Invalid subscription");
  const indexRef = db.doc(`subscriptionIndex/${provider.id}`), indexSnapshot = await indexRef.get(), index = indexSnapshot.data(), plan = await getSubscriptionPlan(index?.planId);
  if (!indexSnapshot.exists || !validUid(index?.uid) || !validId(index?.subscriptionId) || !plan) throw new Error("Unknown subscription");
  if (String(provider.external_reference || "") !== index.subscriptionId) throw new Error("Subscription reference mismatch");
  if (invoice) {
    const paid = invoice.payment?.status === "approved", amount = Math.round(Number(invoice.transaction_amount) * 100);
    if (invoice.currency_id !== "BRL" || amount !== Math.round(plan.amount * 100)) throw new Error("Subscription amount mismatch");
    if (!paid) return { ignored: true, index };
  }
  const active = provider.status === "authorized", period = active ? subscriptionPeriod(provider.next_payment_date) : { currentPeriodEnd: new Date().toISOString(), expiresAt: Timestamp.now() };
  const ref = db.doc(`users/${index.uid}/subscriptions/current`), current = await ref.get();
  if (!current.exists || current.data()?.subscriptionId !== index.subscriptionId || current.data()?.providerSubscriptionId !== String(provider.id)) throw new Error("Subscription owner mismatch");
  const update = { status: active ? "active" : "inactive", ...period, updatedAt: FieldValue.serverTimestamp() };
  if (invoice && active) update.liveCredits = plan.liveCredits;
  const batch = db.batch();
  batch.set(ref, update, { merge: true });
  batch.set(indexRef, { status: update.status, currentPeriodEnd: period.currentPeriodEnd, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
  await batch.commit();
  return { ignored: false, index };
}

async function handleSubscriptionWebhook(topic, resourceId) {
  let provider, invoice = null;
  if (topic === "subscription_authorized_payment") {
    invoice = await fetchMercadoResource(`authorized_payments/${encodeURIComponent(resourceId)}`);
    if (!validId(invoice.preapproval_id)) throw new Error("Invalid preapproval");
    provider = await fetchMercadoResource(`preapproval/${encodeURIComponent(invoice.preapproval_id)}`);
  } else {
    provider = await fetchMercadoResource(`preapproval/${encodeURIComponent(resourceId)}`);
  }
  const eventRef = db.doc(`webhookEvents/subscription_${resourceId}_${cleanText(topic, 40)}`), previous = await eventRef.get();
  if (previous.data()?.status === "processed") return "Duplicate";
  await eventRef.set({ resourceId, topic, status: "received", updatedAt: FieldValue.serverTimestamp() }, { merge: true });
  const result = await syncProviderSubscription(provider, invoice);
  await eventRef.set({ status: "processed", ignored: result.ignored, processedAt: FieldValue.serverTimestamp() }, { merge: true });
  return "OK";
}

export const mercadoPagoWebhook = onRequest({ region: REGION, secrets: [mercadoPagoAccessToken, mercadoPagoWebhookSecret] }, async (req, res) => {
  if (req.method !== "POST") { res.status(405).send("Method Not Allowed"); return; }
  const paymentId = String(req.query["data.id"] || req.body?.data?.id || ""), topic = cleanText(req.query.type || req.body?.type, 50);
  if (!validId(paymentId) || !verifyWebhook(req, paymentId)) { res.status(401).send("Invalid signature"); return; }
  try {
    if (["subscription_preapproval", "subscription_authorized_payment"].includes(topic)) {
      res.status(200).send(await handleSubscriptionWebhook(topic, paymentId)); return;
    }
    if (topic && topic !== "payment") { res.status(202).send("Ignored topic"); return; }
    const payment = await fetchPayment(paymentId), orderId = String(payment.external_reference || "");
    if (!validId(orderId)) { res.status(202).send("Ignored"); return; }
    const orderRef = db.doc(`orders/${orderId}`), orderSnapshot = await orderRef.get();
    if (!orderSnapshot.exists) { res.status(202).send("Unknown order"); return; }
    const order = orderSnapshot.data(), paidCents = Math.round(Number(payment.transaction_amount) * 100);
    if (payment.currency_id !== "BRL" || paidCents !== Number(order.expectedCents)) {
      await orderRef.set({ status: "manual_review", securityReason: "amount_or_currency_mismatch", updatedAt: FieldValue.serverTimestamp() }, { merge: true });
      res.status(202).send("Review required"); return;
    }
    const eventRef = db.doc(`webhookEvents/payment_${paymentId}_${cleanText(payment.status, 30)}`);
    const previousEvent = await eventRef.get();
    if (previousEvent.data()?.status === "processed") { res.status(200).send("Duplicate"); return; }
    await eventRef.set({ paymentId, orderId, status: "received", updatedAt: FieldValue.serverTimestamp() }, { merge: true });
    const courseSnapshot = await db.doc(`catalog/${order.courseId}`).get();
    const price = { course: { id: order.courseId, title: courseSnapshot.data()?.title || "Mentoria VANT" }, totalCents: order.expectedCents };
    await persistPayment(orderId, payment, price, order.uid);
    await eventRef.set({ status: "processed", processedAt: FieldValue.serverTimestamp() }, { merge: true });
    res.status(200).send("OK");
  } catch { res.status(500).send("Temporary failure"); }
});

async function sendEmail(event, user) {
  if (!resendApiKey.value() || !user.email) return false;
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${resendApiKey.value()}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: emailFrom.value(), to: [user.email], subject: "Seu acesso VANT está disponível", text: `Olá, ${user.name || "aluno"}. Sua matrícula foi confirmada. Acesse ${appBaseUrl.value()}/marketplace.html para começar.` }),
  });
  return response.ok;
}

async function sendWhatsApp(event, user) {
  if (!whatsappAccessToken.value() || !whatsappPhoneId.value() || !user.whatsappOptIn || !user.phone) return false;
  const version = /^v\d+\.\d+$/.test(whatsappGraphVersion.value()) ? whatsappGraphVersion.value() : "v22.0";
  const response = await fetch(`https://graph.facebook.com/${version}/${encodeURIComponent(whatsappPhoneId.value())}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${whatsappAccessToken.value()}`, "Content-Type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", to: user.phone, type: "template", template: { name: "vant_matricula_confirmada", language: { code: "pt_BR" } } }),
  });
  return response.ok;
}

export const dispatchMarketplaceAutomations = onSchedule({ region: REGION, schedule: "every 5 minutes", timeZone: "America/Sao_Paulo", secrets: [resendApiKey, whatsappAccessToken] }, async () => {
  const snapshot = await db.collection("automationEvents").where("status", "==", "queued").limit(25).get();
  for (const eventSnapshot of snapshot.docs) {
    const event = eventSnapshot.data(), userSnapshot = await db.doc(`users/${event.uid}`).get(), user = userSnapshot.data() || {};
    try {
      const emailSent = event.channels?.includes("email") ? await sendEmail(event, user) : false;
      const whatsappSent = event.channels?.includes("whatsapp") ? await sendWhatsApp(event, user) : false;
      await eventSnapshot.ref.set({ status: "processed", emailSent, whatsappSent, processedAt: FieldValue.serverTimestamp() }, { merge: true });
    } catch {
      const attempts = Number(event.attempts || 0) + 1;
      await eventSnapshot.ref.set({ status: attempts >= 5 ? "failed" : "queued", attempts, lastAttemptAt: FieldValue.serverTimestamp() }, { merge: true });
    }
  }
});
