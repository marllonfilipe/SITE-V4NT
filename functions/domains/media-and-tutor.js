// Domínio de mídia/vídeo protegido, validação de cupons e Mentor IA com provedor externo.
import crypto from "node:crypto";

export function createMediaAndTutorService({
  db, getAuth, getStorage, HttpsError, requireAuth, requireAdmin, enforceOperationRate,
  hasCourseAccess, validId, cleanText, normalizeCouponCode, couponAppliesToCourse,
  callExternalAiProvider, aiProviderUrl, aiProviderToken,
}) {
  async function authorizeCourseVideoUpload(request) {
    const { uid } = await requireAdmin(request), courseId = String(request.data?.courseId || ""), scope = request.data?.scope === "public" ? "public" : "protected";
    if (!validId(courseId)) throw new HttpsError("invalid-argument", "Mentoria inválida.");
    await enforceOperationRate(uid, "course-video-upload", 15, 60 * 60 * 1000);
    return { uploadId: crypto.randomUUID(), courseId, uid, targetScope: scope };
  }

  async function getCourseVideoUrl(request) {
    const { uid } = requireAuth(request), courseId = String(request.data?.courseId || ""), storagePath = cleanText(request.data?.storagePath, 300);
    if (!validId(courseId) || !/^courses\/[A-Za-z0-9_-]+\/(public|protected)\/[A-Za-z0-9._-]+$/.test(storagePath)) throw new HttpsError("invalid-argument", "Caminho de vídeo inválido.");
    if (!storagePath.startsWith(`courses/${courseId}/`)) throw new HttpsError("permission-denied", "Vídeo não pertence a esta mentoria.");
    if (!storagePath.startsWith(`courses/${courseId}/public/`)) {
      const user = await getAuth().getUser(uid);
      const isAdmin = user.customClaims?.admin === true && user.disabled !== true;
      if (!isAdmin && !(await hasCourseAccess(uid, courseId))) throw new HttpsError("permission-denied", "Acesso à aula não autorizado.");
    }
    const file = getStorage().bucket().file(storagePath);
    const [meta] = await file.getMetadata().catch(() => [null]);
    if (!meta || meta.metadata?.scanStatus !== "clean") throw new HttpsError("failed-precondition", "Vídeo ainda em verificação de segurança ou indisponível.");
    const [url] = await file.getSignedUrl({ action: "read", expires: Date.now() + 60 * 60 * 1000 });
    return { url, expiresInSec: 3600 };
  }

  async function authorizeMentorUpload(request) {
    const { uid } = requireAuth(request), courseId = String(request.data?.courseId || "");
    if (!validId(courseId)) throw new HttpsError("invalid-argument", "Mentoria inválida.");
    const user = await getAuth().getUser(uid);
    const isAdmin = user.customClaims?.admin === true && user.disabled !== true;
    if (!isAdmin && !(await hasCourseAccess(uid, courseId))) throw new HttpsError("permission-denied", "Acesso à mentoria não autorizado.");
    await enforceOperationRate(uid, "mentor-upload", 10, 60 * 60 * 1000);
    return { uploadId: crypto.randomUUID(), courseId, uid };
  }

  async function validateCheckoutCoupon(request) {
    const { uid } = requireAuth(request);
    await enforceOperationRate(uid, "coupon-check", 25, 60 * 60 * 1000);
    const code = normalizeCouponCode(request.data?.code), courseId = cleanText(request.data?.courseId, 40), courseTitle = cleanText(request.data?.courseTitle, 160);
    if (!code) return { valid: false, reason: "Informe um código de cupom." };
    const snap = await db.doc(`coupons/${code}`).get();
    if (!snap.exists) return { valid: false, reason: "Cupom não encontrado." };
    const coupon = snap.data();
    if (!couponAppliesToCourse(coupon, courseId, courseTitle)) return { valid: false, reason: "Cupom inativo ou não aplicável a este produto." };
    return { valid: true, code, discountPct: Math.max(0, Math.min(90, Number(coupon.discountPct) || 0)) };
  }

  async function chatAiTutor(request) {
    const { uid } = requireAuth(request);
    const message = cleanText(request.data?.message, 1200), courseId = cleanText(request.data?.courseId, 40), lessonTitle = cleanText(request.data?.lessonTitle, 180);
    const history = Array.isArray(request.data?.history) ? request.data.history.slice(-10) : [];
    if (!message) throw new HttpsError("invalid-argument", "Escreva uma dúvida para o Mentor IA.");
    await enforceOperationRate(uid, "ai-tutor", 30, 60 * 60 * 1000);
    const [subSnap, courseSnap] = await Promise.all([db.doc(`users/${uid}/subscriptions/current`).get(), courseId && validId(courseId) ? db.doc(`catalog/${courseId}`).get() : Promise.resolve(null)]);
    const planId = String(subSnap.data()?.planId || ""), activeSub = subSnap.exists && subSnap.data()?.status === "active";
    if (!activeSub || !["professional", "corporate", "elite"].includes(planId)) throw new HttpsError("permission-denied", "O Mentor IA exige assinatura Professional, Corporate ou Elite ativa.");
    const course = courseSnap?.exists ? courseSnap.data() : null;
    const courseTitle = cleanText(course?.title || request.data?.courseTitle || "VANT Academy", 160);
    try {
      const ext = await callExternalAiProvider({
        endpoint: aiProviderUrl.value(), token: aiProviderToken.value(), channel: "mentor_ia",
        system: `Você é o Mentor IA da VANT Academy. Responda em português do Brasil de forma prática e objetiva sobre a mentoria "${courseTitle}"${lessonTitle ? ` (aula: "${lessonTitle}")` : ""}.`,
        messages: [...history.map((m) => ({ role: m?.role === "assistant" ? "assistant" : "user", content: cleanText(m?.text || m?.content, 1200) })), { role: "user", content: message }],
        context: { uid, planId, courseId, courseTitle, lessonTitle },
      });
      if (ext.usedExternal && ext.text) return { text: ext.text, provider: "external", model: ext.model || "" };
    } catch { /* fallback */ }
    return {
      text: `Sobre "${courseTitle}"${lessonTitle ? ` (${lessonTitle})` : ""}: aplique o método em 3 passos práticos — 1) defina o objetivo semanal mensurável; 2) execute o roteiro da aula com 1 caso real hoje; 3) registre os gargalos para ajustar no próximo ciclo. (Provedor externo de IA pronto para ativação via VANT_AI_PROVIDER_URL.)`,
      provider: "fallback",
    };
  }

  return { authorizeCourseVideoUpload, getCourseVideoUrl, authorizeMentorUpload, validateCheckoutCoupon, chatAiTutor };
}
