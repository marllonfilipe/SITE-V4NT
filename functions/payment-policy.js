import crypto from "node:crypto";

const REVERSAL_STATUSES = new Set(["cancelled", "refunded", "charged_back"]);
const PAYMENT_STATUSES = new Set(["pending", "in_process", "approved", "rejected", ...REVERSAL_STATUSES]);

export function validAttemptId(value) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(value || ""));
}

export function checkoutFingerprint(value) {
  return crypto.createHash("sha256").update(JSON.stringify(value)).digest("hex");
}

export function checkoutAttemptDecision({ previous, lock, attemptId, uid, kind, fingerprint, now }) {
  if (previous) {
    if (previous.uid !== uid || previous.kind !== kind || previous.fingerprint !== fingerprint) return "forbidden";
    if (previous.status === "completed" && previous.result) return "replay";
    if (previous.status === "blocked") return "blocked";
    if (previous.status === "processing" && Number(previous.leaseUntil || 0) > now) return "in_progress";
    if (Number(previous.attempts || 0) >= 3) return "exhausted";
  }
  if (lock && lock.attemptId !== attemptId && lock.status === "processing" && Number(lock.leaseUntil || 0) > now) return "concurrent";
  return "process";
}

export function paymentTransition(currentStatus, nextStatus) {
  const current = String(currentStatus || "creating"), next = String(nextStatus || "");
  if (!PAYMENT_STATUSES.has(next)) return { apply: false, grant: false, revoke: false };
  if (REVERSAL_STATUSES.has(current)) return { apply: current === next, grant: false, revoke: current === next };
  if (REVERSAL_STATUSES.has(next)) return { apply: true, grant: false, revoke: true };
  if (current === "approved" && next !== "approved") return { apply: false, grant: false, revoke: false };
  return { apply: true, grant: next === "approved", revoke: false };
}

export function validProviderPayment(payment, order) {
  const paidCents = Math.round(Number(payment?.transaction_amount) * 100);
  return /^[A-Za-z0-9_-]{1,80}$/.test(String(payment?.id || ""))
    && PAYMENT_STATUSES.has(String(payment?.status || ""))
    && payment?.currency_id === "BRL"
    && Number.isSafeInteger(paidCents)
    && paidCents === Number(order?.expectedCents)
    && String(payment?.external_reference || "") === String(order?.orderId || "")
    && String(payment?.metadata?.order_id || "") === String(order?.orderId || "")
    && String(payment?.metadata?.uid || "") === String(order?.uid || "");
}

function safeProviderUrl(value) {
  try {
    const parsed = new URL(String(value || ""));
    const host = parsed.hostname.toLowerCase();
    return parsed.protocol === "https:" && (host === "mercadopago.com" || host.endsWith(".mercadopago.com") || host === "mercadopago.com.br" || host.endsWith(".mercadopago.com.br"))
      ? parsed.toString().slice(0, 500) : "";
  } catch { return ""; }
}

export function safeCheckoutResult(orderId, payment) {
  const transaction = payment?.point_of_interaction?.transaction_data || {};
  const qrCode = String(transaction.qr_code || "").slice(0, 1500);
  const qrCandidate = String(transaction.qr_code_base64 || "");
  const ticketCandidate = String(payment?.transaction_details?.external_resource_url || "");
  return {
    orderId: String(orderId),
    status: PAYMENT_STATUSES.has(String(payment?.status || "")) ? String(payment.status) : "rejected",
    statusDetail: String(payment?.status_detail || "").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 80),
    qrCode,
    qrCodeBase64: /^[A-Za-z0-9+/=]{1,200000}$/.test(qrCandidate) ? qrCandidate : "",
    ticketUrl: safeProviderUrl(ticketCandidate),
  };
}
