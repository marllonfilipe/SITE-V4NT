import assert from "node:assert/strict";

const projectId = "demo-vant-marketplace";
const host = process.env.FIRESTORE_EMULATOR_HOST || "127.0.0.1:8080";
const root = `http://${host}/v1/projects/${projectId}/databases/(default)/documents`;
const now = Math.floor(Date.now() / 1000);

function token(uid, claims = {}) {
  const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
  return `${encode({ alg: "none", typ: "JWT" })}.${encode({
    aud: projectId,
    iss: `https://securetoken.google.com/${projectId}`,
    sub: uid,
    user_id: uid,
    iat: now,
    exp: now + 3600,
    auth_time: now,
    email: `${uid}@example.test`,
    email_verified: true,
    firebase: { identities: { email: [`${uid}@example.test`] }, sign_in_provider: "password" },
    ...claims,
  })}.`;
}

async function firestore(path, { auth, method = "GET", body } = {}) {
  const response = await fetch(`${root}/${path}`, {
    method,
    headers: {
      ...(auth ? { authorization: `Bearer ${auth}` } : {}),
      ...(body ? { "content-type": "application/json" } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  return { status: response.status, text: await response.text() };
}

const common = token("student-a");
const other = token("student-b");
const unverified = token("unverified", { email_verified: false });
const adminWithoutMfa = token("admin-no-mfa", { admin: true });
const adminWithMfa = token("admin-mfa", {
  admin: true,
  firebase: { identities: { email: ["admin-mfa@example.test"] }, sign_in_provider: "password", sign_in_second_factor: "phone", second_factor_identifier: "factor-1" },
});
const staleAdmin = token("admin-stale", {
  admin: true,
  auth_time: now - 601,
  firebase: { identities: { email: ["admin-stale@example.test"] }, sign_in_provider: "password", sign_in_second_factor: "phone", second_factor_identifier: "factor-2" },
});

const catalogDocument = (title) => ({ fields: { published: { booleanValue: true }, title: { stringValue: title } } });
assert.equal((await firestore("catalog?documentId=blocked-common", { auth: common, method: "POST", body: catalogDocument("Bloqueado") })).status, 403, "common user changed catalog");
assert.equal((await firestore("catalog?documentId=blocked-no-mfa", { auth: adminWithoutMfa, method: "POST", body: catalogDocument("Bloqueado") })).status, 403, "admin without MFA changed catalog");
assert.equal((await firestore("catalog?documentId=blocked-stale", { auth: staleAdmin, method: "POST", body: catalogDocument("Bloqueado") })).status, 403, "stale admin session changed catalog");
assert.equal((await firestore("catalog?documentId=blocked-admin-client", { auth: adminWithMfa, method: "POST", body: catalogDocument("Bloqueado") })).status, 403, "admin client changed server-owned catalog");

const mentorMessage = { fields: { courseId: { stringValue: "course-1" }, role: { stringValue: "mentor" }, text: { stringValue: "Mensagem validada" }, createdAt: { timestampValue: new Date().toISOString() } } };
assert.equal((await firestore("users/student-a/mentorMessages?documentId=blocked-stale-admin", { auth: staleAdmin, method: "POST", body: mentorMessage })).status, 403, "stale admin session wrote a mentor message");
assert.equal((await firestore("users/student-a/mentorMessages?documentId=allowed-recent-admin", { auth: adminWithMfa, method: "POST", body: mentorMessage })).status, 200, "recent MFA admin could not perform a bounded non-financial write");

const profile = { fields: { name: { stringValue: "Student A" }, email: { stringValue: "student-a@example.test" }, createdAt: { timestampValue: new Date().toISOString() }, updatedAt: { timestampValue: new Date().toISOString() } } };
assert.equal((await firestore("users?documentId=student-a", { auth: common, method: "POST", body: profile })).status, 200, "owner could not create profile");
assert.equal((await firestore("users/student-a", { auth: other })).status, 403, "another user read private profile");
assert.equal((await firestore("users/student-a", { auth: common })).status, 200, "owner could not read profile");
assert.equal((await firestore("users/student-a", { auth: unverified })).status, 403, "unverified account read private profile");
assert.equal((await firestore("users/student-a", { auth: staleAdmin })).status, 200, "MFA admin should retain read-only access after reauth window");

const injectedProfile = { fields: { ...profile.fields, email: { stringValue: "student-b@example.test" }, role: { stringValue: "admin" } } };
assert.equal((await firestore("users?documentId=student-b", { auth: other, method: "POST", body: injectedProfile })).status, 403, "owner injected a privileged profile field");

const protectedDocument = { fields: { active: { booleanValue: true }, paymentStatus: { stringValue: "approved" }, priceCents: { integerValue: "1" } } };
assert.equal((await firestore("users/student-a/enrollments?documentId=course-1", { auth: common, method: "POST", body: protectedDocument })).status, 403, "student self-enrolled");
assert.equal((await firestore("users/student-a/subscriptions?documentId=current", { auth: common, method: "POST", body: protectedDocument })).status, 403, "student self-activated a subscription");
assert.equal((await firestore("users/student-a/expertEntitlements?documentId=expert-1", { auth: common, method: "POST", body: protectedDocument })).status, 403, "student created an expert entitlement");
assert.equal((await firestore("users/student-a/orders?documentId=order-1", { auth: common, method: "POST", body: protectedDocument })).status, 403, "student forged an order");
assert.equal((await firestore("users/student-b/enrollments?documentId=course-1", { auth: common, method: "POST", body: protectedDocument })).status, 403, "student wrote another user's enrollment");
assert.equal((await firestore("marketplaceAdmin?documentId=shared", { auth: adminWithMfa, method: "POST", body: { fields: { price: { integerValue: "1" } } } })).status, 403, "admin browser bypassed the privileged backend");
assert.equal((await firestore("checkoutAttempts?documentId=payment-forged", { auth: common, method: "POST", body: protectedDocument })).status, 403, "student forged a checkout attempt");
assert.equal((await firestore("checkoutLocks?documentId=lock-forged", { auth: common, method: "POST", body: protectedDocument })).status, 403, "student forged a checkout lock");
assert.equal((await firestore("paymentEvents?documentId=event-forged", { auth: adminWithMfa, method: "POST", body: protectedDocument })).status, 403, "admin browser forged a provider event");

console.log("Regras aprovadas: privilégio, MFA, isolamento e integridade financeira protegida pelo backend.");
