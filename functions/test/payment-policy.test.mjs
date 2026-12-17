import assert from "node:assert/strict";
import test from "node:test";
import { checkoutAttemptDecision, checkoutFingerprint, paymentTransition, safeCheckoutResult, validAttemptId, validProviderPayment } from "../payment-policy.js";

const attemptId = "123e4567-e89b-42d3-a456-426614174000";

test("accepts only UUID v4 checkout attempts and creates stable fingerprints", () => {
  assert.equal(validAttemptId(attemptId), true);
  assert.equal(validAttemptId("order-1"), false);
  assert.equal(checkoutFingerprint({ uid: "a", product: "1" }), checkoutFingerprint({ uid: "a", product: "1" }));
  assert.notEqual(checkoutFingerprint({ uid: "a", product: "1" }), checkoutFingerprint({ uid: "a", product: "2" }));
});

test("replays completed attempts and rejects concurrent checkout locks", () => {
  const base = { attemptId, uid: "student-a", kind: "payment", fingerprint: "fingerprint", now: 1000 };
  assert.equal(checkoutAttemptDecision({
    ...base,
    previous: { uid: base.uid, kind: base.kind, fingerprint: base.fingerprint, status: "completed", result: { status: "approved" } },
    lock: null,
  }), "replay");
  assert.equal(checkoutAttemptDecision({
    ...base, previous: null,
    lock: { attemptId: "another-attempt", status: "processing", leaseUntil: 2000 },
  }), "concurrent");
  assert.equal(checkoutAttemptDecision({
    ...base,
    previous: { uid: base.uid, kind: base.kind, fingerprint: base.fingerprint, status: "processing", leaseUntil: 2000, attempts: 1 },
    lock: null,
  }), "in_progress");
});

test("payment state machine ignores stale events and revokes reversals", () => {
  assert.deepEqual(paymentTransition("pending", "approved"), { apply: true, grant: true, revoke: false });
  assert.deepEqual(paymentTransition("approved", "pending"), { apply: false, grant: false, revoke: false });
  assert.deepEqual(paymentTransition("approved", "refunded"), { apply: true, grant: false, revoke: true });
  assert.deepEqual(paymentTransition("charged_back", "approved"), { apply: false, grant: false, revoke: false });
});

test("provider payment must match amount, currency, order and owner", () => {
  const order = { orderId: attemptId, uid: "student-a", expectedCents: 22900 };
  const payment = {
    id: "123", status: "approved", transaction_amount: 229, currency_id: "BRL", external_reference: attemptId,
    metadata: { order_id: attemptId, uid: "student-a" },
  };
  assert.equal(validProviderPayment(payment, order), true);
  assert.equal(validProviderPayment({ ...payment, transaction_amount: 1 }, order), false);
  assert.equal(validProviderPayment({ ...payment, currency_id: "USD" }, order), false);
  assert.equal(validProviderPayment({ ...payment, external_reference: "other" }, order), false);
  assert.equal(validProviderPayment({ ...payment, metadata: { ...payment.metadata, uid: "attacker" } }, order), false);
});

test("checkout response keeps only bounded provider fields", () => {
  const result = safeCheckoutResult(attemptId, {
    status: "approved", status_detail: "accredited<script>",
    point_of_interaction: { transaction_data: { qr_code: "pix-code", qr_code_base64: "QUJDRA==" } },
    transaction_details: { external_resource_url: "javascript:alert(1)" },
  });
  assert.equal(result.status, "approved");
  assert.equal(result.statusDetail.includes("<"), false);
  assert.equal(result.qrCodeBase64, "QUJDRA==");
  assert.equal(result.ticketUrl, "");
});
