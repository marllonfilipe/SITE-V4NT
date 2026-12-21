import crypto from "node:crypto";
import { initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { FieldValue, getFirestore, Timestamp } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";
import { defineSecret, defineString } from "firebase-functions/params";
import { onSchedule } from "firebase-functions/v2/scheduler";
import { onObjectFinalized } from "firebase-functions/v2/storage";
import { HttpsError, onCall, onRequest } from "firebase-functions/v2/https";
import { checkoutAttemptDecision, checkoutFingerprint, paymentTransition, safeCheckoutResult, validAttemptId, validProviderPayment } from "./payment-policy.js";
import { inspectUpload, quarantineContract } from "./upload-security.js";

initializeApp();
const db = getFirestore();
const REGION = "southamerica-east1";

const mercadoPagoAccessToken = defineSecret("MERCADO_PAGO_ACCESS_TOKEN");
const mercadoPagoWebhookSecret = defineSecret("MERCADO_PAGO_WEBHOOK_SECRET");
const resendApiKey = defineSecret("RESEND_API_KEY");
const whatsappAccessToken = defineSecret("WHATSAPP_ACCESS_TOKEN");
const malwareScannerUrl = defineSecret("MALWARE_SCANNER_URL");
const malwareScannerToken = defineSecret("MALWARE_SCANNER_TOKEN");
const appBaseUrl = defineString("APP_BASE_URL", { default: "https://example.invalid" });
const webhookUrl = defineString("MERCADO_PAGO_WEBHOOK_URL", { default: "https://example.invalid/webhook" });
const emailFrom = defineString("EMAIL_FROM", { default: "VANT Academy <academy@example.invalid>" });
const whatsappPhoneId = defineString("WHATSAPP_PHONE_NUMBER_ID", { default: "" });
const whatsappGraphVersion = defineString("WHATSAPP_GRAPH_VERSION", { default: "v22.0" });

const cleanText = (value, max = 200) => String(value || "").trim().slice(0, max);
const validId = (value) => /^[A-Za-z0-9_-]{1,80}$/.test(String(value || ""));
const validUid = (value) => typeof value === "string" && value.length > 0 && value.length <= 128 && !value.includes("/");
const nowDate = () => new Date().toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
const ADMIN_REAUTH_SECONDS = 10 * 60;

function requireAuth(request) {
  if (!request.auth?.uid || !request.auth.token.email || request.auth.token.email_verified !== true) throw new HttpsError("unauthenticated", "Confirme seu e-mail e entre novamente.");
  return { uid: request.auth.uid, email: String(request.auth.token.email) };
}

function requestIdToken(request) {
  const authorization = String(request.rawRequest?.headers?.authorization || "");
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  if (!match) throw new HttpsError("unauthenticated", "Sessão inválida. Entre novamente.");
  return match[1];
}

async function verifyRequestSession(request, { admin = false, recent = false } = {}) {
  const identity = requireAuth(request);
  let decoded;
  try {
    decoded = await getAuth().verifyIdToken(requestIdToken(request), true);
  } catch {
    throw new HttpsError("unauthenticated", "A sessão expirou ou foi revogada. Entre novamente.");
  }
  if (decoded.uid !== identity.uid || decoded.email !== identity.email || decoded.email_verified !== true) throw new HttpsError("unauthenticated", "A identidade da sessão não confere.");
  if (admin) {
    if (decoded.admin !== true) throw new HttpsError("permission-denied", "Permissão administrativa necessária.");
    if (!decoded.firebase?.sign_in_second_factor) throw new HttpsError("permission-denied", "Confirme o segundo fator para acessar a administração.");
    if (recent && (!Number.isFinite(decoded.auth_time) || Date.now() / 1000 - decoded.auth_time > ADMIN_REAUTH_SECONDS)) throw new HttpsError("unauthenticated", "Reautentique sua conta para concluir esta operação.");
  }
  return { ...identity, decoded };
}

async function requireAdmin(request) {
  const identity = await verifyRequestSession(request, { admin: true, recent: true });
  await enforceOperationRate(identity.uid, "admin", 30, 60 * 1000);
  return identity;
}

async function enforceOperationRate(uid, operation, limit, windowMs) {
  const safeOperation = String(operation || "operation").replace(/[^A-Za-z0-9_-]/g, "").slice(0, 40);
  const ref = db.doc(`rateLimits/${safeOperation}_${uid}`), now = Date.now();
  await db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(ref), data = snapshot.data() || {};
    const start = Number(data.windowStart || now), count = now - start < windowMs ? Number(data.count || 0) : 0;
    if (count >= limit) throw new HttpsError("resource-exhausted", "Muitas solicitações. Aguarde antes de tentar novamente.");
    transaction.set(ref, { windowStart: count ? start : now, count: count + 1, updatedAt: Timestamp.now() }, { merge: true });
  });
}

export const validateMarketplaceSession = onCall({ region: REGION, enforceAppCheck: true }, async (request) => {
  const { uid, email, decoded } = await verifyRequestSession(request);
  if (decoded.admin === true && !decoded.firebase?.sign_in_second_factor) throw new HttpsError("permission-denied", "O segundo fator é obrigatório para administradores.");
  return { uid, email, role: decoded.admin === true ? "admin" : "aluno", emailVerified: true, mfa: Boolean(decoded.firebase?.sign_in_second_factor) };
});

export const requestMarketplacePrivacy = onCall({ region: REGION, enforceAppCheck: true, consumeAppCheckToken: true }, async (request) => {
  const { uid, email } = requireAuth(request), action = cleanText(request.data?.action, 20);
  if (!["export", "delete"].includes(action)) throw new HttpsError("invalid-argument", "Solicitação de privacidade inválida.");
  await enforceOperationRate(uid, "privacy", 3, 24 * 60 * 60 * 1000);
  const existing = await db.collection(`users/${uid}/privacyRequests`).where("status", "in", ["received", "processing"]).limit(1).get();
  if (!existing.empty) throw new HttpsError("already-exists", "Você já tem uma solicitação de privacidade em andamento.");
  const ref = db.collection(`users/${uid}/privacyRequests`).doc();
  await ref.create({ action, status: "received", email, requestedAt: FieldValue.serverTimestamp(), retentionReview: action === "delete" ? "required" : "not_required" });
  return { id: ref.id, action, status: "received" };
});

const EXPERIENCE_TYPES = new Set(["page_view", "category_view", "product_view", "search", "search_no_result", "filter", "cta_click", "cart_add", "cart_remove", "checkout_start", "purchase", "mentor_ai", "mentor_live", "comparison", "favorite"]);

function eventActor(request, sessionId) {
  if (request.auth?.uid) return requireAuth(request).uid;
  return `anonymous_${crypto.createHash("sha256").update(sessionId).digest("hex").slice(0, 32)}`;
}

export const trackMarketplaceExperienceEvent = onCall({ region: REGION, enforceAppCheck: true, consumeAppCheckToken: true }, async (request) => {
  const sessionId = cleanText(request.data?.sessionId, 80), type = cleanText(request.data?.type, 32), page = cleanText(request.data?.page, 120);
  if (!/^[A-Za-z0-9_-]{16,80}$/.test(sessionId) || !EXPERIENCE_TYPES.has(type) || !page) throw new HttpsError("invalid-argument", "Evento de experiência inválido.");
  const actor = eventActor(request, sessionId);
  await enforceOperationRate(actor, "experience", 120, 60 * 1000);
  const ref = db.collection("experienceEvents").doc();
  await ref.create({
    tenantId: "vant-marketplace", sessionId, userId: request.auth?.uid || null, type, page,
    entityId: cleanText(request.data?.entityId, 80), component: cleanText(request.data?.component, 80),
    query: cleanText(request.data?.query, 120), context: cleanText(request.data?.context, 240),
    occurredAt: cleanText(request.data?.occurredAt, 35), createdAt: FieldValue.serverTimestamp(),
  });
  return { accepted: true, id: ref.id };
});

export const getMarketplaceExperienceDashboard = onCall({ region: REGION, enforceAppCheck: true, consumeAppCheckToken: true }, async (request) => {
  const { uid } = await requireAdmin(request), days = Math.min(90, Math.max(1, Number(request.data?.days) || 30));
  await enforceOperationRate(uid, "experience-dashboard", 30, 60 * 60 * 1000);
  const since = Date.now() - days * 86400000, snapshot = await db.collection("experienceEvents").orderBy("createdAt", "desc").limit(1000).get();
  const events = snapshot.docs.map((item) => item.data()).filter((item) => item.tenantId === "vant-marketplace" && (item.createdAt?.toMillis?.() || 0) >= since);
  const totals = {}, pages = {}, products = {}, funnel = { page_view: 0, product_view: 0, cart_add: 0, checkout_start: 0, purchase: 0 };
  events.forEach((event) => {
    totals[event.type] = (totals[event.type] || 0) + 1;
    pages[event.page] = (pages[event.page] || 0) + 1;
    if (event.entityId && ["product_view", "cart_add", "purchase"].includes(event.type)) products[event.entityId] = (products[event.entityId] || 0) + 1;
    if (Object.prototype.hasOwnProperty.call(funnel, event.type)) funnel[event.type] += 1;
  });
  const ranked = (values) => Object.entries(values).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([name, count]) => ({ name, count }));
  const opportunities = [];
  if (funnel.product_view > 0 && funnel.purchase === 0) opportunities.push({ type: "conversion", evidence: `${funnel.product_view} visualizações de produto e nenhuma compra observada`, confidence: "baixa", action: "Investigar preço, prova social e fricções do checkout." });
  if (totals.search_no_result) opportunities.push({ type: "demand", evidence: `${totals.search_no_result} buscas sem resultado`, confidence: "observada", action: "Revisar catálogo, sinônimos e categorias." });
  return { periodDays: days, events: events.length, totals, funnel, topPages: ranked(pages), topProducts: ranked(products), opportunities, evidence: "observed", generatedAt: new Date().toISOString() };
});

async function hasCourseAccess(uid, courseId) {
  const [enrollment, subscription] = await Promise.all([
    db.doc(`users/${uid}/enrollments/${courseId}`).get(),
    db.doc(`users/${uid}/subscriptions/current`).get(),
  ]);
  if (enrollment.exists && enrollment.data()?.active !== false) return true;
  const plan = subscription.data(), expiry = plan?.expiresAt?.toMillis?.() || 0;
  return subscription.exists && plan.status === "active" && expiry > Date.now() && Array.isArray(plan.courseIds) && plan.courseIds.map(String).includes(String(courseId));
}

async function authorizedQuarantineActor(contract) {
  if (["course", "mini-expert"].includes(contract.targetType)) {
    const user = await getAuth().getUser(contract.uploadedBy);
    return user.customClaims?.admin === true && user.disabled !== true;
  }
  const [expert, entitlement] = await Promise.all([
    db.doc(`miniExperts/${contract.resourceId}`).get(),
    db.doc(`users/${contract.uploadedBy}/expertEntitlements/${contract.resourceId}`).get(),
  ]);
  return expert.exists && expert.data()?.status === "published"
    && entitlement.exists && entitlement.data()?.active === true
    && await hasCourseAccess(contract.uploadedBy, String(expert.data()?.courseId || ""));
}

async function scanForMalware(buffer, contract, inspection) {
  const scannerUrl = String(malwareScannerUrl.value() || "");
  if (!/^https:\/\//i.test(scannerUrl)) throw new Error("Malware scanner is not configured");
  const response = await fetch(scannerUrl, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${malwareScannerToken.value()}`,
      "Content-Type": "application/octet-stream",
      "X-Content-SHA256": inspection.sha256,
      "X-Upload-Id": contract.uploadId,
    },
    body: buffer,
    signal: AbortSignal.timeout(120000),
  });
  if (!response.ok) throw new Error("Malware scanner unavailable");
  const result = await response.json();
  return {
    clean: result?.clean === true,
    engine: cleanText(result?.engine, 80) || "external",
    signature: cleanText(result?.signature, 160),
  };
}

async function rejectQuarantinedUpload(source, auditRef, contract, details) {
  await source.delete({ ignoreNotFound: true });
  await auditRef.set({
    uploadId: contract.uploadId, actorUid: contract.uploadedBy, targetType: contract.targetType,
    resourceId: contract.resourceId, action: "upload_scan", result: "rejected", ...details,
    updatedAt: FieldValue.serverTimestamp(), createdAt: FieldValue.serverTimestamp(),
  }, { merge: true });
}

export const scanMarketplaceUpload = onObjectFinalized({
  region: REGION,
  memory: "1GiB",
  timeoutSeconds: 540,
  maxInstances: 10,
  secrets: [malwareScannerUrl, malwareScannerToken],
}, async (event) => {
  const object = event.data, path = String(object.name || "");
  if (!path.startsWith("quarantine/")) return;
  const metadata = object.metadata || {};
  let contract;
  try { contract = quarantineContract(path, metadata); } catch {
    const source = getStorage().bucket(object.bucket).file(path);
    await source.delete({ ignoreNotFound: true });
    return;
  }
  const auditRef = db.doc(`uploadAudits/${contract.uploadId}`), previous = await auditRef.get();
  if (["clean", "rejected"].includes(previous.data()?.result)) return;
  const source = getStorage().bucket(object.bucket).file(path), size = Number(object.size || 0);
  const maxSize = contract.targetType === "course" ? 100 * 1024 * 1024 : 20 * 1024 * 1024;
  let authorized = false;
  try { authorized = await authorizedQuarantineActor(contract); } catch { authorized = false; }
  if (size <= 0 || size > maxSize || !authorized) {
    await rejectQuarantinedUpload(source, auditRef, contract, { reason: "invalid_size_or_authorization", declaredMime: cleanText(object.contentType, 120), size });
    return;
  }
  const [buffer] = await source.download();
  const inspection = await inspectUpload(buffer, String(object.contentType || ""), contract.targetType);
  if (!inspection.accepted) {
    await rejectQuarantinedUpload(source, auditRef, contract, { reason: inspection.reason, declaredMime: cleanText(object.contentType, 120), detectedMime: inspection.detectedMime || "unknown", size });
    return;
  }
  let malware;
  try { malware = await scanForMalware(buffer, contract, inspection); } catch (error) {
    await auditRef.set({
      uploadId: contract.uploadId, actorUid: contract.uploadedBy, targetType: contract.targetType,
      resourceId: contract.resourceId, action: "upload_scan", result: "quarantined",
      reason: "scanner_unavailable", declaredMime: cleanText(object.contentType, 120), detectedMime: inspection.detectedMime,
      sha256: inspection.sha256, size, updatedAt: FieldValue.serverTimestamp(), createdAt: FieldValue.serverTimestamp(),
    }, { merge: true });
    throw error;
  }
  if (!malware.clean) {
    await rejectQuarantinedUpload(source, auditRef, contract, {
      reason: "malware_detected", scanner: malware.engine, signature: malware.signature,
      declaredMime: cleanText(object.contentType, 120), detectedMime: inspection.detectedMime, sha256: inspection.sha256, size,
    });
    return;
  }
  const target = getStorage().bucket(object.bucket).file(contract.targetPath);
  await source.copy(target, { metadata: {
    contentType: inspection.detectedMime,
    cacheControl: "private, no-store, max-age=0",
    contentDisposition: `attachment; filename="${contract.originalName}"`,
    metadata: {
      scanStatus: "clean", uploadId: contract.uploadId, targetType: contract.targetType,
      resourceId: contract.resourceId, uploadedBy: contract.uploadedBy, sha256: inspection.sha256,
      scanner: malware.engine,
    },
  } });
  await source.delete({ ignoreNotFound: true });
  await auditRef.set({
    uploadId: contract.uploadId, actorUid: contract.uploadedBy, targetType: contract.targetType,
    resourceId: contract.resourceId, action: "upload_scan", result: "clean", targetPath: contract.targetPath,
    declaredMime: cleanText(object.contentType, 120), detectedMime: inspection.detectedMime, sha256: inspection.sha256,
    scanner: malware.engine, size, updatedAt: FieldValue.serverTimestamp(), createdAt: FieldValue.serverTimestamp(),
  }, { merge: true });
});

export const authorizeMiniExpertUpload = onCall({ region: REGION, enforceAppCheck: true, consumeAppCheckToken: true }, async (request) => {
  const { uid } = await requireAdmin(request), expertId = String(request.data?.expertId || "");
  if (!validId(expertId)) throw new HttpsError("invalid-argument", "Mini Expert inválido.");
  await enforceOperationRate(uid, "upload", 10, 60 * 60 * 1000);
  return { uploadId: crypto.randomUUID(), expertId, uid };
});

export const createMentorMessage = onCall({ region: REGION, enforceAppCheck: true, consumeAppCheckToken: true }, async (request) => {
  const { uid } = requireAuth(request), courseId = String(request.data?.courseId || ""), text = cleanText(request.data?.text, 1200);
  if (!validId(courseId) || !text) throw new HttpsError("invalid-argument", "Mensagem inválida.");
  await enforceOperationRate(uid, "mentor", 30, 60 * 60 * 1000);
  if (!(await hasCourseAccess(uid, courseId))) throw new HttpsError("permission-denied", "Acesso à mentoria não autorizado.");
  const ref = db.collection(`users/${uid}/mentorMessages`).doc();
  await ref.create({ courseId, role: "student", text, createdAt: FieldValue.serverTimestamp() });
  return { id: ref.id, courseId: Number(courseId), role: "student", text, createdAt: new Date().toISOString() };
});

export const createMentorRequest = onCall({ region: REGION, enforceAppCheck: true, consumeAppCheckToken: true }, async (request) => {
  const { uid } = requireAuth(request), courseId = String(request.data?.courseId || ""), date = cleanText(request.data?.date, 10), period = cleanText(request.data?.period, 10), topic = cleanText(request.data?.topic, 280);
  if (!validId(courseId) || !/^20[0-9]{2}-[0-9]{2}-[0-9]{2}$/.test(date) || !["manha", "tarde", "noite"].includes(period) || !topic) throw new HttpsError("invalid-argument", "Solicitação de mentoria inválida.");
  if (date <= new Date().toISOString().slice(0, 10)) throw new HttpsError("invalid-argument", "Escolha uma data futura.");
  await enforceOperationRate(uid, "mentor-request", 5, 24 * 60 * 60 * 1000);
  if (!(await hasCourseAccess(uid, courseId))) throw new HttpsError("permission-denied", "Acesso à mentoria não autorizado.");
  const ref = db.collection(`users/${uid}/mentorRequests`).doc();
  await ref.create({ courseId, date, period, topic, status: "requested", createdAt: FieldValue.serverTimestamp() });
  return { id: ref.id, courseId: Number(courseId), date, period, topic, status: "requested", createdAt: new Date().toISOString() };
});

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

async function marketplacePricing(data, uid) {
  const productType = ["course", "expert", "bundle"].includes(data.productType) ? data.productType : "course";
  const courseId = String(data.courseId || ""), expertId = String(data.expertId || "");
  if (!validId(courseId)) throw new HttpsError("invalid-argument", "Mentoria inválida.");
  if (productType === "course") {
    const enrollment = await db.doc(`users/${uid}/enrollments/${courseId}`).get();
    if (enrollment.exists && enrollment.data()?.active === true) throw new HttpsError("already-exists", "Esta mentoria já pertence à sua biblioteca.");
    return { ...(await pricing(courseId, data.coupon, data.includeBump === true)), productType, expert: null, grantCourse: true };
  }
  if (!validId(expertId)) throw new HttpsError("invalid-argument", "Mini Expert inválido.");
  const [courseSnapshot, expertSnapshot] = await Promise.all([db.doc(`catalog/${courseId}`).get(), db.doc(`miniExperts/${expertId}`).get()]);
  const courseData = courseSnapshot.data(), expertData = expertSnapshot.data();
  if (!courseSnapshot.exists || courseData?.published !== true || !expertSnapshot.exists || expertData?.status !== "published" || String(expertData.courseId) !== courseId) {
    throw new HttpsError("not-found", "Produto indisponível.");
  }
  if (productType === "expert" && !(await hasCourseAccess(uid, courseId))) {
    throw new HttpsError("failed-precondition", "A mentoria vinculada é necessária para comprar este Mini Expert separadamente.");
  }
  const entitlement = await db.doc(`users/${uid}/expertEntitlements/${expertId}`).get();
  if (entitlement.exists && entitlement.data()?.active === true) throw new HttpsError("already-exists", "Este Mini Expert já está disponível para sua conta.");
  const cents = Number(productType === "bundle" ? expertData.bundlePriceCents : expertData.priceCents);
  if (!Number.isSafeInteger(cents) || cents <= 0) throw new HttpsError("failed-precondition", "Preço do Mini Expert não configurado.");
  return {
    course: { id: courseId, title: cleanText(courseData.title, 120) },
    expert: { id: expertId, name: cleanText(expertData.name, 120) },
    bump: null, discountPct: 0, totalCents: cents, productType, grantCourse: productType === "bundle",
  };
}

async function mercadoPagoPayment(orderId, price, form, uid) {
  const payload = {
    ...form,
    transaction_amount: price.totalCents / 100,
    description: cleanText(price.expert ? `${price.expert.name} · ${price.course.title}` : price.course.title, 120),
    external_reference: orderId,
    notification_url: webhookUrl.value(),
    metadata: { order_id: orderId, uid, course_id: String(price.course.id || ""), expert_id: String(price.expert?.id || ""), product_type: price.productType || "course" },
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

async function beginCheckoutAttempt({ attemptId, kind, uid, fingerprint, lockKey, order = null, pendingResult = null }) {
  if (!validAttemptId(attemptId)) throw new HttpsError("invalid-argument", "Identificador da tentativa inválido.");
  const attemptRef = db.doc(`checkoutAttempts/${kind}_${attemptId}`), orderRef = order ? db.doc(`orders/${attemptId}`) : null;
  const lockRef = db.doc(`checkoutLocks/${kind}_${lockKey}`);
  return db.runTransaction(async (transaction) => {
    const [attemptSnapshot, orderSnapshot, lockSnapshot] = await Promise.all([
      transaction.get(attemptRef), orderRef ? transaction.get(orderRef) : Promise.resolve(null), transaction.get(lockRef),
    ]);
    const previous = attemptSnapshot.exists ? attemptSnapshot.data() : null, lock = lockSnapshot.exists ? lockSnapshot.data() : null, now = Date.now();
    const decision = checkoutAttemptDecision({ previous, lock, attemptId, uid, kind, fingerprint, now });
    if (decision === "forbidden") throw new HttpsError("permission-denied", "A tentativa não pertence a esta operação.");
    if (decision === "replay") return { mode: "replay", attemptRef, result: previous.result };
    if (decision === "blocked") throw new HttpsError("failed-precondition", "A tentativa foi bloqueada por segurança.");
    if (decision === "in_progress") return { mode: "in_progress", attemptRef, result: previous.result || pendingResult || { orderId: attemptId, status: "in_process" } };
    if (decision === "exhausted") throw new HttpsError("resource-exhausted", "Limite de reprocessamento atingido. Fale com o suporte.");
    if (decision === "concurrent") throw new HttpsError("aborted", "Já existe um checkout em processamento para esta compra.");
    if (attemptSnapshot.exists) {
      transaction.set(attemptRef, {
        status: "processing", attempts: Number(previous.attempts || 0) + 1, leaseUntil: now + 90000,
        updatedAt: FieldValue.serverTimestamp(),
      }, { merge: true });
    } else {
      transaction.create(attemptRef, {
        attemptId, kind, uid, fingerprint, status: "processing", attempts: 1, leaseUntil: now + 90000,
        purgeAt: Timestamp.fromMillis(now + 7 * 86400000), createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(),
      });
    }
    transaction.set(lockRef, { attemptId, uid, status: "processing", leaseUntil: now + 90000, purgeAt: Timestamp.fromMillis(now + 86400000), updatedAt: FieldValue.serverTimestamp() }, { merge: true });
    if (orderRef && !orderSnapshot.exists) transaction.create(orderRef, {
      ...order, orderId: attemptId, createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(),
    });
    return { mode: "process", attemptRef, lockRef };
  });
}

async function completedCheckoutResult(attemptId, kind, uid) {
  if (!validAttemptId(attemptId)) throw new HttpsError("invalid-argument", "Identificador da tentativa inválido.");
  const snapshot = await db.doc(`checkoutAttempts/${kind}_${attemptId}`).get(), value = snapshot.data();
  if (!snapshot.exists) return null;
  if (value?.uid !== uid || value?.kind !== kind) throw new HttpsError("permission-denied", "A tentativa não pertence a esta conta.");
  return value.status === "completed" && value.result ? value.result : null;
}

async function failCheckoutAttempt(attemptRef, orderId = "", lockRef = null) {
  const batch = db.batch();
  batch.set(attemptRef, { status: "retryable_error", leaseUntil: 0, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
  if (orderId) batch.set(db.doc(`orders/${orderId}`), { status: "provider_error", updatedAt: FieldValue.serverTimestamp() }, { merge: true });
  if (lockRef) batch.set(lockRef, { status: "released", leaseUntil: 0, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
  await batch.commit();
}

async function blockCheckoutAttempt(attemptRef, lockRef, reason) {
  const batch = db.batch();
  batch.set(attemptRef, { status: "blocked", securityReason: cleanText(reason, 80), leaseUntil: 0, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
  batch.set(lockRef, { status: "released", leaseUntil: 0, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
  await batch.commit();
}

async function persistPayment(orderId, payment, price, uid, attemptRef = null, result = null, lockRef = null) {
  const status = cleanText(payment.status, 30), courseId = String(price.course.id);
  const orderPatch = {
    providerPaymentId: String(payment.id), status, statusDetail: cleanText(payment.status_detail, 80),
    updatedAt: FieldValue.serverTimestamp(),
  };
  const orderTitle = price.expert ? `${price.expert.name} · ${price.course.title}` : price.course.title;
  const orderRef = db.doc(`orders/${orderId}`), enrollmentRef = db.doc(`users/${uid}/enrollments/${courseId}`);
  const entitlementRef = price.expert?.id ? db.doc(`users/${uid}/expertEntitlements/${price.expert.id}`) : null;
  const applied = await db.runTransaction(async (transaction) => {
    const [orderSnapshot, enrollmentSnapshot, entitlementSnapshot] = await Promise.all([
      transaction.get(orderRef), transaction.get(enrollmentRef), entitlementRef ? transaction.get(entitlementRef) : Promise.resolve(null),
    ]);
    if (!orderSnapshot.exists || orderSnapshot.data()?.uid !== uid) throw new Error("Order owner mismatch");
    const existingProviderId = String(orderSnapshot.data()?.providerPaymentId || "");
    if (existingProviderId && existingProviderId !== String(payment.id)) {
      transaction.set(orderRef, { status: "manual_review", securityReason: "provider_payment_mismatch", updatedAt: FieldValue.serverTimestamp() }, { merge: true });
      return { grant: false, revoke: false };
    }
    const transition = paymentTransition(orderSnapshot.data()?.status, status);
    if (!transition.apply) {
      if (attemptRef && result) transaction.set(attemptRef, { status: "completed", result, leaseUntil: 0, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
      if (lockRef) transaction.set(lockRef, { status: "released", leaseUntil: 0, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
      return transition;
    }
    transaction.set(orderRef, orderPatch, { merge: true });
    transaction.set(db.doc(`users/${uid}/orders/${orderId}`), {
      no: orderId, t: orderTitle, v: price.totalCents / 100, m: cleanText(payment.payment_type_id, 30),
      d: nowDate(), demo: false, ...orderPatch,
    }, { merge: true });
    if (transition.grant && price.grantCourse !== false) transaction.set(enrollmentRef, {
      courseId, orderId, active: true, purchasedAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(),
    }, { merge: true });
    if (transition.grant && entitlementRef) transaction.set(entitlementRef, {
      expertId: price.expert.id, courseId, orderId, active: true, source: price.productType,
      purchasedAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(),
    }, { merge: true });
    if (transition.revoke && enrollmentSnapshot.data()?.orderId === orderId) transaction.set(enrollmentRef, {
      active: false, revokedByPaymentStatus: status, updatedAt: FieldValue.serverTimestamp(),
    }, { merge: true });
    if (transition.revoke && entitlementRef && entitlementSnapshot?.data()?.orderId === orderId) transaction.set(entitlementRef, {
      active: false, revokedByPaymentStatus: status, updatedAt: FieldValue.serverTimestamp(),
    }, { merge: true });
    if (attemptRef && result) transaction.set(attemptRef, { status: "completed", result, providerPaymentId: String(payment.id), leaseUntil: 0, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
    if (lockRef) transaction.set(lockRef, { status: "released", leaseUntil: 0, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
    return transition;
  });
  if (applied.grant) {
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
  const { uid, email } = requireAuth(request), data = request.data || {}, courseId = String(data.courseId || ""), attemptId = String(data.attemptId || "");
  const completed = await completedCheckoutResult(attemptId, "payment", uid);
  if (completed) return completed;
  if (!validId(courseId)) throw new HttpsError("invalid-argument", "Mentoria inválida.");
  const price = await marketplacePricing(data, uid);
  const form = safePaymentForm(data.formData, email), orderId = attemptId;
  const fingerprint = checkoutFingerprint({ uid, courseId, expertId: price.expert?.id || "", productType: price.productType, coupon: cleanText(data.coupon, 40).toUpperCase(), includeBump: data.includeBump === true, expectedCents: price.totalCents });
  const attempt = await beginCheckoutAttempt({ attemptId, kind: "payment", uid, fingerprint, lockKey: fingerprint, order: {
    uid, courseId, expertId: price.expert?.id || "", productType: price.productType, expectedCents: price.totalCents, currency: "BRL", status: "creating", provider: "mercado_pago",
  } });
  if (attempt.mode !== "process") return attempt.result;
  const accessRef = price.expert?.id ? db.doc(`users/${uid}/expertEntitlements/${price.expert.id}`) : db.doc(`users/${uid}/enrollments/${courseId}`);
  const access = await accessRef.get();
  if (access.exists && access.data()?.active === true) {
    await blockCheckoutAttempt(attempt.attemptRef, attempt.lockRef, "product_already_owned");
    throw new HttpsError("already-exists", "Este produto já pertence à sua conta.");
  }
  try { await enforceCheckoutRate(uid); } catch (error) {
    await failCheckoutAttempt(attempt.attemptRef, orderId, attempt.lockRef);
    throw error;
  }
  let payment;
  try {
    payment = await mercadoPagoPayment(orderId, price, form, uid);
  } catch (error) {
    await failCheckoutAttempt(attempt.attemptRef, orderId, attempt.lockRef);
    throw error;
  }
  const orderContract = { orderId, uid, expectedCents: price.totalCents };
  if (!validProviderPayment(payment, orderContract)) {
    await db.doc(`orders/${orderId}`).set({ status: "manual_review", securityReason: "amount_or_currency_mismatch", updatedAt: FieldValue.serverTimestamp() }, { merge: true });
    await blockCheckoutAttempt(attempt.attemptRef, attempt.lockRef, "provider_contract_mismatch");
    throw new HttpsError("failed-precondition", "O pagamento requer revisão antes da liberação do acesso.");
  }
  const result = safeCheckoutResult(orderId, payment);
  await persistPayment(orderId, payment, price, uid, attempt.attemptRef, result, attempt.lockRef);
  return result;
});

const SUBSCRIPTION_PLANS = {
  essential: { name: "VANT Academy Essential", amount: 229, courseIds: ["1", "2", "3", "4", "5", "6", "7", "8"], liveCredits: 0 },
  professional: { name: "VANT Academy Professional", amount: 329, courseIds: ["1", "2", "3", "4", "5", "6", "7", "8"], liveCredits: 0 },
  corporate: { name: "VANT Academy Corporate", amount: 449, courseIds: ["1", "2", "3", "4", "5", "6", "7", "8"], liveCredits: 0 },
  elite: { name: "VANT Academy Elite", amount: 699, courseIds: ["1", "2", "3", "4", "5", "6", "7", "8"], liveCredits: 1 },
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
  const { uid, email } = requireAuth(request), data = request.data || {}, planId = cleanText(data.planId, 20), attemptId = String(data.attemptId || "");
  const completed = await completedCheckoutResult(attemptId, "subscription", uid);
  if (completed) return completed;
  const plan = await getSubscriptionPlan(planId);
  if (!plan) throw new HttpsError("invalid-argument", "Plano de assinatura inválido.");
  const cardToken = cleanText(data.cardToken, 600), paymentMethodId = cleanText(data.paymentMethodId, 40);
  if (!cardToken || !/^[a-z0-9_-]{2,40}$/i.test(paymentMethodId)) throw new HttpsError("invalid-argument", "Dados tokenizados do cartão incompletos.");
  const current = await db.doc(`users/${uid}/subscriptions/current`).get();
  if (current.exists && current.data()?.status === "active" && Number(current.data()?.expiresAt?.toMillis?.() || 0) > Date.now()) {
    throw new HttpsError("already-exists", "Esta conta já possui uma assinatura ativa.");
  }
  const fingerprint = checkoutFingerprint({ uid, planId, amount: plan.amount, currency: "BRL" });
  const userLock = checkoutFingerprint({ uid, kind: "subscription" });
  const attempt = await beginCheckoutAttempt({
    attemptId, kind: "subscription", uid, fingerprint, lockKey: userLock,
    pendingResult: { subscriptionId: attemptId, planId, status: "pending", currentPeriodEnd: "" },
  });
  if (attempt.mode !== "process") return attempt.result;
  const currentAfterLock = await db.doc(`users/${uid}/subscriptions/current`).get();
  if (currentAfterLock.exists && currentAfterLock.data()?.status === "active" && Number(currentAfterLock.data()?.expiresAt?.toMillis?.() || 0) > Date.now()) {
    await blockCheckoutAttempt(attempt.attemptRef, attempt.lockRef, "subscription_already_active");
    throw new HttpsError("already-exists", "Esta conta já possui uma assinatura ativa.");
  }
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
    throw new HttpsError("failed-precondition", "O provedor não autorizou a assinatura com os valores esperados.");
  }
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
  const result = { subscriptionId, planId, status: "active", currentPeriodEnd: period.currentPeriodEnd };
  await db.runTransaction(async (transaction) => {
    const currentSnapshot = await transaction.get(db.doc(`users/${uid}/subscriptions/current`));
    if (currentSnapshot.exists && currentSnapshot.data()?.status === "active" && currentSnapshot.data()?.subscriptionId !== subscriptionId) {
      throw new HttpsError("already-exists", "Outra assinatura já foi ativada para esta conta.");
    }
    transaction.set(db.doc(`users/${uid}/subscriptions/current`), record, { merge: false });
    transaction.set(db.doc(`subscriptionIndex/${provider.id}`), { uid, subscriptionId, planId, providerSubscriptionId: String(provider.id), createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() }, { merge: false });
    transaction.set(attempt.attemptRef, { status: "completed", result, providerSubscriptionId: String(provider.id), leaseUntil: 0, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
    transaction.set(attempt.lockRef, { status: "released", leaseUntil: 0, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
  });
  return result;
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

async function claimPaymentEvent(eventId, payload) {
  const ref = db.doc(`paymentEvents/${eventId}`), now = Date.now();
  const claimed = await db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(ref), current = snapshot.data() || {};
    if (current.status === "processed") return false;
    if (current.status === "processing" && Number(current.leaseUntil || 0) > now) return false;
    transaction.set(ref, {
      ...payload, status: "processing", attempts: Number(current.attempts || 0) + 1,
      leaseUntil: now + 90000, updatedAt: FieldValue.serverTimestamp(),
      ...(snapshot.exists ? {} : { purgeAt: Timestamp.fromMillis(now + 90 * 86400000), createdAt: FieldValue.serverTimestamp() }),
    }, { merge: true });
    return true;
  });
  return { claimed, ref };
}

async function completePaymentEvent(ref, extra = {}) {
  await ref.set({ ...extra, status: "processed", leaseUntil: 0, processedAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() }, { merge: true });
}

async function failPaymentEvent(ref) {
  await ref.set({ status: "retryable_error", leaseUntil: 0, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
}

async function syncProviderSubscription(provider, invoice = null) {
  if (!validId(provider?.id)) throw new Error("Invalid subscription");
  const indexRef = db.doc(`subscriptionIndex/${provider.id}`), indexSnapshot = await indexRef.get(), index = indexSnapshot.data(), plan = await getSubscriptionPlan(index?.planId);
  if (!indexSnapshot.exists || !validUid(index?.uid) || !validId(index?.subscriptionId) || !plan) throw new Error("Unknown subscription");
  if (String(provider.external_reference || "") !== index.subscriptionId) throw new Error("Subscription reference mismatch");
  let invoiceStatus = "";
  if (invoice) {
    invoiceStatus = String(invoice.payment?.status || "");
    const amount = Math.round(Number(invoice.transaction_amount) * 100);
    if (invoice.currency_id !== "BRL" || amount !== Math.round(plan.amount * 100)) throw new Error("Subscription amount mismatch");
    if (!["approved", "rejected", "cancelled", "refunded", "charged_back"].includes(invoiceStatus)) return { ignored: true, index };
  }
  const reversed = ["rejected", "cancelled", "refunded", "charged_back"].includes(invoiceStatus);
  const active = provider.status === "authorized" && !reversed, period = active ? subscriptionPeriod(provider.next_payment_date) : { currentPeriodEnd: new Date().toISOString(), expiresAt: Timestamp.now() };
  const ref = db.doc(`users/${index.uid}/subscriptions/current`), current = await ref.get();
  if (!current.exists || current.data()?.subscriptionId !== index.subscriptionId || current.data()?.providerSubscriptionId !== String(provider.id)) throw new Error("Subscription owner mismatch");
  const update = { status: active ? "active" : reversed ? invoiceStatus : "inactive", ...period, updatedAt: FieldValue.serverTimestamp() };
  if (invoice && active) update.liveCredits = plan.liveCredits;
  if (!active) update.liveCredits = 0;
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
  const eventStatus = cleanText(invoice?.payment?.status || provider?.status, 30);
  const event = await claimPaymentEvent(`subscription_${resourceId}_${cleanText(topic, 40)}_${eventStatus}`, { resourceId, topic, providerStatus: eventStatus });
  if (!event.claimed) return "Duplicate";
  try {
    const result = await syncProviderSubscription(provider, invoice);
    await completePaymentEvent(event.ref, { ignored: result.ignored });
    return "OK";
  } catch (error) {
    await failPaymentEvent(event.ref);
    throw error;
  }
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
    const order = orderSnapshot.data();
    if (!validProviderPayment(payment, { orderId, uid: order.uid, expectedCents: order.expectedCents })) {
      await orderRef.set({ status: "manual_review", securityReason: "amount_or_currency_mismatch", updatedAt: FieldValue.serverTimestamp() }, { merge: true });
      res.status(202).send("Review required"); return;
    }
    if (order.providerPaymentId && String(order.providerPaymentId) !== String(payment.id)) {
      await orderRef.set({ status: "manual_review", securityReason: "provider_payment_mismatch", updatedAt: FieldValue.serverTimestamp() }, { merge: true });
      res.status(202).send("Review required"); return;
    }
    const event = await claimPaymentEvent(`payment_${paymentId}_${cleanText(payment.status, 30)}`, { paymentId, orderId, providerStatus: cleanText(payment.status, 30) });
    if (!event.claimed) { res.status(200).send("Duplicate"); return; }
    const [courseSnapshot, expertSnapshot] = await Promise.all([
      db.doc(`catalog/${order.courseId}`).get(),
      order.expertId ? db.doc(`miniExperts/${order.expertId}`).get() : Promise.resolve(null),
    ]);
    const price = {
      course: { id: order.courseId, title: courseSnapshot.data()?.title || "Mentoria VANT" },
      expert: order.expertId ? { id: order.expertId, name: expertSnapshot?.data()?.name || "Mini Expert VANT" } : null,
      productType: order.productType || "course",
      grantCourse: order.productType !== "expert",
      totalCents: order.expectedCents,
    };
    try {
      await persistPayment(orderId, payment, price, order.uid);
      await completePaymentEvent(event.ref);
      res.status(200).send("OK");
    } catch (error) {
      await failPaymentEvent(event.ref);
      throw error;
    }
  } catch { res.status(500).send("Temporary failure"); }
});

const EXPERT_ALLOWED_TYPES = new Set(["application/pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "text/plain", "text/csv", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "image/png", "image/jpeg", "image/webp"]);
const expertTokens = (value) => cleanText(value, 4000).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(/[^a-z0-9]+/).filter((item) => item.length > 2).slice(0, 100);
const blocksSensitive = (value) => /\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b|\b(?:\d[ -]*?){13,19}\b|\b(?:senha|password|token|api[ _-]?key|chave secreta)\s*[:=]/i.test(String(value || ""));

function validateExpertDraft(raw) {
  const draft = raw && typeof raw === "object" ? raw : {};
  const courseId = String(draft.courseId || ""), name = cleanText(draft.name, 120), description = cleanText(draft.description, 600);
  if (!validId(courseId) || !name || !description) throw new HttpsError("invalid-argument", "Nome, descrição e mentoria vinculada são obrigatórios.");
  const knowledge = Array.isArray(draft.approvedKnowledge) ? draft.approvedKnowledge.slice(0, 120).map((item, index) => ({
    id: validId(item?.id) ? String(item.id) : `knowledge_${index + 1}`,
    title: cleanText(item?.title, 140), text: cleanText(item?.text, 12000), source: cleanText(item?.source, 180), approved: item?.approved === true,
  })).filter((item) => item.title && item.text && item.approved) : [];
  return {
    name, description, courseId, objective: cleanText(draft.objective, 500), specialty: cleanText(draft.specialty, 180),
    identity: cleanText(draft.identity, 500), instructions: cleanText(draft.instructions, 8000), behavior: {
      tone: cleanText(draft.behavior?.tone, 80) || "direto e didático",
      depth: ["conciso", "equilibrado", "profundo"].includes(draft.behavior?.depth) ? draft.behavior.depth : "equilibrado",
      askBeforeAnswer: draft.behavior?.askBeforeAnswer === true,
    },
    approvedKnowledge: knowledge,
    materials: Array.isArray(draft.materials) ? draft.materials.slice(0, 80).map((item) => ({ id: cleanText(item?.id, 80), name: cleanText(item?.name, 180), path: cleanText(item?.path, 500), contentType: cleanText(item?.contentType, 120), size: Number(item?.size) || 0 })).filter((item) => validId(item.id) && item.path && EXPERT_ALLOWED_TYPES.has(item.contentType) && item.size > 0 && item.size <= 20 * 1024 * 1024) : [],
    priceCents: Math.max(0, Math.round(Number(draft.priceCents) || 0)), bundlePriceCents: Math.max(0, Math.round(Number(draft.bundlePriceCents) || 0)),
    accent: /^#[0-9a-f]{6}$/i.test(draft.accent) ? draft.accent : "#FF7A00",
  };
}

async function requireCleanExpertMaterials(expertId, materials) {
  if (!materials.length) return;
  const snapshots = await db.getAll(...materials.map((material) => db.doc(`uploadAudits/${material.id}`)));
  for (let index = 0; index < materials.length; index += 1) {
    const audit = snapshots[index].data(), material = materials[index];
    if (!snapshots[index].exists || audit?.result !== "clean" || audit?.targetType !== "mini-expert"
      || audit?.resourceId !== expertId || audit?.targetPath !== material.path || !audit?.sha256) {
      throw new HttpsError("failed-precondition", `O material ${material.name || material.id} ainda não foi aprovado pela verificação de segurança.`);
    }
  }
}

function validateSharedAdminState(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new HttpsError("invalid-argument", "Estado administrativo inválido.");
  const allowed = ["catalog", "subscriptionPlans", "bump", "coupon", "autoRules", "autoLog", "stats", "students", "activity"];
  const selected = Object.fromEntries(allowed.filter((key) => Object.hasOwn(raw, key)).map((key) => [key, raw[key]]));
  let serialized;
  try { serialized = JSON.stringify(selected); } catch { throw new HttpsError("invalid-argument", "Estado administrativo inválido."); }
  if (!serialized || Buffer.byteLength(serialized, "utf8") > 700000) throw new HttpsError("invalid-argument", "Estado administrativo excede o limite permitido.");
  return JSON.parse(serialized);
}

export const saveMarketplaceAdminState = onCall({ region: REGION, enforceAppCheck: true, consumeAppCheckToken: true }, async (request) => {
  const { uid } = await requireAdmin(request), state = validateSharedAdminState(request.data?.state);
  await db.doc("marketplaceAdmin/shared").set({ ...state, updatedAt: FieldValue.serverTimestamp(), updatedBy: uid }, { merge: false });
  return { saved: true };
});

export const saveMiniExpertDraftAdmin = onCall({ region: REGION, enforceAppCheck: true, consumeAppCheckToken: true }, async (request) => {
  const { uid } = await requireAdmin(request), expertId = String(request.data?.expertId || "");
  if (!validId(expertId)) throw new HttpsError("invalid-argument", "Mini Expert inválido.");
  const draft = validateExpertDraft(request.data?.draft), root = db.doc(`miniExperts/${expertId}`), current = await root.get(), batch = db.batch();
  if (!current.exists) batch.create(root, {
    expertId, name: draft.name, description: draft.description, courseId: draft.courseId,
    objective: draft.objective, specialty: draft.specialty, priceCents: draft.priceCents,
    bundlePriceCents: draft.bundlePriceCents, accent: draft.accent, status: "draft",
    updatedAt: FieldValue.serverTimestamp(),
  });
  batch.set(db.doc(`miniExperts/${expertId}/private/draft`), { ...draft, updatedAt: FieldValue.serverTimestamp(), updatedBy: uid }, { merge: false });
  await batch.commit();
  return { expertId, ...draft, status: "draft" };
});

export const addMiniExpertTrainingMessage = onCall({ region: REGION, enforceAppCheck: true, consumeAppCheckToken: true }, async (request) => {
  const { uid } = await requireAdmin(request), expertId = String(request.data?.expertId || ""), text = cleanText(request.data?.text, 4000);
  if (!validId(expertId) || !text) throw new HttpsError("invalid-argument", "Mensagem de treinamento inválida.");
  if (!(await db.doc(`miniExperts/${expertId}`).get()).exists) throw new HttpsError("not-found", "Mini Expert não encontrado.");
  const role = request.data?.role === "assistant" ? "assistant" : "admin", ref = db.collection(`miniExperts/${expertId}/trainingMessages`).doc();
  await ref.create({ role, text, createdAt: FieldValue.serverTimestamp(), createdBy: uid });
  return { id: ref.id, role, text };
});

function expertAnswer(question, version, course) {
  const safe = cleanText(question, 1200);
  if (!safe) throw new HttpsError("invalid-argument", "Escreva uma pergunta.");
  if (blocksSensitive(safe)) return { text: "Por segurança, remova CPF, cartão, senha, token ou outro dado confidencial antes de continuar.", sources: [] };
  const terms = new Set(expertTokens(safe));
  const entries = (version.approvedKnowledge || []).map((entry) => {
    const haystack = expertTokens(`${entry.title} ${entry.text}`), score = haystack.reduce((sum, token) => sum + (terms.has(token) ? 1 : 0), 0);
    return { ...entry, score };
  }).sort((a, b) => b.score - a.score);
  const selected = entries.filter((entry) => entry.score > 0).slice(0, 3);
  const source = selected[0] || entries[0];
  if (!source) return { text: `Ainda não há conhecimento aprovado suficiente para responder com segurança sobre “${safe}”. Consulte a mentoria ${cleanText(course?.title, 120)} ou peça ao administrador para ampliar a base.`, sources: [] };
  const excerpt = cleanText(source.text, version.behavior?.depth === "profundo" ? 1600 : version.behavior?.depth === "conciso" ? 500 : 900);
  return { text: `${excerpt}\n\nPróximo passo: aplique isso a um caso real da mentoria ${cleanText(course?.title, 120)} e registre o resultado para acompanhar sua evolução.`, sources: selected.map((entry) => ({ id: entry.id, title: entry.title, source: entry.source })).slice(0, 3) };
}

export const publishMiniExpert = onCall({ region: REGION, enforceAppCheck: true, consumeAppCheckToken: true }, async (request) => {
  const { uid } = await requireAdmin(request), expertId = String(request.data?.expertId || "");
  if (!validId(expertId)) throw new HttpsError("invalid-argument", "Mini Expert inválido.");
  const draftSnapshot = await db.doc(`miniExperts/${expertId}/private/draft`).get();
  if (!draftSnapshot.exists) throw new HttpsError("not-found", "Rascunho não encontrado.");
  const draft = validateExpertDraft(draftSnapshot.data()), course = await db.doc(`catalog/${draft.courseId}`).get();
  await requireCleanExpertMaterials(expertId, draft.materials);
  if (!course.exists || course.data()?.published !== true) throw new HttpsError("failed-precondition", "A mentoria vinculada precisa estar publicada.");
  if (!draft.approvedKnowledge.length) throw new HttpsError("failed-precondition", "Aprove ao menos um bloco de conhecimento antes de publicar.");
  if (draft.priceCents <= 0 || draft.bundlePriceCents <= 0) throw new HttpsError("failed-precondition", "Configure os preços individual e do pacote.");
  const versionId = `${Date.now()}_${crypto.randomUUID().slice(0, 8)}`, version = { ...draft, versionId, publishedAt: FieldValue.serverTimestamp(), publishedBy: uid };
  const batch = db.batch();
  batch.set(db.doc(`miniExperts/${expertId}/versions/${versionId}`), version);
  batch.set(db.doc(`miniExperts/${expertId}`), { expertId, name: draft.name, description: draft.description, courseId: draft.courseId, objective: draft.objective, specialty: draft.specialty, priceCents: draft.priceCents, bundlePriceCents: draft.bundlePriceCents, accent: draft.accent, status: "published", publishedVersionId: versionId, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
  batch.set(db.doc(`expertAdminAudit/${crypto.randomUUID()}`), { action: "publish", expertId, versionId, adminUid: uid, createdAt: FieldValue.serverTimestamp() });
  await batch.commit();
  return { expertId, versionId, status: "published" };
});

export const restoreMiniExpertVersion = onCall({ region: REGION, enforceAppCheck: true, consumeAppCheckToken: true }, async (request) => {
  const { uid } = await requireAdmin(request), expertId = String(request.data?.expertId || ""), versionId = String(request.data?.versionId || "");
  if (!validId(expertId) || !validId(versionId)) throw new HttpsError("invalid-argument", "Versão inválida.");
  const snapshot = await db.doc(`miniExperts/${expertId}/versions/${versionId}`).get();
  if (!snapshot.exists) throw new HttpsError("not-found", "Versão não encontrada.");
  const restored = validateExpertDraft(snapshot.data()), batch = db.batch();
  batch.set(db.doc(`miniExperts/${expertId}/private/draft`), { ...restored, restoredFrom: versionId, updatedAt: FieldValue.serverTimestamp(), updatedBy: uid });
  batch.set(db.doc(`expertAdminAudit/${crypto.randomUUID()}`), { action: "restore", expertId, versionId, adminUid: uid, createdAt: FieldValue.serverTimestamp() });
  await batch.commit();
  return { expertId, restoredFrom: versionId, status: "draft" };
});

export const previewMiniExpert = onCall({ region: REGION, enforceAppCheck: true, consumeAppCheckToken: true }, async (request) => {
  await requireAdmin(request); const expertId = String(request.data?.expertId || "");
  if (!validId(expertId)) throw new HttpsError("invalid-argument", "Mini Expert inválido.");
  const draftSnapshot = await db.doc(`miniExperts/${expertId}/private/draft`).get();
  if (!draftSnapshot.exists) throw new HttpsError("not-found", "Rascunho não encontrado.");
  const draft = validateExpertDraft(draftSnapshot.data()), course = await db.doc(`catalog/${draft.courseId}`).get();
  return expertAnswer(request.data?.message, draft, course.data());
});

export const chatMiniExpert = onCall({ region: REGION, enforceAppCheck: true, consumeAppCheckToken: true }, async (request) => {
  const { uid } = requireAuth(request), expertId = String(request.data?.expertId || ""), message = cleanText(request.data?.message, 1200);
  if (!validId(expertId) || !message) throw new HttpsError("invalid-argument", "Mensagem inválida.");
  const rateRef = db.doc(`rateLimits/expert_${uid}`), now = Date.now();
  await db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(rateRef), value = snapshot.data() || {}, start = Number(value.windowStart || now), count = now - start < 60000 ? Number(value.count || 0) : 0;
    if (count >= 20) throw new HttpsError("resource-exhausted", "Muitas mensagens em sequência. Aguarde um minuto.");
    transaction.set(rateRef, { windowStart: count ? start : now, count: count + 1, updatedAt: Timestamp.now() });
  });
  const [expertSnapshot, entitlement] = await Promise.all([db.doc(`miniExperts/${expertId}`).get(), db.doc(`users/${uid}/expertEntitlements/${expertId}`).get()]);
  const expert = expertSnapshot.data();
  if (!expertSnapshot.exists || expert.status !== "published" || !entitlement.exists || entitlement.data()?.active !== true) throw new HttpsError("permission-denied", "Acesso ao Mini Expert não autorizado.");
  if (!(await hasCourseAccess(uid, String(expert.courseId)))) throw new HttpsError("permission-denied", "A mentoria vinculada não está disponível para esta conta.");
  const [versionSnapshot, courseSnapshot] = await Promise.all([db.doc(`miniExperts/${expertId}/versions/${expert.publishedVersionId}`).get(), db.doc(`catalog/${expert.courseId}`).get()]);
  if (!versionSnapshot.exists) throw new HttpsError("failed-precondition", "Versão publicada indisponível.");
  const answer = expertAnswer(message, versionSnapshot.data(), courseSnapshot.data()), batch = db.batch(), userMessageId = crypto.randomUUID(), assistantMessageId = crypto.randomUUID();
  batch.set(db.doc(`users/${uid}/expertConversations/${userMessageId}`), { expertId, role: "user", text: message, createdAt: FieldValue.serverTimestamp() });
  batch.set(db.doc(`users/${uid}/expertConversations/${assistantMessageId}`), { expertId, role: "assistant", text: answer.text, sources: answer.sources, versionId: expert.publishedVersionId, createdAt: FieldValue.serverTimestamp() });
  batch.set(db.doc(`users/${uid}/expertProgress/${expertId}`), { expertId, messageCount: FieldValue.increment(2), lastInteractionAt: FieldValue.serverTimestamp() }, { merge: true });
  await batch.commit();
  return { id: assistantMessageId, expertId, role: "assistant", text: answer.text, sources: answer.sources };
});

export const saveMiniExpertProgress = onCall({ region: REGION, enforceAppCheck: true, consumeAppCheckToken: true }, async (request) => {
  const { uid } = requireAuth(request), expertId = String(request.data?.expertId || ""), goal = cleanText(request.data?.goal, 300);
  if (!validId(expertId)) throw new HttpsError("invalid-argument", "Mini Expert inválido.");
  const [expertSnapshot, entitlement] = await Promise.all([db.doc(`miniExperts/${expertId}`).get(), db.doc(`users/${uid}/expertEntitlements/${expertId}`).get()]);
  const expert = expertSnapshot.data();
  if (!expertSnapshot.exists || expert.status !== "published" || !entitlement.exists || entitlement.data()?.active !== true || !(await hasCourseAccess(uid, String(expert.courseId)))) {
    throw new HttpsError("permission-denied", "Acesso ao Mini Expert não autorizado.");
  }
  const tasks = Array.isArray(request.data?.tasks) ? request.data.tasks.slice(0, 12).map((task, index) => ({
    id: validId(task?.id) ? String(task.id) : `task_${index + 1}`,
    title: cleanText(task?.title, 160), done: task?.done === true,
  })).filter((task) => task.title) : [];
  await db.doc(`users/${uid}/expertProgress/${expertId}`).set({ expertId, goal, tasks, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
  return { expertId, goal, tasks };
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
