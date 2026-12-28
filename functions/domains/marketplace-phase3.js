import crypto from "node:crypto";

const clean = (value, max) => String(value || "").replace(/[<>]/g, "").replace(/\s+/g, " ").trim().slice(0, max);
const validId = (value) => /^[A-Za-z0-9_-]{1,80}$/.test(String(value || ""));

export function createPhase3Service({ db, FieldValue, HttpsError, requireAuth, requireAdmin, enforceOperationRate, audit }) {
  async function submitExpertReview(request) {
    const { uid } = requireAuth(request), data = request.data || {};
    await enforceOperationRate(uid, "expert-review", 5, 60 * 60 * 1000);
    const expertId = clean(data.expertId, 80);
    const rating = Math.round(Number(data.rating));
    const comment = clean(data.comment, 400);
    if (!validId(expertId) || rating < 1 || rating > 5 || !comment) {
      throw new HttpsError("invalid-argument", "Avaliação inválida.");
    }
    const reviewId = `${expertId}_${uid}`;
    await db.doc(`expertReviews/${reviewId}`).set({
      expertId,
      rating,
      comment,
      authorLabel: "Aluno verificado",
      updatedAt: FieldValue.serverTimestamp(),
    }, { merge: true });
    await audit.record({ actorUid: uid, actorRole: "student", action: "expert.review.submitted", resource: reviewId, result: "success", metadata: { expertId, rating } });
    return { id: reviewId, expertId, rating };
  }

  async function createConsultancyRequest(request) {
    const { uid } = requireAuth(request), data = request.data || {};
    await enforceOperationRate(uid, "consultancy-request", 5, 60 * 60 * 1000);
    const expertId = clean(data.expertId, 80);
    const service = clean(data.service, 120);
    const scenario = clean(data.scenario, 1200);
    if (!validId(expertId) || !service || !scenario) {
      throw new HttpsError("invalid-argument", "Preencha serviço e cenário.");
    }
    const id = crypto.randomUUID();
    await db.doc(`consultancyRequests/${id}`).create({
      uid,
      expertId,
      service,
      scenario,
      team: clean(data.team, 80),
      deadline: clean(data.deadline, 80),
      status: "requested",
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
    await audit.record({ actorUid: uid, actorRole: "student", action: "consultancy.requested", resource: id, result: "success", metadata: { expertId, service } });
    return { id, status: "requested" };
  }

  async function saveCreatorDraft(request) {
    const { uid } = requireAuth(request), data = request.data || {};
    await enforceOperationRate(uid, "creator-draft", 20, 60 * 60 * 1000);
    const draftId = validId(data.id) ? clean(data.id, 80) : crypto.randomUUID();
    const ref = db.doc(`creatorDrafts/${draftId}`);
    const existing = await ref.get();
    if (existing.exists && existing.data()?.creatorUid !== uid) {
      throw new HttpsError("permission-denied", "Rascunho pertence a outro criador.");
    }
    const name = clean(data.name, 120);
    if (!name) throw new HttpsError("invalid-argument", "Informe o nome do Mini Expert.");
    const status = data.submitForReview === true ? "pending_review" : "draft";
    await ref.set({
      creatorUid: uid,
      name,
      specialty: clean(data.specialty, 160),
      description: clean(data.description, 800),
      courseId: clean(data.courseId, 40),
      instructions: clean(data.instructions, 2000),
      status,
      updatedAt: FieldValue.serverTimestamp(),
    }, { merge: true });
    await audit.record({ actorUid: uid, actorRole: "creator", action: "creator.draft.saved", resource: draftId, result: "success", metadata: { status } });
    return { id: draftId, status };
  }

  async function assignSupportTicket(request) {
    const { uid } = await requireAdmin(request), data = request.data || {};
    const ticketId = clean(data.ticketId, 80), assignedTo = clean(data.assignedTo, 120);
    if (!validId(ticketId) || !assignedTo) throw new HttpsError("invalid-argument", "Chamado ou responsável inválido.");
    const ref = db.doc(`supportTickets/${ticketId}`);
    const snap = await ref.get();
    if (!snap.exists) throw new HttpsError("not-found", "Chamado não encontrado.");
    await ref.set({ assignedTo, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
    await audit.record({ actorUid: uid, actorRole: "admin", action: "support.ticket.assigned", resource: ticketId, result: "success", metadata: { assignedTo } });
    return { ticketId, assignedTo };
  }

  return { submitExpertReview, createConsultancyRequest, saveCreatorDraft, assignSupportTicket };
}
