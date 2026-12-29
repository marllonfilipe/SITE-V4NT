(function () {
  "use strict";

  const encoder = new TextEncoder();

  function normalizeEmail(value) {
    return String(value || "").trim().toLowerCase();
  }

  function bytesToBase64(bytes) {
    let binary = "";
    bytes.forEach((byte) => { binary += String.fromCharCode(byte); });
    return btoa(binary);
  }

  function base64ToBytes(value) {
    const binary = atob(value);
    return Uint8Array.from(binary, (char) => char.charCodeAt(0));
  }

  async function digest(value) {
    const bytes = await crypto.subtle.digest("SHA-256", encoder.encode(value));
    return bytesToBase64(new Uint8Array(bytes)).replace(/[+/=]/g, "").slice(0, 32);
  }

  async function passwordHash(password, salt) {
    const material = await crypto.subtle.importKey(
      "raw",
      encoder.encode(password),
      "PBKDF2",
      false,
      ["deriveBits"],
    );
    const bits = await crypto.subtle.deriveBits(
      { name: "PBKDF2", hash: "SHA-256", salt, iterations: 120000 },
      material,
      256,
    );
    return bytesToBase64(new Uint8Array(bits));
  }

  function safeJson(value, fallback) {
    try { return JSON.parse(value); } catch { return fallback; }
  }

  function createLocalAdapter(config) {
    const localHost = typeof location === "undefined" || ["localhost", "127.0.0.1", "::1"].includes(location.hostname);
    if (!localHost) throw new Error("O modo local de autenticação não está disponível neste ambiente.");
    const namespace = config.namespace || "vant.marketplace.v2";
    const adminEmails = new Set((config.localAdminEmails || []).map(normalizeEmail));
    const localAccounts = new Map((config.localAccounts || []).map((account) => [normalizeEmail(account.email), account]));
    const key = (type, id) => `${namespace}:${type}${id ? `:${id}` : ""}`;
    let identity = safeJson(sessionStorage.getItem(key("session")), null);

    async function accountId(email) {
      return digest(`${namespace}:${normalizeEmail(email)}`);
    }

    async function readAccount(email) {
      const id = await accountId(email);
      let record = safeJson(localStorage.getItem(key("account", id)), null);
      const preset = localAccounts.get(normalizeEmail(email));
      if (!record && preset?.salt && preset?.passwordHash) {
        record = {
          email: normalizeEmail(preset.email),
          name: String(preset.name || "Aluno VANT").trim(),
          role: "aluno",
          salt: preset.salt,
          passwordHash: preset.passwordHash,
          createdAt: new Date().toISOString(),
        };
        localStorage.setItem(key("account", id), JSON.stringify(record));
      }
      return { id, record };
    }

    function publicIdentity(id, record) {
      return { id, email: record.email, name: record.name, role: record.role || "aluno" };
    }

    return {
      provider: "local",
      async signUp({ name, email, password }) {
        const normalized = normalizeEmail(email);
        const { id, record } = await readAccount(normalized);
        if (record) throw new Error("Já existe uma conta para este e-mail.");
        const salt = crypto.getRandomValues(new Uint8Array(16));
        const next = {
          email: normalized,
          name: String(name || "").trim(),
          role: adminEmails.has(normalized) ? "admin" : "aluno",
          salt: bytesToBase64(salt),
          passwordHash: await passwordHash(password, salt),
          createdAt: new Date().toISOString(),
        };
        localStorage.setItem(key("account", id), JSON.stringify(next));
        identity = publicIdentity(id, next);
        sessionStorage.setItem(key("session"), JSON.stringify(identity));
        return identity;
      },
      async signIn({ email, password, requestedRole = "aluno" }) {
        const normalized = normalizeEmail(email);
        const { id, record } = await readAccount(normalized);
        if (!record) throw new Error("Conta não encontrada. Crie sua conta primeiro.");
        const candidate = await passwordHash(password, base64ToBytes(record.salt));
        if (candidate !== record.passwordHash) throw new Error("E-mail ou senha incorretos.");
        const role = record.role || "aluno";
        if (requestedRole === "admin" && role !== "admin") {
          throw new Error("Esta conta não possui permissão administrativa.");
        }
        identity = publicIdentity(id, record);
        sessionStorage.setItem(key("session"), JSON.stringify(identity));
        return identity;
      },
      async signInWithGoogle() {
        throw new Error("O login com Google ainda não está disponível.");
      },
      async sendPasswordReset() {
        throw new Error("A recuperação de senha requer o ambiente Firebase.");
      },
      async processPayment() {
        throw new Error("O pagamento está temporariamente indisponível.");
      },
      async processSubscription({ planId }) {
        if (!["essential", "professional", "corporate", "elite"].includes(planId)) throw new Error("Plano de assinatura inválido.");
        return {
          subscriptionId: `local_${Date.now().toString(36)}`,
          planId,
          status: "active",
          currentPeriodEnd: new Date(Date.now() + 30 * 86400000).toISOString(),
        };
      },
      async processMiniExpertSubscription({ planId }) {
        const plan = (typeof MINI_EXPERT_PLANS !== "undefined" ? MINI_EXPERT_PLANS : []).find((p) => p.id === planId);
        if (!plan) throw new Error("Plano de Mini Experts inválido.");
        return {
          subscriptionId: `local_mini_${Date.now().toString(36)}`,
          planId,
          status: "active",
          expertIds: [...(plan.expertIds || [])],
          currentPeriodEnd: new Date(Date.now() + 30 * 86400000).toISOString(),
        };
      },
      async cancelMiniExpertSubscription() {
        return { status: "cancelled" };
      },
      async cancelSubscription() {
        if (!identity) throw new Error("Entre em sua conta para cancelar a assinatura.");
        return { status: "cancelled" };
      },
      async loadMentorWorkspace() {
        if (!identity) return { messages: [], requests: [] };
        return safeJson(localStorage.getItem(key("mentor", identity.id)), null) || { messages: [], requests: [] };
      },
      async createMentorMessage({ courseId, text }) {
        if (!identity) throw new Error("Entre em sua conta para conversar com o mentor.");
        const workspace = await this.loadMentorWorkspace();
        const message = { id: `MM-${Date.now().toString(36)}`, courseId: Number(courseId), role: "student", text: String(text || "").slice(0, 1200), createdAt: new Date().toISOString() };
        workspace.messages = [...(workspace.messages || []), message].slice(-100);
        localStorage.setItem(key("mentor", identity.id), JSON.stringify(workspace));
        return message;
      },
      async createMentorRequest(input) {
        if (!identity) throw new Error("Entre em sua conta para solicitar um encontro.");
        const workspace = await this.loadMentorWorkspace();
        const request = { id: `MR-${Date.now().toString(36)}`, courseId: Number(input.courseId), date: input.date, period: input.period, topic: String(input.topic || "").slice(0, 280), status: "requested", createdAt: new Date().toISOString() };
        workspace.requests = [...(workspace.requests || []), request].slice(-30);
        localStorage.setItem(key("mentor", identity.id), JSON.stringify(workspace));
        return request;
      },
      async createSupportTicket() { throw new Error("O VANT Care requer o ambiente Firebase para preservar chamados e auditoria."); },
      async listSupportTickets() { throw new Error("O VANT Care requer o ambiente Firebase para preservar chamados e auditoria."); },
      async getSupportTicket() { throw new Error("O VANT Care requer o ambiente Firebase para preservar chamados e auditoria."); },
      async addSupportMessage() { throw new Error("O VANT Care requer o ambiente Firebase para preservar chamados e auditoria."); },
      async requestHumanHandoff() { throw new Error("O VANT Care requer o ambiente Firebase para preservar chamados e auditoria."); },
      async careAgentMessage() { throw new Error("O assistente inteligente do VANT Care requer o ambiente Firebase."); },
      async getCustomerOrders() { throw new Error("O VANT Care requer o ambiente Firebase para consultar dados financeiros."); },
      async getCustomerSubscriptions() { throw new Error("O VANT Care requer o ambiente Firebase para consultar assinaturas."); },
      async getPaymentStatus() { throw new Error("O VANT Care requer o ambiente Firebase para consultar pagamentos."); },
      async getProductAccess() { throw new Error("O VANT Care requer o ambiente Firebase para consultar acesso."); },
      async createRefundRequest() { throw new Error("Solicitações de reembolso exigem o ambiente Firebase."); },
      async listRefundRequests() { throw new Error("Solicitações de reembolso exigem o ambiente Firebase."); },
      async authorizeSupportUpload() { throw new Error("Anexos de suporte exigem o ambiente Firebase."); },
      async uploadSupportAttachment() { throw new Error("Anexos de suporte exigem o ambiente Firebase."); },
      async loadAdminSupportQueue() { throw new Error("O painel de atendimento exige o ambiente Firebase."); },
      async listMentorRequestsAdmin() { throw new Error("Os agendamentos exigem o ambiente Firebase."); },
      async updateMentorRequestAdmin() { throw new Error("Os agendamentos exigem o ambiente Firebase."); },
      async listMentorMessagesAdmin() { throw new Error("O chat do mentor exige o ambiente Firebase."); },
      async replyMentorMessageAdmin() { throw new Error("O chat do mentor exige o ambiente Firebase."); },
      async updateSupportTicketAdmin() { throw new Error("O painel de atendimento exige o ambiente Firebase."); },
      async decideRefundRequest() { throw new Error("A análise financeira exige o ambiente Firebase."); },
      async executeRefundRequest() { throw new Error("A execução financeira exige o ambiente Firebase."); },
      async loadMiniExperts() {
        const shared = safeJson(localStorage.getItem(key("shared")), null);
        return (shared?.miniExperts || []).filter((item) => item.status === "published" || identity?.role === "admin");
      },
      async loadExpertWorkspace() {
        if (!identity) return { entitlements: [], conversations: [], progress: [] };
        return safeJson(localStorage.getItem(key("experts", identity.id)), null) || { entitlements: [], conversations: [], progress: [] };
      },
      async chatMiniExpert({ expertId, message }) {
        if (!identity) throw new Error("Entre em sua conta para conversar.");
        const workspace = await this.loadExpertWorkspace(), entitlement = workspace.entitlements.find((item) => item.id === expertId && item.active);
        if (!entitlement) throw new Error("Acesso ao Mini Expert não autorizado.");
        const experts = await this.loadMiniExperts(), expert = experts.find((item) => item.id === expertId), version = expert?.publishedVersion;
        if (!expert || !version) throw new Error("Versão publicada indisponível.");
        const engine = window.VantIntelligence.createExpertEngine(version), answer = engine.answer(message, { courseTitle: expert.courseTitle || "mentoria VANT" });
        workspace.conversations.push({ id: `U-${Date.now()}`, expertId, role: "user", text: String(message).slice(0, 1200), createdAt: new Date().toISOString() });
        const response = { id: `A-${Date.now()}`, expertId, role: "assistant", text: answer.text, sources: answer.sources, createdAt: new Date().toISOString() };
        workspace.conversations.push(response); workspace.conversations = workspace.conversations.slice(-300);
        localStorage.setItem(key("experts", identity.id), JSON.stringify(workspace));
        return response;
      },
      async saveMiniExpertProgress(input) {
        if (!identity) throw new Error("Entre em sua conta para salvar o progresso.");
        const workspace = await this.loadExpertWorkspace(), index = workspace.progress.findIndex((item) => item.id === input.expertId);
        const next = { id: input.expertId, expertId: input.expertId, goal: String(input.goal || "").slice(0, 300), tasks: (input.tasks || []).slice(0, 12) };
        if (index >= 0) workspace.progress[index] = { ...workspace.progress[index], ...next }; else workspace.progress.push(next);
        localStorage.setItem(key("experts", identity.id), JSON.stringify(workspace));
        return next;
      },
      async loadAdminMiniExperts() {
        if (identity?.role !== "admin") throw new Error("Permissão administrativa necessária.");
        return safeJson(localStorage.getItem(key("admin-experts")), []);
      },
      async saveMiniExpertDraft(input) {
        if (identity?.role !== "admin") throw new Error("Permissão administrativa necessária.");
        const list = await this.loadAdminMiniExperts(), index = list.findIndex((item) => item.id === input.id), current = index >= 0 ? list[index] : { id: input.id, versions: [], training: [] };
        const next = { ...current, name: input.draft.name, description: input.draft.description, courseId: String(input.draft.courseId), status: input.status || current.status || "draft", draft: input.draft };
        if (index >= 0) list[index] = next; else list.push(next);
        localStorage.setItem(key("admin-experts"), JSON.stringify(list));
        return next;
      },
      async addExpertTrainingMessage(expertId, message) {
        const list = await this.loadAdminMiniExperts(), expert = list.find((item) => item.id === expertId);
        if (!expert) throw new Error("Mini Expert não encontrado.");
        const item = { id: `T-${Date.now()}`, role: message.role === "assistant" ? "assistant" : "admin", text: String(message.text || "").slice(0, 4000), createdAt: new Date().toISOString() };
        expert.training = [...(expert.training || []), item].slice(-100); localStorage.setItem(key("admin-experts"), JSON.stringify(list)); return item;
      },
      async publishMiniExpert(expertId) {
        const list = await this.loadAdminMiniExperts(), expert = list.find((item) => item.id === expertId);
        if (!expert?.draft?.approvedKnowledge?.some((item) => item.approved)) throw new Error("Aprove ao menos um bloco de conhecimento.");
        const version = { ...expert.draft, id: `${Date.now()}`, versionId: `${Date.now()}`, publishedAt: new Date().toISOString() };
        expert.versions = [version, ...(expert.versions || [])]; expert.publishedVersion = version; expert.status = "published";
        localStorage.setItem(key("admin-experts"), JSON.stringify(list));
        const shared = safeJson(localStorage.getItem(key("shared")), {}) || {};
        shared.miniExperts = list.filter((item) => item.status === "published").map((item) => ({ id: item.id, name: item.name, description: item.description, courseId: item.courseId, status: item.status, priceCents: item.draft.priceCents, bundlePriceCents: item.draft.bundlePriceCents, specialty: item.draft.specialty, objective: item.draft.objective, accent: item.draft.accent, publishedVersion: item.publishedVersion }));
        localStorage.setItem(key("shared"), JSON.stringify(shared)); return { expertId, versionId: version.versionId, status: "published" };
      },
      async restoreMiniExpertVersion(expertId, versionId) {
        const list = await this.loadAdminMiniExperts(), expert = list.find((item) => item.id === expertId), version = expert?.versions?.find((item) => String(item.versionId || item.id) === String(versionId));
        if (!version) throw new Error("Versão não encontrada."); expert.draft = { ...version }; expert.status = "draft"; localStorage.setItem(key("admin-experts"), JSON.stringify(list)); return { expertId, restoredFrom: versionId, status: "draft" };
      },
      async previewMiniExpert(expertId, message) {
        const expert = (await this.loadAdminMiniExperts()).find((item) => item.id === expertId);
        if (!expert?.draft) throw new Error("Rascunho não encontrado."); return window.VantIntelligence.createExpertEngine(expert.draft).answer(message, { courseTitle: "mentoria VANT" });
      },
      async uploadMiniExpertMaterial() {
        throw new Error("O envio seguro de materiais requer o ambiente Firebase.");
      },
      async signOut() {
        identity = null;
        sessionStorage.removeItem(key("session"));
      },
      getCurrentUser() {
        return identity;
      },
      async restoreSession() {
        return identity;
      },
      async loadUserState() {
        if (!identity) return null;
        return safeJson(localStorage.getItem(key("user", identity.id)), null);
      },
      async saveUserState(value) {
        if (!identity) return;
        localStorage.setItem(key("user", identity.id), JSON.stringify(value));
      },
      async loadSharedState() {
        return safeJson(localStorage.getItem(key("shared")), null);
      },
      async loadPublicCatalog() { return null; },
      async validateCheckoutCoupon() { return null; },
      async chatAiTutor() { return null; },
      async grantCourseAccessAdmin() { return { granted: true }; },
      async createConsultancyRequest() { throw new Error("Consultoria requer ambiente Firebase."); },
      async listConsultancyRequests() { return []; },
      async updateConsultancyRequest() { throw new Error("Consultoria requer ambiente Firebase."); },
      async submitCreatorExpert() { throw new Error("Portal do Criador requer ambiente Firebase."); },
      async listCreatorExperts() { return []; },
      async authorizeCourseVideoUpload() { return { uploadId: `local_${Date.now().toString(36)}`, targetScope: "protected" }; },
      async uploadCourseVideo(courseId, file) { return { uploadId: `local_${Date.now().toString(36)}`, fn: file?.name || "aula.mp4", sz: file?.size || 0, url: file ? URL.createObjectURL(file) : "" }; },
      async getCourseVideoUrl() { return null; },
      async authorizeMentorUpload() { return { uploadId: `local_${Date.now().toString(36)}` }; },
      async uploadMentorAttachment(courseId, file) { return { uploadId: `local_${Date.now().toString(36)}`, name: file?.name || "anexo", size: file?.size || 0, type: file?.type || "" }; },
      async createExpertReview(input) { return { id: `rev_${Date.now().toString(36)}`, ...input, createdAt: new Date().toISOString() }; },
      async listExpertReviews() { return []; },
      async reviewCreatorExpert() { throw new Error("Revisão requer ambiente Firebase."); },
      async loadSubscriptionPlans() {
        return safeJson(localStorage.getItem(key("shared")), null)?.subscriptionPlans || null;
      },
      async saveSharedState(value) {
        localStorage.setItem(key("shared"), JSON.stringify(value));
      },
    };
  }

  function createAdapter(config = {}) {
    if (config.provider === "firebase") {
      const factory = window.VantMarketplaceFirebase?.createAdapter;
      if (typeof factory === "function") {
        const adapter = factory(config.firebase || {}, config);
        for (const method of ["signUp", "signIn", "signInWithGoogle", "sendPasswordReset", "restoreSession", "processPayment", "processSubscription", "cancelSubscription", "processMiniExpertSubscription", "cancelMiniExpertSubscription", "loadMentorWorkspace", "createMentorMessage", "createMentorRequest", "listMentorRequestsAdmin", "updateMentorRequestAdmin", "listMentorMessagesAdmin", "replyMentorMessageAdmin", "updateSupportTicketAdmin", "createSupportTicket", "listSupportTickets", "getSupportTicket", "addSupportMessage", "requestHumanHandoff", "careAgentMessage", "getCustomerOrders", "getCustomerSubscriptions", "getPaymentStatus", "getProductAccess", "createRefundRequest", "listRefundRequests", "authorizeSupportUpload", "uploadSupportAttachment", "loadAdminSupportQueue", "decideRefundRequest", "executeRefundRequest", "loadMiniExperts", "loadExpertWorkspace", "chatMiniExpert", "saveMiniExpertProgress", "loadAdminMiniExperts", "saveMiniExpertDraft", "addExpertTrainingMessage", "publishMiniExpert", "restoreMiniExpertVersion", "previewMiniExpert", "uploadMiniExpertMaterial", "signOut", "getCurrentUser", "loadUserState", "saveUserState", "loadSharedState", "loadPublicCatalog", "validateCheckoutCoupon", "chatAiTutor", "grantCourseAccessAdmin", "createConsultancyRequest", "listConsultancyRequests", "updateConsultancyRequest", "submitCreatorExpert", "listCreatorExperts", "authorizeCourseVideoUpload", "uploadCourseVideo", "getCourseVideoUrl", "authorizeMentorUpload", "uploadMentorAttachment", "createExpertReview", "listExpertReviews", "reviewCreatorExpert", "loadSubscriptionPlans", "saveSharedState"]) {
          if (typeof adapter?.[method] !== "function") {
            console.error("Configuração de dados incompleta:", method);
            throw new Error("Não foi possível iniciar o Marketplace.");
          }
        }
        return adapter;
      }
      console.error("O serviço de dados selecionado não foi carregado.");
      throw new Error("Não foi possível iniciar o Marketplace.");
    }
    if (config.provider && config.provider !== "local") throw new Error("Provedor de autenticação inválido.");
    return createLocalAdapter(config);
  }

  window.VantMarketplaceData = { createAdapter, normalizeEmail };
}());
