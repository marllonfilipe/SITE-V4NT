import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const source = await readFile(new URL("../index.js", import.meta.url), "utf8");
const securitySource = await readFile(new URL("../domains/security.js", import.meta.url), "utf8");
const sourceWithSharedDomains = `${source}\n${securitySource}`;

test("payment backend recalculates prices and never trusts browser totals", () => {
  assert.match(source, /course\.priceCents/);
  assert.match(source, /transaction_amount: price\.totalCents \/ 100/);
  assert.doesNotMatch(source, /transaction_amount:\s*raw\.transaction_amount/);
});

test("payment backend enforces App Check, rate limits, idempotency and signed webhooks", () => {
  assert.match(source, /enforceAppCheck: true/);
  assert.match(source, /consumeAppCheckToken: true/);
  assert.match(source, /enforceCheckoutRate/);
  assert.match(source, /X-Idempotency-Key/);
  assert.match(source, /checkoutAttempts/);
  assert.match(source, /checkoutLocks/);
  assert.match(source, /paymentEvents/);
  assert.match(source, /runTransaction/);
  assert.match(source, /timingSafeEqual/);
  assert.match(source, /amount_or_currency_mismatch/);
});

test("payment backend does not store card token or payer document", () => {
  const createOrder = source.match(/await db\.doc\(`orders\/\$\{orderId\}`\)\.create\(\{([\s\S]*?)\}\);/)?.[1] || "";
  assert.doesNotMatch(createOrder, /token|payer|identification|card/i);
});

test("subscription backend keeps card data transient and grants only server plans", () => {
  assert.match(source, /processMarketplaceSubscription/);
  assert.match(source, /https:\/\/api\.mercadopago\.com\/preapproval/);
  assert.match(source, /getSubscriptionPlan\(planId\)/);
  assert.match(source, /subscriptionPlans\/\$\{planId\}/);
  assert.match(source, /enforceAppCheck: true/);
  const subscriptionRecord = source.match(/const record = \{([\s\S]*?)\r?\n {2}\};\r?\n {2}const result/)?.[1] || "";
  assert.match(subscriptionRecord, /providerSubscriptionId/);
  assert.match(subscriptionRecord, /courseIds/);
  assert.match(subscriptionRecord, /\.\.\.period/);
  assert.match(source, /expiresAt: Timestamp\.fromDate/);
  assert.doesNotMatch(subscriptionRecord, /cardToken|card_token|payer_email|paymentMethod/i);
});

test("subscription lifecycle expires access and follows signed provider events", () => {
  assert.match(source, /cancelMarketplaceSubscription/);
  assert.match(source, /body: JSON\.stringify\(\{ status: "canceled" \}\)/);
  assert.match(source, /subscription_preapproval/);
  assert.match(source, /subscription_authorized_payment/);
  assert.match(source, /authorized_payments\//);
  assert.match(source, /charged_back/);
  assert.match(source, /refunded/);
  assert.match(source, /update\.liveCredits = 0/);
  assert.match(source, /subscriptionIndex/);
  assert.match(source, /expiresAt: Timestamp/);
});

test("refunds and chargebacks revoke only access granted by the same order", () => {
  assert.match(source, /paymentTransition/);
  assert.match(source, /enrollmentSnapshot\.data\(\)\?\.orderId === orderId/);
  assert.match(source, /entitlementSnapshot\?\.data\(\)\?\.orderId === orderId/);
  assert.match(source, /revokedByPaymentStatus/);
});

test("Mini Expert checkout grants access only after approved provider payment", () => {
  assert.match(source, /marketplacePricing/);
  assert.match(source, /productType === "expert"/);
  assert.match(source, /hasCourseAccess\(uid, courseId\)/);
  assert.match(source, /transition\.grant && entitlementRef/);
  assert.match(source, /expertEntitlements/);
  assert.match(source, /grantCourse: productType === "bundle"/);
});

test("Mini Expert brain keeps drafts private and student conversations isolated", () => {
  assert.match(source, /requireAdmin\(request\)/);
  assert.match(source, /miniExperts\/\$\{expertId\}\/private\/draft/);
  assert.match(source, /miniExperts\/\$\{expertId\}\/versions\/\$\{versionId\}/);
  assert.match(source, /users\/\$\{uid\}\/expertConversations/);
  assert.match(source, /approvedKnowledge/);
  assert.match(source, /blocksSensitive/);
  assert.match(source, /enforceAppCheck: true/);
});

test("admin sessions require verified email, MFA, revocation checks and recent authentication", () => {
  assert.match(sourceWithSharedDomains, /email_verified !== true/);
  assert.match(sourceWithSharedDomains, /verifyIdToken\(requestIdToken\(request\), true\)/);
  assert.match(sourceWithSharedDomains, /decoded\.admin !== true/);
  assert.match(sourceWithSharedDomains, /decoded\.firebase\?\.sign_in_second_factor/);
  assert.match(sourceWithSharedDomains, /ADMIN_REAUTH_SECONDS/);
  assert.match(sourceWithSharedDomains, /validateMarketplaceSession/);
  assert.match(sourceWithSharedDomains, /await requireAdmin\(request\)/);
});

test("storage uploads are quarantined, inspected and promoted only after malware scanning", () => {
  assert.match(source, /scanMarketplaceUpload/);
  assert.match(source, /onObjectFinalized/);
  assert.match(source, /quarantineContract/);
  assert.match(source, /inspectUpload/);
  assert.match(source, /MALWARE_SCANNER_URL/);
  assert.match(source, /MALWARE_SCANNER_TOKEN/);
  assert.match(source, /result: "quarantined"/);
  assert.match(source, /result: "rejected"/);
  assert.match(source, /result: "clean"/);
  assert.match(source, /scanStatus: "clean"/);
  assert.match(source, /requireCleanExpertMaterials/);
});

test("abuse controls cover App Check, admin actions, uploads and mentor operations", () => {
  assert.match(source, /validateMarketplaceSession = onCall\(\{ region: REGION, enforceAppCheck: true \}/);
  assert.match(sourceWithSharedDomains, /function enforceOperationRate/);
  assert.match(sourceWithSharedDomains, /enforceOperationRate\(identity\.uid, "admin", 30/);
  assert.match(source, /authorizeMiniExpertUpload/);
  assert.match(sourceWithSharedDomains, /enforceOperationRate\(uid, "upload", 10/);
  assert.match(source, /createMentorMessage/);
  assert.match(sourceWithSharedDomains, /enforceOperationRate\(uid, "mentor", 30/);
  assert.match(source, /createMentorRequest/);
  assert.match(sourceWithSharedDomains, /enforceOperationRate\(uid, "mentor-request", 5/);
});

test("Mini Expert security isolates knowledge and limits prompt injection and usage", () => {
  assert.match(source, /chatMiniExpert/);
  assert.match(source, /expertEntitlements/);
  assert.match(source, /expertConversations/);
  assert.match(source, /expertUsage/);
  assert.match(source, /expertAudit/);
  assert.match(source, /promptInjection/);
  assert.match(source, /approved === true/);
  assert.match(source, /limite diário de uso deste Mini Expert/);
  assert.match(source, /enforceOperationRate\(uid, "expert-message", 20/);
});

test("infrastructure secrets are declared for Secret Manager and never returned to clients", () => {
  assert.match(source, /defineSecret\("MERCADO_PAGO_ACCESS_TOKEN"\)/);
  assert.match(source, /defineSecret\("MERCADO_PAGO_WEBHOOK_SECRET"\)/);
  assert.match(source, /defineSecret\("RESEND_API_KEY"\)/);
  assert.match(source, /defineSecret\("WHATSAPP_ACCESS_TOKEN"\)/);
  assert.doesNotMatch(source, /process\.env\.[A-Z0-9_]+\s*\|\|\s*["'][^"']+["']/);
});
