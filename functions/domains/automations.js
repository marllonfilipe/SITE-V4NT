/**
 * Idempotent delivery boundary for queued customer notifications.
 * External providers are injected so the scheduler remains a thin adapter and
 * no notification logic is duplicated across callable functions.
 */
export function createAutomationRunner({ db, FieldValue, secrets, audit = null }) {
  const { resendApiKey, whatsappAccessToken, emailFrom, appBaseUrl, whatsappPhoneId, whatsappGraphVersion } = secrets;

  async function sendEmail(user) {
    if (!resendApiKey.value() || !user.email) return false;
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${resendApiKey.value()}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: emailFrom.value(),
        to: [user.email],
        subject: "Seu acesso VANT está disponível",
        text: `Olá, ${user.name || "aluno"}. Sua matrícula foi confirmada. Acesse ${appBaseUrl.value()}/marketplace.html para começar.`,
      }),
    });
    return response.ok;
  }

  async function sendWhatsApp(user) {
    if (!whatsappAccessToken.value() || !whatsappPhoneId.value() || !user.whatsappOptIn || !user.phone) return false;
    const version = /^v\d+\.\d+$/.test(whatsappGraphVersion.value()) ? whatsappGraphVersion.value() : "v22.0";
    const response = await fetch(`https://graph.facebook.com/${version}/${encodeURIComponent(whatsappPhoneId.value())}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${whatsappAccessToken.value()}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: user.phone,
        type: "template",
        template: { name: "vant_matricula_confirmada", language: { code: "pt_BR" } },
      }),
    });
    return response.ok;
  }

  return async function runAutomationQueue() {
    const snapshot = await db.collection("automationEvents").where("status", "==", "queued").limit(25).get();
    for (const eventSnapshot of snapshot.docs) {
      const event = eventSnapshot.data();
      const userSnapshot = await db.doc(`users/${event.uid}`).get();
      const user = userSnapshot.data() || {};
      try {
        const emailSent = event.channels?.includes("email") ? await sendEmail(user) : false;
        const whatsappSent = event.channels?.includes("whatsapp") ? await sendWhatsApp(user) : false;
        await eventSnapshot.ref.set({ status: "processed", emailSent, whatsappSent, processedAt: FieldValue.serverTimestamp() }, { merge: true });
        await audit?.record({ actorUid: event.uid || "system", actorRole: "system", action: "automation.dispatch", resource: eventSnapshot.id, result: "success", metadata: { emailSent, whatsappSent } });
      } catch (error) {
        const attempts = Number(event.attempts || 0) + 1;
        await eventSnapshot.ref.set({ status: attempts >= 5 ? "failed" : "queued", attempts, lastAttemptAt: FieldValue.serverTimestamp() }, { merge: true });
        await audit?.record({ actorUid: event.uid || "system", actorRole: "system", action: "automation.dispatch", resource: eventSnapshot.id, result: attempts >= 5 ? "failed" : "unavailable", metadata: { attempts, error: error?.message } });
      }
    }
  };
}
