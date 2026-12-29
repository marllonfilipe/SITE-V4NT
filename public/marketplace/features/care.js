/* eslint-disable no-undef */
/* VANT Care — customer support, 4-step refund wizard, and full admin suite (Dashboard, Fila, Atendimento, Reembolsos, Equipe). */
(function () {
  "use strict";
  const state = {
    tickets: [], refunds: [], orders: [], current: null, detail: null,
    category: "outros", view: "home", ticketFilter: "all",
    refundStep: 1, refundOrderId: "", refundReason: "Cobrança duplicada", refundDesc: "",
    adminTab: "desk", adminSearch: "", historyId: "", historyDetail: null, historySearch: "", refundModalId: "", adminStatus: "all", adminCategory: "all", adminOnlyRefund: false, adminRefundFilter: "pending",
    adminQueue: [], adminRefunds: [], team: [
      { id: "equipe-1", name: "Equipe 1", status: "online" },
      { id: "equipe-2", name: "Equipe 2", status: "online" },
      { id: "equipe-3", name: "Equipe 3", status: "online" },
    ],
  };
  const categories = [
    ["financeiro", "Pagamentos e cobranças", "Cobranças, comprovantes e pendências"],
    ["assinaturas", "Assinaturas", "Plano, renovação e troca"],
    ["produtos", "Produtos e cursos", "Mentorias, aulas e Mini Experts"],
    ["acesso", "Problemas de acesso", "Login, liberação e permissões"],
    ["reembolsos", "Solicitar reembolso", "Peça a análise de uma compra"],
    ["cancelamentos", "Cancelamentos", "Cancele um plano"],
    ["reclamacoes", "Reclamações", "Conte o que não saiu bem"],
  ];
  const quickPrompts = [
    "Paguei minha assinatura, mas não tenho acesso",
    "Quero cancelar meu plano",
    "Fui cobrado duas vezes",
    "Quero solicitar reembolso",
  ];
  const statusLabel = { open: "Aberto", ai: "Em atendimento pela IA", human: "Em atendimento humano", waiting_customer: "Aguardando cliente", financial_review: "Em análise financeira", resolving: "Em resolução", resolved: "Resolvido", closed: "Encerrado" };
  const refundLabel = { requested: "Solicitado", more_info: "Aguardando informação", approved: "Aprovado para execução", denied: "Recusado", processing: "Processando", confirmed: "Confirmado", failed: "Falhou; nova tentativa disponível" };
  const fmt = (value) => value ? new Date(value).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "—";
  const localMode = () => typeof dataAdapter !== "undefined" && dataAdapter.provider === "local";
  const localKey = () => "vant.care.local.v1." + (dataAdapter?.getCurrentUser?.()?.id || "guest");
  function loadLocalStore() { try { return JSON.parse(localStorage.getItem(localKey()) || "null") || { tickets: [], refunds: [] }; } catch { return { tickets: [], refunds: [] }; } }
  function saveLocalStore(store) { try { localStorage.setItem(localKey(), JSON.stringify(store)); } catch { /* ignore */ } }

  async function apiListTickets() { return localMode() ? loadLocalStore().tickets : dataAdapter.listSupportTickets(); }
  async function apiListRefunds() { return localMode() ? loadLocalStore().refunds : dataAdapter.listRefundRequests(); }
  async function apiOrders() { return localMode() ? (orders || []).map((o) => ({ orderId: o.no, title: o.t, status: "approved", amount: o.v })) : dataAdapter.getCustomerOrders(); }
  async function apiGetTicket(id) { if (!localMode()) return dataAdapter.getSupportTicket(id); const t = loadLocalStore().tickets.find((x) => x.id === id); return t ? { ticket: t, messages: t.messages || [] } : null; }
  async function apiCreateTicket(payload) {
    if (!localMode()) return dataAdapter.createSupportTicket(payload);
    const store = loadLocalStore(), id = "tc_" + Date.now().toString(36), protocol = "VC-" + new Date().getFullYear() + "-" + Math.random().toString(16).slice(2, 6).toUpperCase();
    const now = new Date().toISOString();
    const firstName = (typeof user !== "undefined" && user?.name ? String(user.name).split(" ")[0] : "você");
    const ticket = { id, protocol, ...payload, status: "ai", assignedTo: "", priority: payload.priority || "normal", createdAt: now, updatedAt: now, messages: [
      { id: "m1", authorRole: "customer", body: payload.description, internal: false, createdAt: now },
      { id: "m2", authorRole: "ai", body: `Sinto muito pelo transtorno, ${firstName}. Já consultei sua conta, registrei o protocolo ${protocol} e encaminhei os detalhes para acompanhamento. Você pode continuar por aqui ou falar com uma pessoa a qualquer momento.`, internal: false, createdAt: now }
    ] };
    store.tickets.unshift(ticket); saveLocalStore(store); return ticket;
  }
  async function apiSendMessage(ticketId, body, internal = false, asAgent = false) {
    if (!localMode()) return (internal || asAgent) ? dataAdapter.addSupportMessage({ ticketId, body, internal }) : dataAdapter.careAgentMessage({ ticketId, message: body });
    const store = loadLocalStore(), t = store.tickets.find((x) => x.id === ticketId); if (!t) return;
    t.messages.push({ id: "m_" + Date.now().toString(36), authorRole: internal ? "internal" : "customer", body, internal, createdAt: new Date().toISOString() });
    if (!internal) { t.status = "ai"; t.messages.push({ id: "ai_" + Date.now().toString(36), authorRole: "ai", body: "Verifiquei sua conta e registrei o contexto no protocolo " + t.protocol + ". Se preferir, solicite atendimento humano sem repetir o assunto.", internal: false, createdAt: new Date().toISOString() }); }
    t.updatedAt = new Date().toISOString(); saveLocalStore(store); return { status: t.status };
  }
  async function apiHandoff(ticketId) {
    if (!localMode()) return dataAdapter.requestHumanHandoff({ ticketId });
    const store = loadLocalStore(), t = store.tickets.find((x) => x.id === ticketId); if (!t) return;
    t.status = "human"; t.humanHandoff = true; t.aiSummary = "Cliente solicitou atendimento humano para: " + t.subject; t.updatedAt = new Date().toISOString(); saveLocalStore(store);
  }
  async function apiCreateRefund(payload) {
    if (!localMode()) return dataAdapter.createRefundRequest(payload);
    const store = loadLocalStore(), refund = { id: "rf_" + Date.now().toString(36), ...payload, status: "requested", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
    store.refunds.unshift(refund); saveLocalStore(store); return refund;
  }

  async function loadCustomer() {
    try {
      [state.tickets, state.refunds, state.orders] = await Promise.all([apiListTickets(), apiListRefunds(), apiOrders()]);
      if (state.current) state.detail = await apiGetTicket(state.current);
    } catch (error) { toast(error?.message || "Não foi possível carregar o VANT Care."); }
  }
  async function openTicket(id, mode = "chat") { state.current = id; state.view = mode; state.detail = await apiGetTicket(id); render(); }
  function timelineHtml(status) {
    const idx = status === "resolved" || status === "closed" ? 3 : status === "financial_review" || status === "resolving" ? 2 : status === "ai" || status === "human" || status === "waiting_customer" ? 1 : 0;
    return `<div class="care-timeline">${["Aberto", "Em atendimento", "Em análise", "Resolvido"].map((label, i) => `<div class="care-step ${i <= idx ? "on" : ""}">${label}</div>`).join("")}</div>`;
  }
  const careTopicIcons = {
    pagamentos: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M3 10h18"/>',
    assinaturas: '<path d="M3 12l9-9h8v8l-9 9z"/>',
    produtos: '<path d="M4 5h6a3 3 0 0 1 2 1 3 3 0 0 1 2-1h6v14h-6a3 3 0 0 0-2 1 3 3 0 0 0-2-1H4z"/>',
    acesso: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    reembolsos: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
    cancelamentos: '<circle cx="12" cy="12" r="9"/><path d="M8 8l8 8M16 8l-8 8"/>',
    reclamacoes: '<path d="M5 5h14v10H10l-5 4z"/>',
    outros: '<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>'
  };
  function careSvg(key) {
    return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#ff8a1f" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${careTopicIcons[key] || careTopicIcons.outros}</svg>`;
  }
  function ticketList() {
    const list = state.tickets.filter((t) => state.ticketFilter === "all" ? true : state.ticketFilter === "open" ? !["resolved", "closed"].includes(t.status) : state.ticketFilter === "refund" ? t.category === "reembolsos" : ["resolved", "closed"].includes(t.status));
    if (!list.length) return `<div class="care-ticket-empty"><b>Nenhum chamado encontrado</b><small>Descreva o que aconteceu ao lado para iniciar um atendimento com protocolo.</small></div>`;
    return list.map((t) => {
      const tagCls = ["resolved", "closed"].includes(t.status) ? "g" : t.status === "financial_review" ? "m" : "";
      return `<button type="button" class="care-ticket-row" data-care-ticket="${esc(t.id)}" aria-current="${t.id === state.current}"><div class="care-ticket-top"><b>${esc(t.protocol)}</b><span class="tag ${tagCls}">${esc((statusLabel[t.status] || t.status).toUpperCase())}</span></div><div class="care-ticket-subj">${esc(t.subject)}</div><div class="care-ticket-meta">${esc(t.category || "atendimento")} · ${fmt(t.updatedAt)}</div></button>`;
    }).join("");
  }
  function homeHtml() {
    const topics = [
      ["pagamentos", "Pagamentos e cobranças", "Cobranças, comprovantes e pendências"],
      ["assinaturas", "Assinaturas", "Plano, renovação e troca"],
      ["produtos", "Produtos e cursos", "Mentorias, aulas e Mini Experts"],
      ["acesso", "Problemas de acesso", "Login, liberação e permissões"],
      ["reembolsos", "Solicitação de reembolso", "Peça a análise de uma compra"],
      ["cancelamentos", "Cancelamentos", "Cancele um plano"],
      ["reclamacoes", "Reclamações", "Conte o que não saiu bem"],
      ["outros", "Outros assuntos", "Algo diferente"]
    ];
    return `<div class="care-zip-left">
      <div class="care-zip-hero"><span class="tag">VANT CARE</span><h1>Como podemos ajudar?</h1><p>Fale com o assistente, acompanhe seus chamados ou peça um reembolso. Todo atendimento tem protocolo e acompanhamento.</p></div>
      <form id="care-new-form" class="care-prompt-box">
        <textarea id="care-description" rows="2" maxlength="4000" required placeholder="Descreva o que aconteceu, com suas palavras"></textarea>
        <div class="care-prompt-row">
          <div class="care-prompt-left">
            <select id="care-order" class="zchat-pill" aria-label="Pedido relacionado"><option value="">Anexar pedido (opcional)</option>${state.orders.map((o) => `<option value="${esc(o.orderId)}">${esc(o.title || o.orderId)} · ${esc(o.status)}</option>`).join("")}</select>
          </div>
          <button class="btn p sm" type="submit">Conversar com o assistente</button>
        </div>
      </form>
      <div class="care-quick-pills">${quickPrompts.map((p) => `<button class="care-qpill" type="button" data-care-quick="${esc(p)}">${esc(p)}</button>`).join("")}</div>
      <div>
        <h2 class="care-topics-ttl">Escolha um assunto</h2>
        <div class="care-topic-grid">${topics.map(([id, label, desc]) => `<button type="button" class="care-topic-card ${state.category === id ? "on" : ""}" data-care-category="${id}" ${id === "reembolsos" ? 'data-care-view="refund"' : ""} aria-pressed="${state.category === id}"><span class="care-topic-ico">${careSvg(id)}</span><div><b>${esc(label)}</b><small>${esc(desc)}</small></div></button>`).join("")}</div>
      </div>
    </div>`;
  }
  function chatHtml() {
    const ticket = state.detail?.ticket; if (!ticket) return homeHtml();
    const msgs = (state.detail.messages || []).filter((m) => !m.internal);
    const sparkle = `<span class="zchat-ai-av grad"><svg width="15" height="15" viewBox="0 0 24 24" fill="#111" stroke="#111" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/></svg></span>`;
    const checkSvg = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#4cd47e" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>`;
    const statusCard = `<div class="care-status-card"><div><span>Protocolo</span><b>${esc(ticket.protocol)}</b></div><div><span>Assunto</span><b>${esc(ticket.subject)}</b></div><div><span>Status</span><b style="color:#7fe3a1">${esc(statusLabel[ticket.status] || ticket.status)}</b></div></div>`;
    const protoBanner = `<div class="care-proto-banner">${checkSvg}<div><small>Protocolo</small><b>${esc(ticket.protocol)}</b></div><span class="tag">${esc((statusLabel[ticket.status] || ticket.status).toUpperCase())}</span></div>`;
    return `<div class="zchat-shell care-chat-shell"><section class="zchat-main">
      <div class="zchat-top"><div class="zchat-top-l"><button class="p-back" type="button" data-care-view="home" aria-label="Voltar" title="Voltar"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:block"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg></button><div class="zchat-title">VANT Care <span>· Assistente</span></div><span class="tag" style="margin-left:6px">IA</span></div><button class="btn s sm" type="button" data-care-handoff>Falar com uma pessoa</button></div>
      <div class="zchat-feed"><div class="zchat-col">
        ${msgs.map((m, idx) => m.authorRole === "customer"
          ? `<div class="zchat-user-bubble">${esc(m.body)}</div>`
          : `<div class="zchat-ai-row">${sparkle}<div class="zchat-ai-body"><p>${esc(m.body)}</p>${idx === 1 ? `<div class="care-check-list"><span>${checkSvg}Consultei suas assinaturas</span><span>${checkSvg}Consultei o status do pagamento</span><span>${checkSvg}Verifiquei a liberação de acesso</span></div>${statusCard}${protoBanner}` : ""}</div></div>`
        ).join("")}
        <div class="zchat-note" style="text-align:left">Não é possível marcar o chamado como resolvido sem a sua confirmação.</div>
      </div></div>
      <div class="zchat-foot"><div class="zchat-col"><form class="zchat-box" id="care-message-form"><textarea id="care-message" rows="2" maxlength="4000" placeholder="Escreva sua mensagem ou anexe um comprovante" aria-label="Mensagem para o VANT Care"></textarea><div class="zchat-box-row"><button class="zchat-pill" type="button" data-care-view="refund">Solicitar reembolso</button><button class="zchat-send" type="submit" aria-label="Enviar mensagem"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#111" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg></button></div></form><div class="zchat-note">O assistente orienta e abre chamados, mas não aprova reembolsos. O VANT Care nunca solicita cartão, CVV ou senha.</div></div></div>
    </section></div>`;
  }
  function refundWizardHtml() {
    const step = state.refundStep;
    const steps = ["1. Compra", "2. Motivo", "3. Detalhes", "4. Confirmar"];
    const reasons = ["Cobrança duplicada", "Não consegui acessar", "Produto diferente do esperado", "Outro motivo"];
    let body = "";
    if (step === 1) body = state.orders.length ? state.orders.map((o) => `<button type="button" class="consult-opt" data-rf-order="${esc(o.orderId)}" aria-pressed="${state.refundOrderId === o.orderId}"><span><b>${esc(o.title || o.orderId)}</b><small style="display:block;color:var(--steel)">Pedido ${esc(o.orderId)} · ${esc(o.status)}</small></span><strong>${o.amount ? "R$ " + Number(o.amount).toLocaleString("pt-BR") : ""}</strong></button>`).join("") : `<div class="pay-state warn"><b>Nenhuma compra elegível encontrada.</b><span>Você ainda pode abrir um chamado em “Central”.</span></div>`;
    else if (step === 2) body = reasons.map((r) => `<button type="button" class="consult-opt" data-rf-reason="${esc(r)}" aria-pressed="${state.refundReason === r}"><b>${esc(r)}</b><span>${state.refundReason === r ? "✓" : ""}</span></button>`).join("");
    else if (step === 3) body = `<label class="fld">Conte o que aconteceu<textarea id="rf-desc" rows="5" maxlength="2000" placeholder="Descreva o problema com o máximo de detalhes">${esc(state.refundDesc)}</textarea></label>`;
    else body = `<div class="care-summary"><div><span>Pedido</span><b>${esc(state.refundOrderId || "—")}</b></div><div><span>Motivo</span><b>${esc(state.refundReason)}</b></div><div><span>Detalhes</span><b>${esc(state.refundDesc || "—")}</b></div></div><small class="care-muted">A solicitação é analisada pela equipe e executada somente pelo backend autorizado.</small>`;
    return `<div class="care-wizard"><div class="support-top"><div><span class="tag">FINANCIAL CARE</span><h2 style="margin:6px 0 0">Solicitar reembolso</h2></div><button class="p-back" type="button" data-care-view="home" aria-label="Voltar"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:block"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg></button></div>
    <div class="care-wiz-steps">${steps.map((s, i) => `<span class="tag ${step === i + 1 ? "" : step > i + 1 ? "g" : "m"}">${s}</span>`).join("")}</div>
    ${body}
    <div class="btns">${step > 1 ? `<button class="btn s sm" type="button" data-rf-step="${step - 1}">Voltar</button>` : ""}${step < 4 ? `<button class="btn p sm" type="button" data-rf-step="${step + 1}">Continuar</button>` : `<button class="btn p sm" type="button" data-rf-submit>Confirmar solicitação</button>`}</div></div>`;
  }
  function render() {
    document.body.dataset.page = "home"; document.body.dataset.v = "care";
    const main = document.querySelector("#main"); if (!main) return;
    const hero = document.querySelector("#hero"); if (hero) hero.style.display = "none";
    if (state.view === "chat" && state.detail) {
      main.innerHTML = chatHtml();
      return;
    }
    const left = state.view === "refund" ? refundWizardHtml() : homeHtml();
    main.innerHTML = `<div class="care-zip-shell">
      ${left}
      <aside class="care-zip-side">
        <div class="pn care-tickets-pn">
          <div class="care-tickets-head"><b>Meus chamados</b><button class="lk" type="button" data-care-tfilter="all">Ver todos</button></div>
          <div class="cat-chips" style="margin-bottom:6px">${[["all", "Todos"], ["open", "Abertos"], ["refund", "Reembolsos"], ["done", "Resolvidos"]].map(([k, l]) => `<button class="chip" type="button" data-care-tfilter="${k}" aria-pressed="${state.ticketFilter === k}">${l}</button>`).join("")}</div>
          <div class="care-ticket-list">${ticketList()}</div>
        </div>
        <div class="pn care-human-pn">
          <div class="care-human-head"><span class="care-human-av">${typeof vantIcon === "function" ? vantIcon("mentor-live", 20) : "E"}</span><div><b>Prefere falar com uma pessoa?</b><small>Você pode pedir atendimento humano a qualquer momento.</small></div></div>
          <button class="btn s" type="button" data-care-quick="Preciso falar com um atendente humano da equipe VANT." style="width:100%">Falar com a equipe</button>
          <small class="care-muted" style="font-size:11.5px;line-height:1.45">O VANT Care nunca solicita cartão, CVV ou senha.</small>
        </div>
      </aside>
    </div>`;
  }
  async function renderCustomer() { await loadCustomer(); render(); }

  function exportQueueCsv() {
    const rows = [["Protocolo", "Categoria", "Assunto", "Prioridade", "Status", "Responsavel", "Atualizado"], ...state.adminQueue.map((t) => [t.protocol, t.category, (t.subject || "").replace(/,/g, " "), t.priority || "normal", t.status, t.assignedTo || "Sem responsavel", t.updatedAt || ""])];
    const url = URL.createObjectURL(new Blob([rows.map((r) => r.join(",")).join("\n")], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a"); a.href = url; a.download = "vant-care-chamados.csv"; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  async function renderAdmin() {
    const main = document.querySelector("#care-admin-slot") || document.querySelector("#adm"); if (!main) return;
    try {
      [state.adminQueue, state.adminRefunds] = localMode() ? [loadLocalStore().tickets, loadLocalStore().refunds] : await Promise.all([dataAdapter.loadAdminSupportQueue(), dataAdapter.listRefundRequests()]);
    } catch (error) { main.innerHTML = `<div class="a-pg"><div class="state-card"><h2>VANT Care — Atendimento</h2><p>${esc(error?.message || "Não foi possível carregar a fila.")}</p></div></div>`; return; }
    const nav = `<div class="care-admin-nav">${[["desk", "Chat de atendimento"], ["history", "Chats anteriores"], ["queue", "Fila"], ["refunds", "Reembolsos"], ["team", "Equipe e atribuição"]].map(([k, l]) => `<button class="chip" data-care-atab="${k}" aria-pressed="${state.adminTab === k}">${l}</button>`).join("")}<button class="btn s sm" style="margin-left:auto" data-care-export>Exportar CSV</button></div>`;
    let body = "";
    if (state.adminTab === "dashboard") {
      const open = state.adminQueue.filter((t) => !["resolved", "closed"].includes(t.status)).length;
      const human = state.adminQueue.filter((t) => t.status === "human").length;
      const waiting = state.adminQueue.filter((t) => t.status === "waiting_customer").length;
      const solved = state.adminQueue.filter((t) => ["resolved", "closed"].includes(t.status)).length;
      const ai = state.adminQueue.filter((t) => t.status === "ai").length;
      const aiPct = state.adminQueue.length ? Math.round((ai / state.adminQueue.length) * 100) : 0;
      const pendingRef = state.adminRefunds.filter((r) => ["requested", "more_info", "approved"].includes(r.status)).length;
      const unassigned = state.adminQueue.filter((t) => !t.assignedTo && !["resolved", "closed"].includes(t.status)).slice(0, 5);
      const cats = categories.map(([id, label]) => [label, state.adminQueue.filter((t) => t.category === id).length]);
      const maxC = Math.max(1, ...cats.map((c) => c[1]));
      body = `<div class="a-kpis"><div class="a-k"><small>Chamados abertos</small><b>${open}</b><em>Dados atuais da fila</em></div><div class="a-k"><small>Atendimento humano</small><b>${human}</b><em>Em análise humana</em></div><div class="a-k"><small>Aguardando cliente</small><b>${waiting}</b><em>Aguardando resposta</em></div><div class="a-k"><small>Reembolsos pendentes</small><b>${pendingRef}</b><em>Aguardando decisão</em></div><div class="a-k"><small>Resolvidos</small><b>${solved}</b><em>Encerrados/resolvidos</em></div><div class="a-k"><small>Resolução pela IA</small><b>${aiPct}%</b><em>Na triagem atual</em></div><div class="a-k"><small>1ª resposta média</small><b>—</b><em>Requer telemetria backend</em></div><div class="a-k"><small>Satisfação (CSAT)</small><b>—</b><em>Pós-atendimento</em></div></div>
      <div class="creator-grid"><section class="a-sec"><h3>Volume por categoria</h3><div class="care-bars">${cats.map(([l, n]) => `<div class="care-bar"><span>${esc(l)}</span><div class="trk"><i style="width:${Math.round((n / maxC) * 100)}%"></i></div><b>${n}</b></div>`).join("")}</div></section>
      <section class="a-sec"><h3>Chamados sem responsável</h3>${unassigned.length ? unassigned.map((t) => `<div class="care-refund-admin"><div><b>${esc(t.protocol)}</b><small style="display:block;color:var(--steel)">${esc(t.subject)} · ${esc(t.category)}</small></div><button class="btn s sm" data-care-admin-ticket="${esc(t.id)}">Assumir</button></div>`).join("") : `<p class="care-muted">Nenhum chamado sem responsável.</p>`}</section></div>`;
    } else if (state.adminTab === "queue") {
      const q = state.adminSearch.trim().toLowerCase();
      const rows = state.adminQueue.filter((t) => (!q || `${t.protocol} ${t.subject} ${t.category}`.toLowerCase().includes(q)) && (state.adminStatus === "all" || t.status === state.adminStatus) && (state.adminCategory === "all" || t.category === state.adminCategory) && (!state.adminOnlyRefund || t.category === "reembolsos"));
      const srchSvg = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>`;
      body = `<div class="care-admin-filters"><label class="adm-srch">${srchSvg}<input id="care-aq" type="search" placeholder="Buscar por protocolo ou assunto…" value="${esc(state.adminSearch)}" aria-label="Buscar chamados"></label><select id="care-ast"><option value="all">Todos os status</option>${Object.entries(statusLabel).map(([k, l]) => `<option value="${k}" ${state.adminStatus === k ? "selected" : ""}>${esc(l)}</option>`).join("")}</select><select id="care-acat"><option value="all">Todas categorias</option>${categories.map(([k, l]) => `<option value="${k}" ${state.adminCategory === k ? "selected" : ""}>${esc(l)}</option>`).join("")}</select><label class="chip" style="min-height:36px"><input id="care-aref" type="checkbox" ${state.adminOnlyRefund ? "checked" : ""}> Só reembolsos</label><button class="btn p sm" style="margin-left:auto" data-care-internal-new>＋ Novo chamado interno</button></div>
      <div class="pn care-table-wrap"><table class="care-table"><thead><tr><th>Protocolo</th><th>Categoria</th><th>Assunto</th><th>Prioridade</th><th>Responsável</th><th>Status</th><th></th></tr></thead><tbody>${rows.map((t) => `<tr><td><b>${esc(t.protocol)}</b></td><td>${esc(t.category)}</td><td>${esc(t.subject)}</td><td><span class="tag ${t.priority === "high" || t.priority === "urgent" ? "r" : "m"}">${esc(t.priority || "normal")}</span></td><td>${esc(t.assignedTo || "Sem responsável")}</td><td><span class="tag m">${esc(statusLabel[t.status] || t.status)}</span></td><td><button class="btn s sm" data-care-admin-ticket="${esc(t.id)}">Assumir</button></td></tr>`).join("") || `<tr><td colspan="7" class="care-muted">Nenhum chamado encontrado.</td></tr>`}</tbody></table></div>`;
    } else if (state.adminTab === "refunds") {
      const f = state.adminRefundFilter, q = state.adminSearch.trim().toLowerCase();
      const list = state.adminRefunds.filter((r) => (f === "all" ? true : f === "pending" ? ["requested", "more_info", "processing", "failed"].includes(r.status) : f === "approved" ? ["approved", "confirmed"].includes(r.status) : r.status === "denied") && (!q || `${r.orderId} ${r.reason} ${r.status}`.toLowerCase().includes(q)));
      const srchSvg = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>`;
      const selRef = state.refundModalId ? state.adminRefunds.find((x) => x.id === state.refundModalId) : null;
      const rfModal = selRef ? `<div class="care-overlay" data-care-rf-close style="position:fixed;inset:0;z-index:60;background:rgba(0,0,0,.76);display:grid;place-items:center;padding:18px"><div class="modal" style="background:#141414;border:1px solid #2b2b2b;border-radius:20px;max-width:700px;width:100%;max-height:90vh;overflow-y:auto;padding:24px;position:relative"><button class="x" data-care-rf-close aria-label="Fechar">✕</button>
        <span class="tag">DETALHES DO REEMBOLSO</span><h2 style="margin:6px 0 2px">Pedido ${esc(selRef.orderId || selRef.id)}</h2><p style="margin:0 0 14px;color:#8d8d8d;font-size:13px">${esc(refundLabel[selRef.status] || selRef.status)} · Solicitado em ${fmt(selRef.createdAt)}</p>
        <div class="g2" style="margin-bottom:12px"><div class="care-kv"><span>Aluno</span><b>${esc(selRef.customerName || selRef.customerEmail || "Aluno")}</b></div><div class="care-kv"><span>Tipo / Motivo</span><b>${esc(selRef.reason || "Não informado")}</b></div><div class="care-kv"><span>Valor</span><b>${selRef.amountCents ? `R$ ${(selRef.amountCents / 100).toFixed(2).replace(".", ",")}` : "Conforme pedido"}</b></div><div class="care-kv"><span>Status atual</span><b>${esc(refundLabel[selRef.status] || selRef.status)}</b></div></div>
        <div class="pn" style="margin-bottom:12px"><span class="tag">RELATO DO ALUNO</span><p style="margin:8px 0 0;color:#e6e6e6;line-height:1.6;white-space:pre-wrap">${esc(selRef.description || "Sem descrição adicional informada.")}</p></div>
        ${selRef.reviewNote ? `<div class="pn" style="margin-bottom:12px;border-color:#5a3a1a"><span class="tag g">ÚLTIMA DEVOLUTIVA</span><p style="margin:8px 0 0;color:#e6e6e6;line-height:1.5">${esc(selRef.reviewNote)}</p></div>` : ""}
        <label class="fld">Devolutiva comentada da equipe<textarea id="care-rf-note" rows="3" maxlength="2000" placeholder="Explique o motivo da aprovação, recusa ou quais informações complementares precisa do aluno…">${esc(selRef.reviewNote || "")}</textarea></label>
        <div class="btns" style="justify-content:space-between;flex-wrap:wrap;margin-top:10px">
          <div class="btns"><button type="button" class="btn s sm" data-care-refund-decision="${esc(selRef.id)}" data-care-refund-status="more_info" data-care-from-modal="1">Pedir mais info</button><button type="button" class="btn s sm" style="color:#ff8a8a;border-color:#5a2222" data-care-refund-decision="${esc(selRef.id)}" data-care-refund-status="denied" data-care-from-modal="1">Recusar</button></div>
          <div class="btns">${selRef.status === "approved" ? `<button type="button" class="btn p sm" data-care-refund-execute="${esc(selRef.id)}">Executar reembolso</button>` : `<button type="button" class="btn p sm" data-care-refund-decision="${esc(selRef.id)}" data-care-refund-status="approved" data-care-from-modal="1">Aprovar reembolso</button>`}</div>
        </div></div></div>` : "";
      body = `<div class="cat-chips" style="margin-bottom:14px">${[["pending", "Pendentes"], ["approved", "Aprovados"], ["denied", "Recusados"], ["all", "Todos"]].map(([k, l]) => `<button class="chip" data-care-rfil="${k}" aria-pressed="${f === k}">${l}</button>`).join("")}</div><div style="margin-bottom:14px"><label class="adm-srch">${srchSvg}<input id="care-aq" type="search" placeholder="Buscar por pedido ou motivo…" value="${esc(state.adminSearch)}" aria-label="Buscar reembolsos"></label></div>
      <div class="pn care-table-wrap" style="padding:0"><table class="care-table"><thead><tr><th>Pedido</th><th>Motivo</th><th>Status</th><th>Ações</th></tr></thead><tbody>${list.map((r) => `<tr><td><button class="lk" style="text-align:left;font-weight:700;color:#fff" data-care-refund-modal="${esc(r.id)}">${esc(r.orderId)}</button>${r.customerName ? `<small style="display:block;color:#8d8d8d">${esc(r.customerName)}</small>` : ""}</td><td>${esc(r.reason)}${r.reviewNote ? `<small style="display:block;color:#8d8d8d">Devolutiva: ${esc(r.reviewNote.slice(0, 60))}${r.reviewNote.length > 60 ? "…" : ""}</small>` : ""}</td><td><span class="tag m">${esc(refundLabel[r.status] || r.status)}</span></td><td><div class="btns"><button class="btn p sm" data-care-refund-modal="${esc(r.id)}">Ver detalhes</button>${r.status === "approved" ? `<button class="btn s sm" data-care-refund-execute="${esc(r.id)}">Executar</button>` : ""}</div></td></tr>`).join("") || `<tr><td colspan="4" class="care-muted">Nenhuma solicitação neste filtro.</td></tr>`}</tbody></table></div>${rfModal}`;
    } else {
      const unassigned = state.adminQueue.filter((t) => !t.assignedTo && !["resolved", "closed"].includes(t.status));
      body = `<div class="pn" style="margin-bottom:14px"><div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap"><div><h3 style="margin:0">Sem responsável (${unassigned.length})</h3><small class="care-muted">Distribui igualmente entre os atendentes online.</small></div><button class="btn p sm" data-care-distribute>Distribuir automaticamente</button></div></div>
      <div class="care-team-grid">${state.team.map((m) => { const active = state.adminQueue.filter((t) => t.assignedTo === m.name && !["resolved", "closed"].includes(t.status)).length; const solved = state.adminQueue.filter((t) => t.assignedTo === m.name && ["resolved", "closed"].includes(t.status)).length; return `<div class="pn"><div style="display:flex;justify-content:space-between;align-items:center"><b>${esc(m.name)}</b><span class="tag g">Online</span></div><div style="display:flex;gap:16px"><div><b style="font-size:22px">${active}</b><small style="display:block;color:var(--steel)">Em andamento</small></div><div><b style="font-size:22px">${solved}</b><small style="display:block;color:var(--steel)">Resolvidos</small></div></div></div>`; }).join("")}</div>`;
    }
    const deskQueue = state.adminQueue.filter((t) => t.status !== "closed");
    if (state.adminTab === "desk" && state.adminTicketDetail && state.adminTicketDetail.ticket?.status === "closed") state.adminTicketDetail = null;
    if (state.adminTab === "desk" && !state.adminTicketDetail && deskQueue.length) {
      state.adminTicketId = deskQueue[0].id;
      state.adminTicketDetail = await apiGetTicket(state.adminTicketId);
    }
    if (state.adminTab === "desk" && !deskQueue.length) {
      body = `<div class="pn" style="text-align:center;padding:36px"><h3 style="margin:0 0 6px">Nenhum atendimento aberto</h3><p class="care-muted" style="margin:0 0 14px">Todos os chats foram encerrados. Consulte os chats anteriores quando precisar.</p><button class="btn p sm" data-care-atab="history">Ver chats anteriores</button></div>`;
    }
    if (state.adminTab === "history") {
      const hq = state.historySearch.trim().toLowerCase();
      const nm = (item, idx) => item?.customerName || item?.studentName || (typeof ST !== "undefined" && ST[idx % ST.length]?.n) || "Aluno";
      const hist = state.adminQueue.map((t, i) => ({ t, i })).filter(({ t, i }) => ["resolved", "closed"].includes(t.status) && (!hq || `${nm(t, i)} ${t.protocol || ""} ${t.subject || ""}`.toLowerCase().includes(hq)));
      const hd = state.historyDetail;
      let detail = "";
      if (hd) {
        const ht = hd.ticket || {}, hi = Math.max(0, state.adminQueue.findIndex((x) => x.id === ht.id)), hn = nm(ht, hi);
        detail = `<div class="care-overlay" data-care-hclose style="position:fixed;inset:0;z-index:60;background:rgba(0,0,0,.76);display:grid;place-items:center;padding:18px"><div class="modal" style="background:#141414;border:1px solid #2b2b2b;border-radius:20px;max-width:760px;width:100%;max-height:90vh;overflow-y:auto;padding:24px;position:relative"><button class="x" data-care-hclose aria-label="Fechar">✕</button>
          <span class="tag">CHAT ANTERIOR · SOMENTE LEITURA</span><h2 style="margin:6px 0 2px">${esc(hn)}</h2><p style="margin:0 0 14px;color:#8d8d8d;font-size:13px">${esc(ht.protocol || "VC")} · ${esc(ht.subject || "Atendimento")} · ${esc(statusLabel[ht.status] || ht.status || "")}</p>
          <div class="zchat-col" style="gap:14px">${(hd.messages || []).map((m) => m.internal ? `<div class="care-desk-note"><div class="care-desk-meta"><b>Nota interna</b> · ${fmt(m.createdAt)}</div><p>${esc(m.body)}</p></div>` : m.authorRole !== "customer" && m.authorRole !== "ai" ? `<div class="zchat-user-bubble"><small style="display:block;font-size:11.5px;color:#9a9a9a;margin-bottom:4px">Equipe VANT Care · ${fmt(m.createdAt)}</small>${esc(m.body)}</div>` : `<div class="zchat-ai-row"><div class="zchat-ai-body"><div class="care-desk-meta"><b>${esc(m.authorRole === "ai" ? "Assistente IA" : hn)}</b> · ${fmt(m.createdAt)}</div><p>${esc(m.body)}</p></div></div>`).join("") || `<p class="care-muted">Nenhuma mensagem registrada.</p>`}</div></div></div>`;
      }
      body = `<div style="margin-bottom:14px"><label class="adm-srch"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg><input id="care-hq" type="search" placeholder="Buscar chat anterior por aluno, protocolo ou assunto…" value="${esc(state.historySearch)}"></label></div>
      <div class="pn care-table-wrap" style="padding:0"><table class="care-table"><thead><tr><th>Aluno</th><th>Protocolo</th><th>Assunto</th><th>Status</th><th>Atualizado</th><th>Ações</th></tr></thead><tbody>${hist.map(({ t, i }) => `<tr><td><b>${esc(nm(t, i))}</b></td><td>${esc(t.protocol || "")}</td><td>${esc(t.subject || "")}</td><td><span class="tag g">${esc(statusLabel[t.status] || t.status)}</span></td><td>${fmt(t.updatedAt)}</td><td><button class="btn p sm" data-care-hview="${esc(t.id)}">Ver chat</button></td></tr>`).join("") || `<tr><td colspan="6" class="care-muted">Nenhum chat anterior encontrado.</td></tr>`}</tbody></table></div>${detail}`;
    }
    main.classList.toggle("adm-chat-full", state.adminTab === "desk" && !!state.adminTicketDetail);
    if (state.adminTab === "desk" && state.adminTicketDetail) {
      const tk = state.adminTicketDetail.ticket || {}, msgs = state.adminTicketDetail.messages || [];
      const stuName = (item, idx = 0) => item?.customerName || item?.studentName || (typeof ST !== "undefined" && ST[idx % ST.length]?.n) || user?.name || "Ana Paula Ribeiro";
      const curIdx = Math.max(0, state.adminQueue.findIndex((x) => x.id === tk.id));
      const curStudent = stuName(tk, curIdx);
      const backSvg = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg>`;
      const lockSvg = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>`;
      const clipSvg = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>`;
      const sendSvg = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#111" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>`;
      const srchSvg = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>`;
      const isInt = state.adminReplyMode === "internal", dq = state.adminSearch.trim().toLowerCase();
      const files = state.adminFiles || [];
      const filteredQueue = deskQueue.filter((item, idx) => !dq || `${stuName(item, idx)} ${item.protocol || ""} ${item.subject || ""} ${item.category || ""}`.toLowerCase().includes(dq));
      const inboxHtml = `<aside class="zchat-inbox" aria-label="Solicitações de atendimento"><div class="zchat-inbox-head"><b>Solicitações (${filteredQueue.length})</b><button class="btn s sm" data-care-atab="queue">Fila</button></div><div style="padding:8px 8px 4px"><label class="adm-srch" style="min-height:36px;padding:0 10px;min-width:0">${srchSvg}<input id="care-aq" type="search" placeholder="Buscar aluno ou protocolo…" value="${esc(state.adminSearch)}" aria-label="Buscar solicitações"></label></div><div class="zchat-inbox-list">${filteredQueue.map((item, idx) => {
        const active = item.id === tk.id, high = item.priority === "high" || item.priority === "urgent", sName = stuName(item, idx);
        return `<button class="zchat-inbox-item ${active ? "on" : ""}" data-care-admin-ticket="${esc(item.id)}"><span class="zchat-inbox-av">${high ? "!" : esc(sName[0] || "A")}</span><div class="zchat-inbox-body"><div class="zchat-inbox-top"><b>${esc(sName)}</b><small>${esc(item.protocol || "VC")}</small></div><span>${esc(item.subject || "Chamado")}</span><small>${esc(statusLabel[item.status] || item.status || "Aberto")}</small></div></button>`;
      }).join("") || `<p class="care-muted" style="padding:12px">Sem solicitações na fila.</p>`}</div></aside>`;
      const attBar = files.length ? `<div class="chat-att-bar">${files.map((f, i) => `<span class="chat-att-chip">${clipSvg}<span>${esc(f.name)} (${Math.max(1, Math.round(f.size / 1024))} KB)</span><button type="button" data-care-att-rm="${i}" aria-label="Remover anexo">✕</button></span>`).join("")}</div>` : "";
      main.innerHTML = `<div class="a-ttl"><div><h1 style="margin:0">Atendimento</h1></div></div>${nav}<div class="care-desk care-desk-3col">${inboxHtml}
        <section class="zchat-main care-desk-zchat">
          <div class="zchat-top" style="height:auto;padding:14px 20px;flex-wrap:wrap">
            <div class="zchat-top-l">
              <button class="p-back" data-care-atab="queue" aria-label="Voltar à fila">${backSvg}</button>
              <div style="min-width:0">
                <div class="zchat-title">${esc(curStudent)} <span>· ${esc(tk.subject || "Atendimento")} · ${esc(tk.protocol || "VC")}</span></div>
                <div style="display:flex;gap:8px;align-items:center;margin-top:4px;flex-wrap:wrap"><span class="tag g">${esc(statusLabel[tk.status] || tk.status || "Em atendimento")}</span><span class="tag ${tk.priority === "high" || tk.priority === "urgent" ? "r" : "m"}">${esc((tk.priority || "normal").toUpperCase())}</span></div>
              </div>
            </div>
            <div class="btns">
              <button class="btn p sm" data-care-desk-claim="${esc(tk.id)}">Assumir</button>
              <button class="btn s sm" data-care-desk-resolve="${esc(tk.id)}">Resolver</button>
              <button class="btn s sm" style="color:#ff8a8a;border-color:#5a2222" data-care-desk-close="${esc(tk.id)}">Fechar chat</button>
            </div>
          </div>
          <div class="zchat-feed care-desk-log"><div class="zchat-col">${msgs.map((m) => {
            if (m.internal) return `<div class="zchat-ai-row"><div class="care-desk-av int">${lockSvg}</div><div class="care-desk-note"><div class="care-desk-meta"><b>Nota interna · invisível ao cliente</b> · ${fmt(m.createdAt)}</div><p>${esc(m.body)}</p></div></div>`;
            if (m.authorRole !== "customer" && m.authorRole !== "ai") return `<div class="zchat-user-bubble"><small style="display:block;font-size:11.5px;color:#9a9a9a;margin-bottom:4px">Equipe VANT Care · ${fmt(m.createdAt)}</small>${esc(m.body)}</div>`;
            const isAi = m.authorRole === "ai";
            const label = isAi ? "Assistente IA" : curStudent;
            const av = isAi ? `<div class="zchat-ai-av grad">${typeof vantIcon === "function" ? vantIcon("mentor-ia", 15) : "IA"}</div>` : `<div class="zchat-ai-av">${typeof userAvatarHtml === "function" ? userAvatarHtml(15) : esc(curStudent[0] || "A")}</div>`;
            return `<div class="zchat-ai-row">${av}<div class="zchat-ai-body"><div class="care-desk-meta"><b>${esc(label)}</b> · ${fmt(m.createdAt)}</div><p>${esc(m.body)}</p></div></div>`;
          }).join("") || `<p class="care-muted">Nenhuma mensagem registrada neste chamado.</p>`}</div></div>
          <form class="zchat-foot" id="care-desk-form" style="padding:10px 20px 14px"><div class="zchat-col" style="gap:8px">
            <div class="cat-chips" style="margin:0">
              <button type="button" class="chip" data-care-rmode="reply" aria-pressed="${!isInt}">Responder a ${esc(curStudent)}</button>
              <button type="button" class="chip" data-care-rmode="internal" aria-pressed="${isInt}">${lockSvg} Nota interna</button>
            </div>
            ${attBar}
            <div class="zchat-box" style="${isInt ? "border-color:#6b3d12;background:#17110a" : ""}">
              <input id="care-desk-file" type="file" multiple hidden>
              <textarea id="care-desk-input" rows="2" maxlength="2000" placeholder="${isInt ? "Escreva uma nota interna (invisível ao cliente)…" : `Escreva a resposta para ${curStudent}…`}"></textarea>
              <div class="zchat-box-row"><div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap"><button type="button" class="chat-att-btn" data-care-attach="1">${clipSvg} Anexar arquivo</button><span class="zchat-note" style="margin:0">${isInt ? "Nota interna · visível só para a equipe" : "Resposta enviada diretamente ao chat do aluno"}</span></div><button class="zchat-send" type="submit" aria-label="Enviar">${sendSvg}</button></div>
            </div>
          </div></form>
        </section>
        <aside class="care-desk-side">
          <div class="pn"><span class="tag">ALUNO</span><div class="care-kv"><span>Nome</span><b>${esc(curStudent)}</b></div><div class="care-kv"><span>E-mail</span><b>${esc(tk.customerEmail || user?.email || "—")}</b></div><div class="care-kv"><span>Categoria</span><b>${esc(tk.category || "geral")}</b></div></div>
          <div class="pn"><span class="tag">RESUMO DA IA</span><p style="margin:6px 0 0;font-size:13.5px;color:#cfcfcf;line-height:1.55">${esc(tk.description || "Triagem concluída pela IA. Verifique pedido, pagamento e acesso do aluno.")}</p></div>
          <div class="pn"><span class="tag">PRODUTO E PAGAMENTO</span><div class="care-kv"><span>Pedido</span><b>${esc(tk.orderId || "Não informado")}</b></div><div class="care-kv"><span>Status</span><b>${esc(statusLabel[tk.status] || tk.status || "Aberto")}</b></div><button class="btn s sm" style="margin-top:8px;width:100%" data-care-desk-grant="${esc(tk.id)}">Liberar acesso manual</button></div>
          <div class="pn"><span class="tag">GESTÃO DO CHAMADO</span>
            <label class="fld" style="margin-top:8px">Status<select id="care-desk-status">${Object.entries(statusLabel).map(([k, l]) => `<option value="${k}" ${tk.status === k ? "selected" : ""}>${esc(l)}</option>`).join("")}</select></label>
            <label class="fld">Responsável<select id="care-desk-assignee"><option value="">Sem responsável</option>${state.team.map((m) => `<option value="${esc(m.name)}" ${tk.assignedTo === m.name ? "selected" : ""}>${esc(m.name)}</option>`).join("")}</select></label>
          </div>
        </aside>
      </div>`;
      return;
    }
    main.innerHTML = `<div class="a-ttl"><div><h1 style="margin:0">Atendimento</h1></div></div>${nav}${body}`;
  }

  async function openAdminTicket(id) {
    const detail = await apiGetTicket(id); if (!detail) return;
    state.adminTicketId = id;
    state.adminTicketDetail = detail;
    state.adminReplyMode = state.adminReplyMode || "reply";
    state.adminTab = "desk";
    await renderAdmin();
  }

  async function patchTicket(id, patch) {
    if (localMode()) { updateLocalTicket(id, patch); return; }
    try { await dataAdapter.updateSupportTicketAdmin({ ticketId: id, ...patch }); }
    catch (error) { toast(error?.message || "Não foi possível atualizar o chamado."); throw error; }
  }

  function updateLocalTicket(id, patch) {
    if (!localMode()) return;
    const store = loadLocalStore();
    const tk = store.tickets.find((x) => x.id === id);
    if (tk) { Object.assign(tk, patch, { updatedAt: new Date().toISOString() }); saveLocalStore(store); }
  }

  document.addEventListener("click", (event) => {
    const t = event.target.closest("[data-care-view],[data-care-ticket],[data-care-category],[data-care-quick],[data-care-tfilter],[data-care-handoff],[data-rf-order],[data-rf-reason],[data-rf-step],[data-rf-submit],[data-care-atab],[data-care-rfil],[data-care-export],[data-care-distribute],[data-care-internal-new],[data-care-admin-ticket],[data-care-close],[data-care-refund-decision],[data-care-refund-execute],[data-care-refund-modal],[data-care-rf-close],[data-care-rmode],[data-care-desk-claim],[data-care-desk-resolve],[data-care-desk-close],[data-care-hview],[data-care-hclose],[data-care-desk-grant]");
    if (!t) return;
    if (t.dataset.careView) { state.view = t.dataset.careView; if (state.view === "home") { state.current = null; state.detail = null; } render(); }
    else if (t.dataset.careQuick) { const d = document.querySelector("#care-description"), s = document.querySelector("#care-subject"); if (s) s.value = t.dataset.careQuick; if (d) { d.value = t.dataset.careQuick; d.focus(); } }
    else if (t.dataset.careTfilter) { state.ticketFilter = t.dataset.careTfilter; render(); }
    else if (t.dataset.careTicket) void openTicket(t.dataset.careTicket, "chat");
    else if (t.dataset.careCategory) { state.category = t.dataset.careCategory; render(); }
    else if (t.hasAttribute("data-care-handoff")) void apiHandoff(state.current).then(() => loadCustomer()).then(render).catch((e) => toast(e?.message || "Não foi possível transferir."));
    else if (t.dataset.rfOrder) { state.refundOrderId = t.dataset.rfOrder; render(); }
    else if (t.dataset.rfReason) { state.refundReason = t.dataset.rfReason; render(); }
    else if (t.dataset.rfStep) { const desc = document.querySelector("#rf-desc"); if (desc) state.refundDesc = desc.value; state.refundStep = Number(t.dataset.rfStep); render(); }
    else if (t.hasAttribute("data-rf-submit")) { if (!state.refundOrderId || !state.refundDesc.trim()) return toast("Selecione um pedido e descreva o motivo."); void apiCreateRefund({ orderId: state.refundOrderId, reason: state.refundReason, description: state.refundDesc.trim() }).then(() => { state.refundStep = 1; state.refundDesc = ""; state.view = "home"; return loadCustomer(); }).then(() => { render(); toast("Solicitação de reembolso registrada."); }).catch((e) => toast(e?.message || "Erro ao solicitar reembolso.")); }
    else if (t.dataset.careAtab) { state.adminTab = t.dataset.careAtab; void renderAdmin(); }
    else if (t.dataset.careRfil) { state.adminRefundFilter = t.dataset.careRfil; void renderAdmin(); }
    else if (t.dataset.careRmode) { state.adminReplyMode = t.dataset.careRmode; void renderAdmin(); }
    else if (t.dataset.careDeskClaim) { void patchTicket(t.dataset.careDeskClaim, { assignedTo: typeof adminName === "function" ? adminName() : "Equipe VANT", status: "human" }).then(() => { toast("Chamado assumido por você."); return openAdminTicket(t.dataset.careDeskClaim); }).catch(() => {}); }
    else if (t.dataset.careDeskResolve) { void patchTicket(t.dataset.careDeskResolve, { status: "resolved" }).then(() => { toast("Chamado marcado como resolvido."); return openAdminTicket(t.dataset.careDeskResolve); }).catch(() => {}); }
    else if (t.dataset.careDeskClose) { void patchTicket(t.dataset.careDeskClose, { status: "closed" }).then(() => { state.adminTicketDetail = null; state.adminTicketId = ""; toast("Chat encerrado. Consulte em Chats anteriores."); return renderAdmin(); }).catch(() => {}); }
    else if (t.dataset.careHview) { void apiGetTicket(t.dataset.careHview).then((d) => { state.historyDetail = d; return renderAdmin(); }); }
    else if (t.hasAttribute("data-care-hclose")) { if (event.target.closest(".modal") && !event.target.closest(".x")) return; state.historyDetail = null; void renderAdmin(); }
    else if (t.dataset.careDeskGrant) { const cid = (typeof M !== "undefined" && M[0]) ? M[0].id : 1; if (localMode()) { own.add(cid); void patchTicket(t.dataset.careDeskGrant, { status: "resolved" }).catch(() => {}); void apiSendMessage(t.dataset.careDeskGrant, "Acesso liberado manualmente pela equipe VANT Care.", true, true).then(() => openAdminTicket(t.dataset.careDeskGrant)); toast("Acesso liberado e registrado em nota interna."); } else { void dataAdapter.grantCourseAccessAdmin({ ticketId: t.dataset.careDeskGrant, courseId: cid }).then(() => apiSendMessage(t.dataset.careDeskGrant, "Acesso liberado manualmente pela equipe VANT Care.", true, true)).then(() => { toast("Acesso liberado no Firestore e registrado em nota interna."); return openAdminTicket(t.dataset.careDeskGrant); }).catch((e) => toast(e?.message || "Não foi possível liberar o acesso.")); } }
    else if (t.hasAttribute("data-care-export")) exportQueueCsv();
    else if (t.hasAttribute("data-care-internal-new")) {
      const adm = document.querySelector("#adm"); if (!adm) return;
      adm.insertAdjacentHTML("beforeend", `<div class="ov on" id="care-admin-modal"><div class="modal" style="padding:24px;max-width:520px;position:relative"><button class="x" data-care-close>×</button><span class="tag">CHAMADO INTERNO</span><h2 style="margin:8px 0 12px">Novo chamado interno</h2><form id="care-internal-form" style="display:grid;gap:10px"><label class="fld">Assunto<input id="ci-subj" required maxlength="160" placeholder="Ex.: Verificar pagamento pendente"></label><label class="fld">Descrição<textarea id="ci-desc" rows="3" required maxlength="2000"></textarea></label><button class="btn p sm" type="submit">Criar chamado</button></form></div></div>`);
      adm.querySelector("#care-internal-form").addEventListener("submit", async (e) => {
        e.preventDefault();
        try { const res = await apiCreateTicket({ category: "outros", subject: adm.querySelector("#ci-subj").value.trim(), description: adm.querySelector("#ci-desc").value.trim(), priority: "normal" }); adm.querySelector("#care-admin-modal")?.remove(); await renderAdmin(); toast(`Chamado ${res.protocol} criado.`); } catch (err) { toast(err?.message || "Erro ao criar chamado interno."); }
      });
    }
    else if (t.hasAttribute("data-care-distribute")) {
      if (localMode()) { const store = loadLocalStore(); let i = 0; store.tickets.forEach((tk) => { if (!tk.assignedTo && !["resolved", "closed"].includes(tk.status)) { tk.assignedTo = state.team[i % state.team.length].name; i++; } }); saveLocalStore(store); void renderAdmin(); toast("Chamados distribuídos."); }
      else {
        const pending = state.adminQueue.filter((tk) => !tk.assignedTo && !["resolved", "closed"].includes(tk.status)); let i = 0;
        void Promise.all(pending.map((tk) => patchTicket(tk.id, { assignedTo: state.team[i++ % state.team.length].name }))).then(() => { toast("Chamados distribuídos."); return renderAdmin(); }).catch(() => {});
      }
    }
    else if (t.dataset.careAdminTicket) void openAdminTicket(t.dataset.careAdminTicket);
    else if (t.hasAttribute("data-care-close")) t.closest("#care-admin-modal")?.remove();
    else if (t.dataset.careRefundModal) { state.refundModalId = t.dataset.careRefundModal; void renderAdmin(); }
    else if (t.hasAttribute("data-care-rf-close")) { if (event.target.closest(".modal") && !event.target.closest(".x")) return; state.refundModalId = ""; void renderAdmin(); }
    else if (t.dataset.careRefundDecision) {
      const noteEl = document.querySelector("#care-rf-note");
      const note = (noteEl ? noteEl.value.trim() : "") || "Decisão registrada no painel VANT Care.";
      const status = t.dataset.careRefundStatus;
      if (localMode()) {
        const store = loadLocalStore(), rf = store.refunds.find((x) => x.id === t.dataset.careRefundDecision);
        if (rf) { rf.status = status; rf.reviewNote = note; rf.reviewedAt = new Date().toISOString(); rf.updatedAt = new Date().toISOString(); rf.history = [...(rf.history || []), { status, note, at: rf.reviewedAt }]; saveLocalStore(store); }
        state.refundModalId = ""; void renderAdmin(); toast("Devolutiva registrada no pedido de reembolso.");
      } else {
        void dataAdapter.decideRefundRequest({ refundId: t.dataset.careRefundDecision, status, note }).then(() => { state.refundModalId = ""; toast("Devolutiva registrada no pedido de reembolso."); return renderAdmin(); }).catch((e) => toast(e?.message || "Não foi possível registrar a decisão."));
      }
    }
    else if (t.dataset.careRefundExecute) void dataAdapter.executeRefundRequest(t.dataset.careRefundExecute).then(renderAdmin).catch((e) => toast(e?.message || "O provedor não confirmou o reembolso."));
  });
  document.addEventListener("input", (event) => { if (event.target.id === "care-aq") { state.adminSearch = event.target.value; void renderAdmin(); } else if (event.target.id === "care-hq") { state.historySearch = event.target.value; void renderAdmin().then(() => { const i = document.querySelector("#care-hq"); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }); } });
  document.addEventListener("change", (event) => {
    if (event.target.id === "care-ast") { state.adminStatus = event.target.value; void renderAdmin(); }
    else if (event.target.id === "care-acat") { state.adminCategory = event.target.value; void renderAdmin(); }
    else if (event.target.id === "care-aref") { state.adminOnlyRefund = event.target.checked; void renderAdmin(); }
    else if (event.target.id === "care-desk-status" && state.adminTicketId) { void patchTicket(state.adminTicketId, { status: event.target.value }).then(() => { toast("Status atualizado."); return openAdminTicket(state.adminTicketId); }).catch(() => {}); }
    else if (event.target.id === "care-desk-assignee" && state.adminTicketId) { void patchTicket(state.adminTicketId, { assignedTo: event.target.value }).then(() => { toast("Responsável atualizado."); return openAdminTicket(state.adminTicketId); }).catch(() => {}); }
    else if (event.target.id === "care-desk-file") {
      const picked = [...(event.target.files || [])].map((f) => ({ name: f.name, size: f.size, file: f }));
      if (picked.length) { state.adminFiles = [...(state.adminFiles || []), ...picked]; void renderAdmin(); toast(`${picked.length} arquivo(s) anexado(s).`); }
    }
  });
  document.addEventListener("click", (event) => {
    const att = event.target.closest("[data-care-attach]");
    if (att) { const fi = document.querySelector("#care-desk-file"); if (fi) { fi.value = ""; fi.click(); } return; }
    const rm = event.target.closest("[data-care-att-rm]");
    if (rm) { state.adminFiles = (state.adminFiles || []).filter((_, i) => i !== Number(rm.dataset.careAttRm)); void renderAdmin(); return; }
  });
  document.addEventListener("submit", async (event) => {
    if (event.target.id === "care-desk-form" && state.adminTicketId) {
      event.preventDefault();
      const input = document.querySelector("#care-desk-input"), rawBody = input?.value.trim() || "", files = state.adminFiles || [];
      if (!rawBody && !files.length) return;
      const attNote = files.length ? `${rawBody ? "\n" : ""}[Anexos: ${files.map((f) => f.name).join(", ")}]` : "";
      const body = `${rawBody}${attNote}`;
      state.adminFiles = [];
      try {
        if (!localMode() && files.length) {
          for (const item of files) { if (item.file) await dataAdapter.uploadSupportAttachment(state.adminTicketId, item.file); }
        }
        await apiSendMessage(state.adminTicketId, body, state.adminReplyMode === "internal", true);
        await openAdminTicket(state.adminTicketId);
        toast(state.adminReplyMode === "internal" ? "Nota interna adicionada." : "Resposta enviada ao aluno.");
      } catch (err) { toast(err?.message || "Não foi possível enviar."); }
      return;
    }
    if (event.target.id === "care-message-form") {
      event.preventDefault(); const input = document.querySelector("#care-message"), text = input?.value.trim(); if (!text || !state.current) return;
      input.disabled = true; try { await apiSendMessage(state.current, text, false); await loadCustomer(); render(); } catch (e) { toast(e?.message || "Não foi possível enviar."); input.disabled = false; }
    } else if (event.target.id === "care-new-form") {
      event.preventDefault(); const description = document.querySelector("#care-description")?.value.trim() || "", subject = document.querySelector("#care-subject")?.value.trim() || description.slice(0, 80), orderId = document.querySelector("#care-order")?.value || "";
      if (!description) return;
      try { const result = await apiCreateTicket({ category: state.category, subject, description, orderId, priority: state.category === "reembolsos" ? "high" : "normal" }); await loadCustomer(); state.current = result.id; state.detail = await apiGetTicket(result.id); state.view = "chat"; render(); toast(`Chamado ${result.protocol} aberto.`); } catch (e) { toast(e?.message || "Não foi possível abrir o chamado."); }
    }
  });
  document.addEventListener("click", (event) => {
    if (event.target.closest('nav button[data-v="care"]')) { view = "care"; setTimeout(() => { render(); void renderCustomer(); }, 0); }
    if (event.target.closest('#adm [data-t="care"]')) setTimeout(() => void renderAdmin(), 0);
  });
  function openAdminTab(tab) {
    if (tab) state.adminTab = tab;
    return renderAdmin();
  }
  window.VantCare = { render: renderCustomer, renderAdmin, openAdminTab };
}());
