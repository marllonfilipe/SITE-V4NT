/* eslint-disable no-undef, @typescript-eslint/no-unused-vars */
const SUBSCRIPTION_PLANS = [
  { id: "start", name: "Start", price: 49, courseIds: [2, 3, 7], liveCredits: 0, description: "Fundamentos para organizar processo, CRM e prospecção." },
  { id: "pro", name: "Pro", price: 99, courseIds: [1, 2, 3, 4, 5, 7], liveCredits: 1, featured: true, description: "Operação completa, Mentor IA e um encontro ao vivo por mês." },
  { id: "business", name: "Business", price: 199, courseIds: [1, 2, 3, 4, 5, 6, 7, 8], liveCredits: 2, description: "Catálogo completo e dois encontros ao vivo por mês." },
];

let membership = { planId: "none", status: "inactive", renewalAt: "", granted: [], purchased: [], liveCredits: 0 };
let aiCourseId = 1;
let supportCourseId = 1;
let mentorThreads = {};
let mentorRequests = [];

const planById = id => SUBSCRIPTION_PLANS.find(plan => plan.id === id);
const activePlan = () => membership.status === "active" ? planById(membership.planId) : null;
const accessibleCourses = () => PUB().filter(course => hasAccess(course.id));

function hasAccess(id) {
  const courseId = Number(id);
  return own.has(courseId) || !!activePlan()?.courseIds.includes(courseId);
}

function normalizeMembership(value) {
  const plan = planById(value?.planId);
  const status = value?.status === "active" && plan ? "active" : "inactive";
  return {
    planId: status === "active" ? plan.id : "none",
    status,
    renewalAt: status === "active" ? String(value?.renewalAt || "").slice(0, 30) : "",
    granted: Array.isArray(value?.granted) ? value.granted.map(Number).filter(Number.isFinite).slice(0, 20) : [],
    purchased: Array.isArray(value?.purchased) ? value.purchased.map(Number).filter(Number.isFinite).slice(0, 100) : [...own],
    liveCredits: status === "active" ? Math.max(0, Math.min(plan.liveCredits, Number(value?.liveCredits ?? plan.liveCredits))) : 0,
  };
}

function applyMembership(value) {
  const previous = membership.granted || [];
  const purchased = new Set(value?.purchased || membership.purchased || [...own].filter(id => !previous.includes(id)));
  previous.forEach(id => { if (!purchased.has(Number(id))) own.delete(Number(id)); });
  membership = normalizeMembership({ ...value, purchased: [...purchased] });
  const plan = activePlan();
  membership.granted = plan ? [...plan.courseIds] : [];
  membership.granted.forEach(id => own.add(Number(id)));
}

function membershipState() {
  return { ...membership, granted: [...membership.granted], purchased: [...membership.purchased] };
}

function safeMentorText(value, limit = 1200) {
  return String(value || "").replace(/[<>]/g, "").replace(/\s+/g, " ").trim().slice(0, limit);
}

function safeThreads(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return Object.fromEntries(Object.entries(value).slice(0, 12).map(([key, messages]) => [String(Number(key)), Array.isArray(messages) ? messages.slice(-30).map(message => ({
    role: message?.role === "mentor" ? "mentor" : message?.role === "system" ? "system" : "student",
    text: safeMentorText(message?.text),
    at: String(message?.at || "").slice(0, 30),
  })).filter(message => message.text) : []]));
}

function safeRequests(value) {
  return Array.isArray(value) ? value.slice(-20).map(request => ({
    id: String(request?.id || "").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 40),
    courseId: Number(request?.courseId),
    date: String(request?.date || "").slice(0, 10),
    period: ["manha", "tarde", "noite"].includes(request?.period) ? request.period : "tarde",
    topic: safeMentorText(request?.topic, 280),
    status: ["requested", "confirmed", "completed", "cancelled"].includes(request?.status) ? request.status : "requested",
    createdAt: String(request?.createdAt || "").slice(0, 30),
  })).filter(request => Number.isFinite(request.courseId) && request.id) : [];
}

function renderSubscriptions() {
  const current = activePlan();
  document.body.dataset.v = "plans";
  $("#hero").style.display = "none";
  $("#main").innerHTML = `<div class="sub-shell"><div class="sub-hero"><span class="demo-pill">VANT PASS</span><h1>Uma assinatura. Uma biblioteca que cresce com você.</h1><p>Escolha o nível de acesso ideal e avance do método à execução, com apoio do Mentor IA e encontros ao vivo nos planos elegíveis.</p>${current ? `<div class="sub-current"><b>Plano ${esc(current.name)} ativo</b><span>${membership.granted.length} mentorias liberadas · ${membership.liveCredits} crédito(s) ao vivo disponível(is)</span></div>` : ""}</div><div class="sub-grid">${SUBSCRIPTION_PLANS.map(plan => `<article class="sub-card ${plan.featured ? "featured" : ""}">${plan.featured ? '<span class="sub-badge">MAIS ESCOLHIDO</span>' : ""}<h2>${esc(plan.name)}</h2><div class="sub-price"><b>${brl(plan.price)}</b><span>/mês</span></div><p>${esc(plan.description)}</p><ul><li>${plan.courseIds.length} mentorias na biblioteca</li><li>Mentor IA por aula</li><li>${plan.liveCredits ? `${plan.liveCredits} encontro(s) ao vivo por mês` : "Atendimento ao vivo avulso"}</li><li>Certificados e materiais</li></ul><button class="btn ${current?.id === plan.id ? "s" : "p"}" data-subscribe="${plan.id}" ${current?.id === plan.id ? "disabled" : ""}>${current?.id === plan.id ? "Plano atual" : "Assinar " + esc(plan.name)}</button><button class="sub-link" data-plan-courses="${plan.id}">Ver biblioteca incluída</button></article>`).join("")}</div>${current ? `<button class="lk sub-cancel" data-cancel-plan>${dataAdapter.provider === "firebase" ? "Cancelar assinatura" : "Cancelar renovação da demonstração"}</button>` : ""}<section class="sub-security"><b>Pagamento protegido</b><span>O Marketplace não armazena número do cartão, CVV, token ou dados bancários. A cobrança recorrente é criada e mantida pelo provedor; a VANT recebe somente o status necessário para liberar o acesso.</span></section></div>`;
}

async function activateSubscription(planId) {
  const plan = planById(planId);
  if (!plan) return toast("Plano inválido.");
  if (dataAdapter.provider === "firebase") {
    document.body.dataset.page = "co";
    $("#co").innerHTML = `<div class="co-top"><button class="btn s" data-subscription-back>← Voltar</button><div class="brand"><span class="logo" role="img" aria-label="VANT"></span></div><span class="demo-pill">ASSINATURA PROTEGIDA</span></div><div class="co-grid"><section class="box"><h2>Assinar VANT Pass ${esc(plan.name)}</h2><p style="color:var(--steel)">Dados de cartão são tokenizados pelo Mercado Pago e não ficam disponíveis para a VANT.</p><div id="subscriptionBrick_container" aria-live="polite" aria-busy="true"></div><p class="err" id="subscription-error" role="alert"></p></section><aside class="box sum"><h2>${esc(plan.name)}</h2><div class="total"><span>Assinatura mensal</span><b>${brl(plan.price)}</b></div><ul><li>${plan.courseIds.length} mentorias</li><li>${plan.liveCredits} encontro(s) ao vivo por mês</li><li>Cancelamento da renovação a qualquer momento</li></ul></aside></div>`;
    try {
      await window.VantPayments.mountSubscription({ adapter: dataAdapter, config: MARKET_CONFIG, amount: plan.price, payer: user, planId: plan.id, onResult: result => finishSubscription(plan, result), onError: error => { const field = $("#subscription-error"); if (field) field.textContent = error?.message || "Não foi possível criar a assinatura."; } });
    } catch (error) { $("#subscription-error").textContent = error?.message || "Assinaturas indisponíveis."; }
    return;
  }
  try {
    const result = await dataAdapter.processSubscription({ planId: plan.id });
    if (result?.status !== "active") throw new Error("A assinatura ainda não foi confirmada.");
    applyMembership({
      planId: plan.id,
      status: "active",
      renewalAt: result.currentPeriodEnd || new Date(Date.now() + 30 * 86400000).toISOString(),
      purchased: membership.purchased.length ? membership.purchased : [...own],
      liveCredits: plan.liveCredits,
    });
    saveState();
    renderSubscriptions();
    renderPM();
    toast(`Plano ${plan.name} ativado. Biblioteca liberada.`);
  } catch (error) {
    toast(error?.message || "Não foi possível ativar a assinatura.");
  }
}

async function finishSubscription(plan, result) {
  if (result?.status !== "active") throw new Error("A assinatura ainda não foi autorizada.");
  applyMembership({ planId: plan.id, status: "active", renewalAt: result.currentPeriodEnd, purchased: membership.purchased.length ? membership.purchased : [...own], liveCredits: plan.liveCredits });
  await window.VantPayments.unmount();
  saveState();
  view = "plans";
  document.body.dataset.page = "home";
  render();
  toast(`Plano ${plan.name} ativado. Biblioteca liberada.`);
}

async function cancelSubscription() {
  if (!activePlan()) return;
  try {
    const result = await dataAdapter.cancelSubscription();
    if (result?.status !== "cancelled") throw new Error("O cancelamento ainda não foi confirmado.");
    const purchased = new Set(membership.purchased || []);
    (membership.granted || []).forEach(id => { if (!purchased.has(Number(id))) own.delete(Number(id)); });
    membership = { planId: "none", status: "inactive", renewalAt: "", granted: [], purchased: [...purchased], liveCredits: 0 };
    saveState();
    renderSubscriptions();
    renderPM();
    toast(dataAdapter.provider === "firebase" ? "Assinatura cancelada com o provedor." : "Renovação cancelada neste ambiente de demonstração.");
  } catch (error) { toast(error?.message || "Não foi possível cancelar a assinatura."); }
}

function renderAiTutor() {
  const courses = accessibleCourses();
  const selected = courses.find(course => course.id === Number(aiCourseId)) || courses[0] || PUB()[0];
  aiCourseId = selected?.id || 0;
  const lessonOptions = selected?.L?.map((lesson, index) => `<option value="${index}">${index + 1}. ${esc(lesson[0])}</option>`).join("") || "";
  const recent = mentorHistory.slice(-24);
  $("#main").innerHTML = `<div class="mentor-shell tutor-shell"><aside class="tutor-side"><span class="demo-pill">MENTOR IA VANT</span><h1>Tire dúvidas enquanto aprende</h1><p>Escolha a mentoria e a aula. O Mentor IA responde usando apenas o conteúdo disponível no catálogo VANT.</p><label>Mentoria<select id="mentor-course">${courses.map(course => `<option value="${course.id}" ${course.id === aiCourseId ? "selected" : ""}>${esc(course.t)}</option>`).join("")}</select></label><label>Aula<select id="mentor-lesson">${lessonOptions}</select></label><button class="btn s" data-support="${aiCourseId}">Falar com mentor humano</button><small>Não envie CPF, cartão, senha, token ou dados confidenciais.</small></aside><section class="mentor-chat tutor-chat"><div class="tutor-top"><div><b>Mentor IA</b><small>${selected ? esc(selected.t) : "Catálogo VANT"}</small></div><span class="online">Disponível agora</span></div><div class="mentor-log" id="mentor-log">${recent.map(message => `<div class="mentor-msg ${message.role === "me" ? "me" : ""}">${message.role === "bot" ? "<b>Mentor IA</b>" : ""}<p>${esc(message.text)}</p></div>`).join("")}</div><div class="mentor-form tutor-form"><textarea id="mentor-q" rows="2" maxlength="600" placeholder="Pergunte sobre a aula, peça um exemplo ou um plano de aplicação…" aria-label="Sua dúvida"></textarea><button class="btn p" data-act="mentor-send">Enviar</button></div><div class="quick-prompts"><button data-ai-prompt="Explique esta aula de forma simples.">Explicar a aula</button><button data-ai-prompt="Dê um exemplo prático para minha empresa.">Exemplo prático</button><button data-ai-prompt="Crie um checklist para eu aplicar agora.">Criar checklist</button></div></section></div>`;
}

function sendAiTutor() {
  const input = $("#mentor-q"), question = safeMentorText(input?.value, 600);
  if (!question) return toast("Escreva uma dúvida sobre a aula.");
  const course = fm(aiCourseId) || PUB()[0];
  const lessonIndex = Math.max(0, Number($("#mentor-lesson")?.value || 0));
  const answer = intelligence.answer(question, { courseId: course?.id, lessonIndex });
  mentorHistory.push({ role: "me", text: question, courseId: course?.id }, { role: "bot", text: answer, courseId: course?.id });
  mentorHistory = mentorHistory.slice(-24);
  saveState();
  renderAiTutor();
  $("#mentor-q")?.focus();
}

function threadFor(courseId) {
  const key = String(Number(courseId));
  mentorThreads[key] ||= [{ role: "system", text: "Canal aberto com a equipe de mentoria VANT. Envie sua dúvida ou solicite um horário.", at: new Date().toISOString() }];
  return mentorThreads[key];
}

function renderMentorDesk() {
  document.body.dataset.v = "support";
  $("#hero").style.display = "none";
  const courses = accessibleCourses();
  const selected = courses.find(course => course.id === Number(supportCourseId)) || courses[0];
  if (selected) supportCourseId = selected.id;
  if (!selected) {
    $("#main").innerHTML = `<div class="support-empty"><span class="demo-pill">MENTORIA AO VIVO</span><h1>Seu canal com os mentores</h1><p>Compre uma mentoria ou assine um plano para abrir o chat e solicitar um encontro ao vivo.</p><button class="btn p" data-v="plans">Ver planos de assinatura</button></div>`;
    return;
  }
  const messages = threadFor(selected.id);
  const requests = mentorRequests.filter(request => request.courseId === selected.id).slice().reverse();
  $("#main").innerHTML = `<div class="support-shell"><aside class="support-list"><span class="demo-pill">MENTORES VANT</span><h1>Atendimento</h1><p>Selecione a mentoria para conversar e organizar seu encontro.</p>${courses.map(course => `<button data-support-course="${course.id}" aria-current="${course.id === selected.id}"><span class="avatar">${esc((P[course.id]?.n || "M")[0])}</span><span><b>${esc(course.t)}</b><small>${esc(P[course.id]?.n || "Mentor VANT")}</small></span></button>`).join("")}</aside><section class="support-chat"><div class="support-top"><div><b>${esc(P[selected.id]?.n || "Mentor VANT")}</b><small>${esc(selected.t)} · respostas em horário comercial</small></div><button class="btn s" data-open-schedule>Solicitar ao vivo</button></div><div class="support-log">${messages.map(message => `<div class="support-msg ${message.role === "student" ? "me" : message.role}"><b>${message.role === "student" ? "Você" : message.role === "mentor" ? esc(P[selected.id]?.n || "Mentor") : "VANT"}</b><p>${esc(message.text)}</p><small>${message.at ? new Date(message.at).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : ""}</small></div>`).join("")}</div><div class="support-compose"><textarea id="support-message" rows="2" maxlength="1200" placeholder="Escreva sua dúvida ou explique o que precisa alinhar…"></textarea><button class="btn p" data-support-send>Enviar</button></div></section><aside class="schedule-card" id="schedule-card"><h2>Encontro ao vivo</h2><p>${membership.liveCredits ? `Você possui ${membership.liveCredits} crédito(s) no plano atual.` : "O valor e a disponibilidade serão confirmados pela equipe."}</p><label>Data preferida<input id="schedule-date" type="date" min="${new Date(Date.now() + 86400000).toISOString().slice(0, 10)}"></label><label>Período<select id="schedule-period"><option value="manha">Manhã</option><option value="tarde">Tarde</option><option value="noite">Noite</option></select></label><label>Assunto<textarea id="schedule-topic" rows="3" maxlength="280" placeholder="O que você quer resolver no encontro?"></textarea></label><button class="btn p" data-schedule-request>Solicitar horário</button><div class="request-list">${requests.map(request => `<div><b>${esc(request.date)} · ${esc(request.period)}</b><small>${request.status === "requested" ? "Aguardando confirmação" : esc(request.status)}</small></div>`).join("")}</div></aside></div>`;
}

async function sendSupportMessage() {
  const text = safeMentorText($("#support-message")?.value);
  if (!text) return toast("Escreva uma mensagem para o mentor.");
  if (intelligence.containsSensitiveData(text)) return toast("Remova dados confidenciais antes de enviar.");
  try {
    const message = await dataAdapter.createMentorMessage({ courseId: supportCourseId, text });
    const thread = threadFor(supportCourseId);
    thread.push({ role: "student", text: message.text || text, at: message.createdAt || new Date().toISOString() });
    thread.push({ role: "system", text: "Mensagem recebida. A equipe de mentoria responderá por este canal.", at: new Date().toISOString() });
    mentorThreads[String(supportCourseId)] = thread.slice(-30);
    saveState();
    renderMentorDesk();
  } catch (error) { toast(error?.message || "Não foi possível enviar a mensagem."); }
}

async function requestLiveMentor() {
  const date = String($("#schedule-date")?.value || ""), period = $("#schedule-period")?.value, topic = safeMentorText($("#schedule-topic")?.value, 280);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date <= new Date().toISOString().slice(0, 10)) return toast("Escolha uma data futura.");
  if (!topic) return toast("Explique o assunto do encontro.");
  try {
    const request = await dataAdapter.createMentorRequest({ courseId: supportCourseId, date, period, topic });
    mentorRequests.push(request);
    mentorRequests = mentorRequests.slice(-20);
    threadFor(supportCourseId).push({ role: "system", text: `Solicitação de encontro registrada para ${date}, no período da ${period}.`, at: new Date().toISOString() });
    if (membership.liveCredits > 0) membership.liveCredits -= 1;
    saveState();
    renderMentorDesk();
    toast("Solicitação enviada para a equipe de mentoria.");
  } catch (error) { toast(error?.message || "Não foi possível solicitar o encontro."); }
}

document.addEventListener("click", event => {
  const target = event.target.closest("[data-subscribe],[data-cancel-plan],[data-plan-courses],[data-support],[data-support-course],[data-support-send],[data-open-schedule],[data-schedule-request],[data-ai-prompt],[data-subscription-back]");
  if (!target) return;
  if (target.dataset.subscribe) void activateSubscription(target.dataset.subscribe);
  else if (target.hasAttribute("data-subscription-back")) { void window.VantPayments.unmount(); document.body.dataset.page = "home"; view = "plans"; render(); }
  else if (target.hasAttribute("data-cancel-plan")) void cancelSubscription();
  else if (target.dataset.planCourses) {
    const plan = planById(target.dataset.planCourses);
    toast(plan.courseIds.map(id => fm(id)?.t).filter(Boolean).join(" · "));
  } else if (target.dataset.support) {
    supportCourseId = Number(target.dataset.support);
    view = "support";
    document.querySelectorAll("nav button").forEach(button => button.setAttribute("aria-current", button.dataset.v === "support"));
    render();
    $("#ov")?.classList.remove("on");
    scrollTo(0, 0);
  } else if (target.dataset.supportCourse) {
    supportCourseId = Number(target.dataset.supportCourse);
    renderMentorDesk();
  } else if (target.hasAttribute("data-support-send")) void sendSupportMessage();
  else if (target.hasAttribute("data-open-schedule")) $("#schedule-card")?.scrollIntoView({ behavior: "smooth", block: "start" });
  else if (target.hasAttribute("data-schedule-request")) void requestLiveMentor();
  else if (target.dataset.aiPrompt) { const input = $("#mentor-q"); if (input) { input.value = target.dataset.aiPrompt; input.focus(); } }
});

document.addEventListener("change", event => {
  if (event.target.id === "mentor-course") { aiCourseId = Number(event.target.value); renderAiTutor(); }
});
