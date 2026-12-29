// Backend de Consultoria Complementar (Mini Experts) e Portal do Criador (submissão e revisão pelo admin).
const clean = (value, max) => String(value ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max);
const safeId = (value) => /^[A-Za-z0-9_-]{1,128}$/.test(String(value || ""));
const iso = (value) => value?.toDate?.()?.toISOString?.() || "";

export const CONSULTANCY_STATUSES = ["requested", "proposal_sent", "accepted", "completed", "cancelled"];
export const CREATOR_STATUSES = ["pending_review", "approved", "rejected"];

export function validateConsultancyInput(data = {}) {
  const expertId = clean(data.expertId, 80);
  const expertName = clean(data.expertName, 140);
  const scenario = clean(data.scenario, 2000);
  const goal = clean(data.goal, 400);
  const budget = clean(data.budget, 80);
  if (!safeId(expertId)) return { error: "Mini Expert inválido." };
  if (!scenario) return { error: "Descreva seu cenário para solicitar a consultoria." };
  return { value: { expertId, expertName, scenario, goal, budget } };
}

export function validateCreatorSubmission(data = {}) {
  const name = clean(data.name, 120);
  const headline = clean(data.headline, 240);
  const category = clean(data.category || "Estratégia", 80);
  const instructions = clean(data.instructions, 3000);
  const courseId = clean(data.courseId || "1", 40);
  const monthlyPrice = Math.max(0, Number(data.monthlyPrice) || 0);
  const oneTimePrice = Math.max(0, Number(data.oneTimePrice) || 0);
  if (!name) return { error: "Informe o nome do Mini Expert." };
  return { value: { name, headline, category, instructions, courseId, monthlyPrice, oneTimePrice } };
}

export function validateExpertReview(data = {}) {
  const expertId = clean(data.expertId, 80);
  const rating = Math.round(Number(data.rating));
  const comment = clean(data.comment, 1000);
  if (!safeId(expertId)) return { error: "Mini Expert inválido." };
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return { error: "Avaliação deve ser de 1 a 5 estrelas." };
  if (!comment) return { error: "Escreva um comentário para sua avaliação." };
  return { value: { expertId, rating, comment } };
}

export function createCreatorConsultancyService({ db, FieldValue, HttpsError, requireAuth, requireAdmin, enforceOperationRate, audit }) {
  const fail = (res) => { if (res.error) throw new HttpsError("invalid-argument", res.error); return res.value; };

  async function isAdmin(request) {
    try { await requireAdmin(request); return true; } catch { return false; }
  }

  async function createConsultancyRequest(request) {
    const { uid, email } = requireAuth(request);
    const input = fail(validateConsultancyInput(request.data));
    await enforceOperationRate(uid, "consultancy-request", 5, 24 * 60 * 60 * 1000);
    const userSnap = await db.doc(`users/${uid}`).get();
    const studentName = clean(userSnap.data()?.name || email, 120);
    const ref = db.collection("consultancyRequests").doc();
    const doc = { ...input, uid, studentName, studentEmail: clean(email, 160), status: "requested", proposal: "", createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() };
    await ref.create(doc);
    await audit.record({ actorUid: uid, actorRole: "student", action: "consultancy.requested", resource: ref.id, result: "success", metadata: { expertId: input.expertId } });
    return { id: ref.id, ...input, uid, studentName, status: "requested", proposal: "", createdAt: new Date().toISOString() };
  }

  async function listConsultancyRequests(request) {
    const { uid } = requireAuth(request);
    const admin = await isAdmin(request);
    const query = admin ? db.collection("consultancyRequests").limit(200) : db.collection("consultancyRequests").where("uid", "==", uid).limit(50);
    const snap = await query.get();
    return snap.docs.map((d) => ({ id: d.id, ...d.data(), createdAt: iso(d.data().createdAt), updatedAt: iso(d.data().updatedAt) })).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  }

  async function updateConsultancyRequest(request) {
    const { uid: actor } = await requireAdmin(request);
    const id = clean(request.data?.requestId, 128), status = clean(request.data?.status, 40), proposal = clean(request.data?.proposal, 2000);
    if (!safeId(id) || !CONSULTANCY_STATUSES.includes(status)) throw new HttpsError("invalid-argument", "Atualização de consultoria inválida.");
    const ref = db.doc(`consultancyRequests/${id}`), snap = await ref.get();
    if (!snap.exists) throw new HttpsError("not-found", "Pedido de consultoria não encontrado.");
    await ref.set({ status, ...(proposal ? { proposal } : {}), updatedAt: FieldValue.serverTimestamp(), updatedBy: actor }, { merge: true });
    await audit.record({ actorUid: actor, actorRole: "admin", action: "admin.consultancy.updated", resource: id, result: "success", metadata: { status } });
    return { id, status, proposal };
  }

  async function submitCreatorExpert(request) {
    const { uid, email } = requireAuth(request);
    const input = fail(validateCreatorSubmission(request.data));
    await enforceOperationRate(uid, "creator-submit", 5, 24 * 60 * 60 * 1000);
    const userSnap = await db.doc(`users/${uid}`).get();
    const creatorName = clean(userSnap.data()?.name || email, 120);
    const ref = db.collection("creatorExperts").doc();
    await ref.create({ ...input, uid, creatorName, creatorEmail: clean(email, 160), status: "pending_review", reviewNote: "", createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() });
    await audit.record({ actorUid: uid, actorRole: "student", action: "creator.expert.submitted", resource: ref.id, result: "success", metadata: { name: input.name } });
    return { id: ref.id, ...input, uid, creatorName, status: "pending_review", createdAt: new Date().toISOString() };
  }

  async function listCreatorExperts(request) {
    const { uid } = requireAuth(request);
    const admin = await isAdmin(request);
    const query = admin ? db.collection("creatorExperts").limit(200) : db.collection("creatorExperts").where("uid", "==", uid).limit(50);
    const snap = await query.get();
    return snap.docs.map((d) => ({ id: d.id, ...d.data(), createdAt: iso(d.data().createdAt), updatedAt: iso(d.data().updatedAt) })).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  }

  async function reviewCreatorExpert(request) {
    const { uid: actor } = await requireAdmin(request);
    const id = clean(request.data?.submissionId, 128), status = clean(request.data?.status, 30), note = clean(request.data?.note, 1000);
    if (!safeId(id) || !CREATOR_STATUSES.includes(status)) throw new HttpsError("invalid-argument", "Revisão de Mini Expert inválida.");
    const ref = db.doc(`creatorExperts/${id}`), snap = await ref.get();
    if (!snap.exists) throw new HttpsError("not-found", "Submissão não encontrada.");
    await ref.set({ status, reviewNote: note, reviewedBy: actor, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
    await audit.record({ actorUid: actor, actorRole: "admin", action: "admin.creator_expert.reviewed", resource: id, result: "success", metadata: { status } });
    return { id, status, reviewNote: note };
  }


  async function createExpertReview(request) {
    const { uid, email } = requireAuth(request);
    const input = fail(validateExpertReview(request.data));
    await enforceOperationRate(uid, "expert-review", 10, 24 * 60 * 60 * 1000);
    const userSnap = await db.doc(`users/${uid}`).get();
    const author = clean(userSnap.data()?.name || email || "Aluno", 120);
    const ref = db.collection("expertReviews").doc();
    await ref.create({ ...input, uid, author, createdAt: FieldValue.serverTimestamp() });
    await audit.record({ actorUid: uid, actorRole: "student", action: "expert.review.created", resource: ref.id, result: "success", metadata: { expertId: input.expertId, rating: input.rating } });
    return { id: ref.id, ...input, author, createdAt: new Date().toISOString() };
  }

  async function listExpertReviews(request) {
    const expertId = clean(request.data?.expertId, 80);
    const query = expertId && safeId(expertId)
      ? db.collection("expertReviews").where("expertId", "==", expertId).limit(100)
      : db.collection("expertReviews").limit(100);
    const snap = await query.get();
    return snap.docs.map((d) => ({ id: d.id, expertId: d.data().expertId, rating: Number(d.data().rating) || 5, comment: clean(d.data().comment, 1000), author: clean(d.data().author || "Aluno", 120), createdAt: iso(d.data().createdAt) })).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  }

  return { createConsultancyRequest, listConsultancyRequests, updateConsultancyRequest, submitCreatorExpert, listCreatorExperts, reviewCreatorExpert, createExpertReview, listExpertReviews };
}
