// Operações administrativas com validação no servidor: agendamentos, chat do mentor e chamados.
export const MENTOR_REQUEST_STATUSES = ["requested", "confirmed", "completed", "cancelled"];
export const TICKET_STATUSES = ["open", "ai", "human", "waiting_customer", "financial_review", "resolving", "resolved", "closed"];

const text = (value, max) => String(value ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max);
const safeId = (value) => /^[A-Za-z0-9_-]{1,128}$/.test(String(value || ""));

export function validateMentorRequestPatch(data = {}) {
  const uid = String(data.uid || ""), requestId = String(data.requestId || ""), status = String(data.status || "");
  if (!safeId(uid) || !safeId(requestId)) return { error: "Identificador de agendamento inválido." };
  if (!MENTOR_REQUEST_STATUSES.includes(status)) return { error: "Status de agendamento inválido." };
  return { value: { uid, requestId, status } };
}

export function validateMentorReply(data = {}) {
  const uid = String(data.uid || ""), courseId = String(data.courseId || ""), body = text(data.text, 1200);
  if (!safeId(uid) || !/^[0-9]{1,6}$/.test(courseId)) return { error: "Conversa inválida." };
  const attachments = Array.isArray(data.attachments)
    ? data.attachments.slice(0, 5).map((f) => ({ uploadId: text(f?.uploadId, 80), name: text(f?.name, 140), size: Math.max(0, Number(f?.size) || 0), type: text(f?.type, 80) })).filter((f) => f.name)
    : [];
  if (!body && !attachments.length) return { error: "Escreva uma mensagem ou anexe um arquivo para o aluno." };
  return { value: { uid, courseId, text: body || `Arquivo(s) enviado(s): ${attachments.map((f) => f.name).join(", ")}`, attachments } };
}

export function validateTicketPatch(data = {}) {
  const ticketId = String(data.ticketId || "");
  if (!safeId(ticketId)) return { error: "Chamado inválido." };
  const patch = {};
  if (data.status !== undefined) {
    if (!TICKET_STATUSES.includes(String(data.status))) return { error: "Status de chamado inválido." };
    patch.status = String(data.status);
  }
  if (data.assignedTo !== undefined) patch.assignedTo = text(data.assignedTo, 80);
  if (!Object.keys(patch).length) return { error: "Nada para atualizar." };
  return { value: { ticketId, patch } };
}

const iso = (value) => value?.toDate?.()?.toISOString?.() || "";

export function createAdminOps({ db, FieldValue, HttpsError, requireAdmin, audit }) {
  const fail = (result) => { if (result.error) throw new HttpsError("invalid-argument", result.error); return result.value; };

  async function userNames(uids) {
    const refs = [...new Set(uids)].map((uid) => db.doc(`users/${uid}`));
    if (!refs.length) return {};
    const snaps = await db.getAll(...refs);
    return Object.fromEntries(snaps.map((snap) => [snap.id, text(snap.data()?.name || snap.data()?.displayName || snap.data()?.email, 80)]));
  }

  async function listMentorRequests(request) {
    await requireAdmin(request);
    const snap = await db.collectionGroup("mentorRequests").limit(300).get();
    const rows = snap.docs.map((doc) => ({ id: doc.id, uid: doc.ref.parent.parent.id, ...doc.data(), createdAt: iso(doc.data().createdAt), updatedAt: iso(doc.data().updatedAt), confirmedAt: iso(doc.data().confirmedAt) }));
    const names = await userNames(rows.map((row) => row.uid));
    return rows.map((row) => ({ ...row, courseId: Number(row.courseId), studentName: names[row.uid] || "" })).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  }

  async function updateMentorRequest(request) {
    const { uid: actor } = await requireAdmin(request), { uid, requestId, status } = fail(validateMentorRequestPatch(request.data));
    const ref = db.doc(`users/${uid}/mentorRequests/${requestId}`), snap = await ref.get();
    if (!snap.exists) throw new HttpsError("not-found", "Agendamento não encontrado.");
    await ref.set({ status, updatedAt: FieldValue.serverTimestamp(), ...(status === "confirmed" ? { confirmedAt: FieldValue.serverTimestamp() } : {}) }, { merge: true });
    await audit.record({ actorUid: actor, actorRole: "admin", action: "admin.mentor_request.updated", resource: `users/${uid}/mentorRequests/${requestId}`, result: "success", metadata: { status } });
    return { id: requestId, uid, status };
  }

  async function listMentorMessages(request) {
    await requireAdmin(request);
    const snap = await db.collectionGroup("mentorMessages").limit(500).get();
    const rows = snap.docs.map((doc) => ({ id: doc.id, uid: doc.ref.parent.parent.id, ...doc.data(), createdAt: iso(doc.data().createdAt) }));
    const names = await userNames(rows.map((row) => row.uid));
    return rows.map((row) => ({ ...row, courseId: Number(row.courseId), studentName: names[row.uid] || "" })).sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
  }

  async function replyMentorMessage(request) {
    const { uid: actor } = await requireAdmin(request), { uid, courseId, text: body, attachments } = fail(validateMentorReply(request.data));
    const ref = db.collection(`users/${uid}/mentorMessages`).doc();
    await ref.create({ courseId, role: "mentor", text: body, ...(attachments.length ? { attachments } : {}), authorUid: actor, createdAt: FieldValue.serverTimestamp() });
    await audit.record({ actorUid: actor, actorRole: "admin", action: "admin.mentor_message.sent", resource: `users/${uid}/mentorMessages/${ref.id}`, result: "success", metadata: { courseId, characters: body.length, attachments: attachments.length } });
    return { id: ref.id, uid, courseId: Number(courseId), role: "mentor", text: body, files: attachments, createdAt: new Date().toISOString() };
  }

  async function updateTicket(request) {
    const { uid: actor } = await requireAdmin(request), { ticketId, patch } = fail(validateTicketPatch(request.data));
    const ref = db.doc(`supportTickets/${ticketId}`), snap = await ref.get();
    if (!snap.exists) throw new HttpsError("not-found", "Chamado não encontrado.");
    await ref.set({ ...patch, updatedAt: FieldValue.serverTimestamp(), ...(patch.status === "closed" ? { closedAt: FieldValue.serverTimestamp(), closedBy: actor } : {}), ...(patch.status === "resolved" ? { resolvedAt: FieldValue.serverTimestamp() } : {}) }, { merge: true });
    await audit.record({ actorUid: actor, actorRole: "admin", action: "admin.support_ticket.updated", resource: ticketId, result: "success", metadata: patch });
    return { ticketId, ...patch };
  }

  async function grantCourseAccess(request) {
    const { uid: actor } = await requireAdmin(request);
    const ticketId = String(request.data?.ticketId || ""), courseId = String(request.data?.courseId || "");
    if (!safeId(ticketId) || !/^[0-9]{1,6}$/.test(courseId)) throw new HttpsError("invalid-argument", "Dados inválidos para liberar acesso.");
    const ticketSnap = await db.doc(`supportTickets/${ticketId}`).get();
    if (!ticketSnap.exists) throw new HttpsError("not-found", "Chamado não encontrado.");
    const targetUid = String(ticketSnap.data()?.uid || "");
    if (!safeId(targetUid)) throw new HttpsError("failed-precondition", "Chamado sem aluno vinculado.");
    const batch = db.batch();
    batch.set(db.doc(`users/${targetUid}/enrollments/${courseId}`), {
      courseId, status: "active", source: "vant_care_manual", grantedBy: actor, ticketId,
      grantedAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(),
    }, { merge: true });
    batch.set(db.doc(`supportTickets/${ticketId}`), { status: "resolved", resolvedAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() }, { merge: true });
    await batch.commit();
    await audit.record({ actorUid: actor, actorRole: "admin", action: "admin.support.access_granted", resource: `users/${targetUid}/enrollments/${courseId}`, result: "success", metadata: { ticketId, courseId } });
    return { granted: true, uid: targetUid, courseId: Number(courseId) };
  }

  return { listMentorRequests, updateMentorRequest, listMentorMessages, replyMentorMessage, updateTicket, grantCourseAccess };
}
