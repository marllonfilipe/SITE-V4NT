import crypto from "node:crypto";

const CATEGORIES = new Set(["financeiro", "assinaturas", "reembolsos", "produtos", "acesso", "cancelamentos", "reclamacoes", "outros"]);
const clean = (value, max) => String(value || "").replace(/[<>]/g, "").replace(/\s+/g, " ").trim().slice(0, max);
const validId = (value) => /^[A-Za-z0-9_-]{1,80}$/.test(String(value || ""));
const ticketView = (snapshot) => ({ id: snapshot.id, ...snapshot.data(), createdAt: snapshot.data()?.createdAt?.toDate?.()?.toISOString?.() || "", updatedAt: snapshot.data()?.updatedAt?.toDate?.()?.toISOString?.() || "" });
const refundView = (snapshot) => ({ id: snapshot.id, ...snapshot.data(), createdAt: snapshot.data()?.createdAt?.toDate?.()?.toISOString?.() || "", updatedAt: snapshot.data()?.updatedAt?.toDate?.()?.toISOString?.() || "", reviewedAt: snapshot.data()?.reviewedAt?.toDate?.()?.toISOString?.() || "" });

export function createSupportService({ db, FieldValue, HttpsError, requireAuth, requireAdmin, enforceOperationRate, audit, mercadoPagoAccessToken, careAiUrl, careAiToken }) {
  async function identity(request, allowAdmin = false) {
    if (allowAdmin && request.auth?.token?.admin === true) return { ...(await requireAdmin(request)), role: "admin" };
    return { ...requireAuth(request), role: "customer" };
  }
  async function getTicket(ticketId, uid, isAdmin = false) {
    if (!validId(ticketId)) throw new HttpsError("invalid-argument", "Chamado inválido.");
    const snapshot = await db.doc(`supportTickets/${ticketId}`).get();
    if (!snapshot.exists) throw new HttpsError("not-found", "Chamado não encontrado.");
    if (!isAdmin && snapshot.data()?.uid !== uid) throw new HttpsError("permission-denied", "Acesso ao chamado não autorizado.");
    return { snapshot, ticket: snapshot.data() };
  }
  async function relatedOrder(uid, orderId) {
    if (!orderId) return null;
    if (!validId(orderId)) throw new HttpsError("invalid-argument", "Pedido inválido.");
    const snapshot = await db.doc(`orders/${orderId}`).get(), order = snapshot.exists ? snapshot.data() : (await db.doc(`users/${uid}/orders/${orderId}`).get()).data();
    if (!order || order.uid !== uid) throw new HttpsError("permission-denied", "Pedido não pertence à conta.");
    return { id: orderId, ...order };
  }
  async function enqueue(kind, uid, ticketId) {
    try { await db.doc(`automationEvents/support_${ticketId}`).create({ kind, uid, ticketId, status: "queued", channels: ["email", "whatsapp"], attempts: 0, createdAt: FieldValue.serverTimestamp() }); } catch (error) { if (Number(error?.code) !== 6 && error?.code !== "already-exists") throw error; }
  }
  async function createTicket(request) {
    const { uid } = requireAuth(request), data = request.data || {};
    await enforceOperationRate(uid, "support-ticket", 10, 60 * 60 * 1000);
    const category = clean(data.category, 30).toLowerCase(), subject = clean(data.subject || data.description, 160), description = clean(data.description, 4000);
    if (!CATEGORIES.has(category) || !subject || !description) throw new HttpsError("invalid-argument", "Categoria e descrição são obrigatórias.");
    const order = await relatedOrder(uid, clean(data.orderId, 80)), ticketId = crypto.randomUUID(), protocol = `VC-${new Date().getFullYear()}-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
    const ticket = { uid, protocol, category, subcategory: clean(data.subcategory, 80), subject, description, orderId: order?.id || "", productId: clean(data.productId, 80), subscriptionId: clean(data.subscriptionId, 80), priority: ["low", "normal", "high", "urgent"].includes(data.priority) ? data.priority : "normal", status: "open", assignedTo: "", aiSummary: "", createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() };
    const batch = db.batch();
    batch.create(db.doc(`supportTickets/${ticketId}`), ticket);
    batch.create(db.doc(`supportTickets/${ticketId}/messages/${crypto.randomUUID()}`), { authorUid: uid, authorRole: "customer", body: description, internal: false, createdAt: FieldValue.serverTimestamp() });
    await batch.commit(); await enqueue("support_opened", uid, ticketId);
    await audit.record({ actorUid: uid, actorRole: "customer", action: "support.ticket.created", resource: ticketId, result: "success", metadata: { protocol, category, orderId: order?.id || "" } });
    return { id: ticketId, protocol, ...ticket, status: "open" };
  }
  async function listTickets(request) {
    const identityValue = await identity(request, true), query = db.collection("supportTickets"), snapshot = identityValue.role === "admin" ? await query.limit(100).get() : await query.where("uid", "==", identityValue.uid).limit(50).get();
    return snapshot.docs.map(ticketView).sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
  }
  async function getTicketData(request) {
    const identityValue = await identity(request, true), ticketId = clean(request.data?.ticketId, 80), { ticket } = await getTicket(ticketId, identityValue.uid, identityValue.role === "admin"), messages = await db.collection(`supportTickets/${ticketId}/messages`).limit(300).get();
    return { ticket: { id: ticketId, ...ticket }, messages: messages.docs.map((item) => ({ id: item.id, ...item.data(), createdAt: item.data()?.createdAt?.toDate?.()?.toISOString?.() || "" })) };
  }
  async function addMessage(request) {
    const identityValue = await identity(request, true), ticketId = clean(request.data?.ticketId, 80), body = clean(request.data?.body, 4000), internal = request.data?.internal === true;
    if (!body) throw new HttpsError("invalid-argument", "Mensagem vazia.");
    await enforceOperationRate(identityValue.uid, "support-message", 30, 60 * 60 * 1000);
    const { ticket } = await getTicket(ticketId, identityValue.uid, identityValue.role === "admin");
    if (internal && identityValue.role !== "admin") throw new HttpsError("permission-denied", "Nota interna exige permissão administrativa.");
    if (ticket.status === "closed") throw new HttpsError("failed-precondition", "Chamado encerrado.");
    const messageId = crypto.randomUUID(), authorRole = internal ? "internal" : identityValue.role === "admin" ? "agent" : "customer";
    await db.doc(`supportTickets/${ticketId}/messages/${messageId}`).create({ authorUid: identityValue.uid, authorRole, body, internal, createdAt: FieldValue.serverTimestamp() });
    const nextStatus = identityValue.role === "admin" ? "waiting_customer" : ticket.status === "resolved" ? "open" : ticket.status;
    await db.doc(`supportTickets/${ticketId}`).set({ status: nextStatus, updatedAt: FieldValue.serverTimestamp(), ...(identityValue.role === "admin" && !ticket.firstResponseAt ? { firstResponseAt: FieldValue.serverTimestamp() } : {}) }, { merge: true });
    await enqueue("support_message", ticket.uid, ticketId); await audit.record({ actorUid: identityValue.uid, actorRole: authorRole, action: "support.message.added", resource: ticketId, result: "success", metadata: { internal, characters: body.length } });
    return { id: messageId, ticketId, body, authorRole, internal, createdAt: new Date().toISOString() };
  }
  async function humanHandoff(request) {
    const identityValue = await identity(request, true), ticketId = clean(request.data?.ticketId, 80), summary = clean(request.data?.summary, 2000), { ticket } = await getTicket(ticketId, identityValue.uid, identityValue.role === "admin");
    await db.doc(`supportTickets/${ticketId}`).set({ status: "human", humanHandoff: true, aiSummary: summary || ticket.aiSummary || "Transferência solicitada pelo cliente.", updatedAt: FieldValue.serverTimestamp() }, { merge: true }); await enqueue("support_handoff", ticket.uid, ticketId);
    await audit.record({ actorUid: identityValue.uid, actorRole: identityValue.role, action: "support.handoff.requested", resource: ticketId, result: "success", metadata: {} }); return { ticketId, status: "human" };
  }
  async function customerOrders(request) { const { uid } = requireAuth(request), snapshot = await db.collection(`users/${uid}/orders`).limit(100).get(); return snapshot.docs.map((item) => { const value = item.data(); return { id: item.id, orderId: value.no || item.id, title: clean(value.t, 180), status: clean(value.status, 30), providerPaymentId: clean(value.providerPaymentId, 80), amount: Number(value.v) || 0, date: clean(value.d, 40), courseId: clean(value.courseId, 80) }; }); }
  async function customerSubscriptions(request) { const { uid } = requireAuth(request), snapshot = await db.doc(`users/${uid}/subscriptions/current`).get(); if (!snapshot.exists) return []; const value = snapshot.data(); return [{ id: snapshot.id, planId: clean(value.planId, 40), status: clean(value.status, 30), currentPeriodEnd: value.currentPeriodEnd || "", expiresAt: value.expiresAt?.toDate?.()?.toISOString?.() || "", providerSubscriptionId: clean(value.providerSubscriptionId, 80) }]; }
  async function paymentStatus(request) { const { uid } = requireAuth(request), order = await relatedOrder(uid, clean(request.data?.orderId, 80)); return { orderId: order.id, status: clean(order.status, 30), statusDetail: clean(order.statusDetail, 120), amount: Number(order.expectedCents || order.v * 100) / 100, currency: clean(order.currency, 10) || "BRL", updatedAt: order.updatedAt?.toDate?.()?.toISOString?.() || "" }; }
  async function productAccess(request) { const { uid } = requireAuth(request), productId = clean(request.data?.productId, 80); if (!validId(productId)) throw new HttpsError("invalid-argument", "Produto inválido."); const [enrollment, entitlement] = await Promise.all([db.doc(`users/${uid}/enrollments/${productId}`).get(), db.doc(`users/${uid}/expertEntitlements/${productId}`).get()]); return { productId, enrolled: enrollment.exists && enrollment.data()?.active === true, expertEntitled: entitlement.exists && entitlement.data()?.active === true }; }
  async function createRefund(request) {
    const { uid } = requireAuth(request), data = request.data || {}, orderId = clean(data.orderId, 80), reason = clean(data.reason, 120), description = clean(data.description, 2000); if (!reason || !description) throw new HttpsError("invalid-argument", "Informe motivo e descrição."); await enforceOperationRate(uid, "refund-request", 5, 24 * 60 * 60 * 1000); const order = await relatedOrder(uid, orderId); if (!order.providerPaymentId || !["approved", "authorized", "paid"].includes(String(order.status))) throw new HttpsError("failed-precondition", "Esta compra não possui pagamento elegível para análise."); const existing = await db.collection("refundRequests").where("uid", "==", uid).where("orderId", "==", orderId).limit(10).get(); if (existing.docs.some((item) => !["denied", "failed"].includes(item.data()?.status))) throw new HttpsError("already-exists", "Já existe uma solicitação para este pedido."); const ticket = await createTicket({ auth: request.auth, data: { category: "reembolsos", subject: `Solicitação de reembolso ${orderId}`, description, orderId, priority: "high" } }), id = crypto.randomUUID(), record = { uid, orderId, ticketId: ticket.id, providerPaymentId: String(order.providerPaymentId), reason, description, status: "requested", createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() }; await db.doc(`refundRequests/${id}`).create(record); await db.doc(`supportTickets/${ticket.id}`).set({ status: "financial_review", refundRequestId: id, updatedAt: FieldValue.serverTimestamp() }, { merge: true }); await audit.record({ actorUid: uid, actorRole: "customer", action: "refund.requested", resource: id, result: "success", metadata: { orderId } }); return { id, ticketId: ticket.id, orderId, status: "requested" };
  }
  async function listRefunds(request) {
    const identityValue = await identity(request, true), snapshot = identityValue.role === "admin" ? await db.collection("refundRequests").limit(100).get() : await db.collection("refundRequests").where("uid", "==", identityValue.uid).limit(50).get();
    const rows = snapshot.docs.map(refundView);
    if (identityValue.role === "admin" && rows.length) {
      const uids = [...new Set(rows.map((r) => r.uid).filter(Boolean))];
      if (uids.length && typeof db.getAll === "function") {
        const snaps = await db.getAll(...uids.map((u) => db.doc(`users/${u}`)));
        const info = Object.fromEntries(snaps.map((s) => [s.id, { name: clean(s.data()?.name || s.data()?.displayName, 120), email: clean(s.data()?.email, 160) }]));
        rows.forEach((r) => { if (r.uid && info[r.uid]) { r.customerName = r.customerName || info[r.uid].name; r.customerEmail = r.customerEmail || info[r.uid].email; } });
      }
    }
    return rows.sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
  }
  async function decideRefund(request) { const { uid } = await requireAdmin(request), id = clean(request.data?.refundId, 80), status = clean(request.data?.status, 30), note = clean(request.data?.note, 2000); if (!validId(id) || !["approved", "denied", "more_info"].includes(status)) throw new HttpsError("invalid-argument", "Decisão de reembolso inválida."); const ref = db.doc(`refundRequests/${id}`), snapshot = await ref.get(); if (!snapshot.exists) throw new HttpsError("not-found", "Solicitação não encontrada."); const entry = { status, note, by: uid, at: new Date().toISOString() }; await ref.set({ status, reviewNote: note, reviewedBy: uid, reviewedAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(), ...(typeof FieldValue.arrayUnion === "function" ? { history: FieldValue.arrayUnion(entry) } : {}) }, { merge: true }); await audit.record({ actorUid: uid, actorRole: "admin", action: "refund.reviewed", resource: id, result: status, metadata: { hasNote: Boolean(note) } }); return { id, status, reviewNote: note }; }
  async function executeRefund(request) { const { uid } = await requireAdmin(request), id = clean(request.data?.refundId, 80), ref = db.doc(`refundRequests/${id}`); const locked = await db.runTransaction(async (transaction) => { const snapshot = await transaction.get(ref), data = snapshot.data(); if (!snapshot.exists) throw new HttpsError("not-found", "Solicitação não encontrada."); if (data.status === "confirmed") return { done: true, data }; if (data.status !== "approved") throw new HttpsError("failed-precondition", "A solicitação precisa ser aprovada antes da execução."); transaction.set(ref, { status: "processing", idempotencyKey: `refund_${id}`, processedBy: uid, updatedAt: FieldValue.serverTimestamp() }, { merge: true }); return { done: false, data }; }); if (locked.done) return { id, status: "confirmed" }; try { const response = await fetch(`https://api.mercadopago.com/v1/payments/${encodeURIComponent(locked.data.providerPaymentId)}/refunds`, { method: "POST", headers: { Authorization: `Bearer ${mercadoPagoAccessToken.value()}`, "Content-Type": "application/json", "X-Idempotency-Key": `refund_${id}` }, body: "{}", signal: AbortSignal.timeout(30000) }); const provider = await response.json(); if (!response.ok) throw new Error("Mercado Pago não confirmou o reembolso"); await ref.set({ status: "confirmed", providerRefundId: clean(provider.id, 80), providerStatus: clean(provider.status, 40), confirmedAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() }, { merge: true }); await audit.record({ actorUid: uid, actorRole: "admin", action: "refund.executed", resource: id, result: "confirmed", metadata: { providerStatus: clean(provider.status, 40) } }); return { id, status: "confirmed" }; } catch (error) { await ref.set({ status: "failed", failureReason: clean(error?.message, 180), updatedAt: FieldValue.serverTimestamp() }, { merge: true }); await audit.record({ actorUid: uid, actorRole: "admin", action: "refund.executed", resource: id, result: "failed", metadata: { error: error?.message } }); throw new HttpsError("unavailable", "O provedor não confirmou o reembolso. A solicitação permanece registrada para nova tentativa."); } }
  async function searchKnowledge(request) { requireAuth(request); const query = clean(request.data?.query, 180).toLowerCase(), snapshot = await db.collection("supportKnowledge").where("active", "==", true).limit(50).get(); return snapshot.docs.map((item) => ({ id: item.id, title: clean(item.data()?.title, 180), content: clean(item.data()?.content, 1600), category: clean(item.data()?.category, 40) })).filter((item) => !query || `${item.title} ${item.content}`.toLowerCase().includes(query)); }
  async function careAgent(request) { const identityValue = await identity(request), ticketId = clean(request.data?.ticketId, 80), message = clean(request.data?.message, 2000); if (!message) throw new HttpsError("invalid-argument", "Mensagem vazia."); await getTicket(ticketId, identityValue.uid); await addMessage({ auth: request.auth, data: { ticketId, body: message, internal: false } }); const orders = await customerOrders(request), subscriptions = await customerSubscriptions(request), knowledge = await searchKnowledge({ auth: request.auth, data: { query: message } }), endpoint = String(careAiUrl.value() || ""); if (!/^https:\/\//i.test(endpoint)) return { status: "unavailable", text: "Não consegui acionar o assistente inteligente agora. Posso transferir este chamado para uma pessoa da equipe sem que você repita o contexto.", needsHuman: true }; const response = await fetch(endpoint, { method: "POST", headers: { Authorization: `Bearer ${careAiToken.value()}`, "Content-Type": "application/json" }, body: JSON.stringify({ message, customer: { uid: identityValue.uid }, context: { orders, subscriptions, knowledge }, tools: ["get_customer_orders", "get_customer_subscriptions", "get_payment_status", "get_product_access", "create_support_ticket", "get_support_ticket", "add_support_message", "create_refund_request", "request_human_handoff", "search_support_knowledge"] }), signal: AbortSignal.timeout(30000) }); if (!response.ok) throw new HttpsError("unavailable", "O assistente inteligente está temporariamente indisponível."); const result = await response.json(), text = clean(result?.text, 4000); if (!text) throw new HttpsError("unavailable", "O assistente não retornou uma resposta válida."); await db.doc(`supportTickets/${ticketId}/messages/${crypto.randomUUID()}`).create({ authorUid: "system", authorRole: "ai", body: text, internal: false, createdAt: FieldValue.serverTimestamp() }); await db.doc(`supportTickets/${ticketId}`).set({ status: result?.needsHuman === true ? "human" : "ai", aiSummary: clean(result?.summary, 2000), updatedAt: FieldValue.serverTimestamp() }, { merge: true }); return { status: result?.needsHuman === true ? "human" : "ai", text, needsHuman: result?.needsHuman === true, category: clean(result?.category, 40) }; }
  return { createTicket, listTickets, getTicketData, addMessage, humanHandoff, customerOrders, customerSubscriptions, paymentStatus, productAccess, createRefund, listRefunds, decideRefund, executeRefund, searchKnowledge, careAgent };
}
