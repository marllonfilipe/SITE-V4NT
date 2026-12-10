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
    const namespace = config.namespace || "vant.marketplace.v2";
    const adminEmails = new Set((config.localAdminEmails || []).map(normalizeEmail));
    const demoAccounts = new Map((config.demoAccounts || []).map((account) => [normalizeEmail(account.email), account]));
    const key = (type, id) => `${namespace}:${type}${id ? `:${id}` : ""}`;
    let identity = safeJson(sessionStorage.getItem(key("session")), null);

    async function accountId(email) {
      return digest(`${namespace}:${normalizeEmail(email)}`);
    }

    async function readAccount(email) {
      const id = await accountId(email);
      let record = safeJson(localStorage.getItem(key("account", id)), null);
      const preset = demoAccounts.get(normalizeEmail(email));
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
      async processPayment() {
        throw new Error("O pagamento está temporariamente indisponível.");
      },
      async processSubscription({ planId }) {
        if (!["start", "pro", "business"].includes(planId)) throw new Error("Plano de assinatura inválido.");
        return {
          subscriptionId: `demo_${Date.now().toString(36)}`,
          planId,
          status: "active",
          currentPeriodEnd: new Date(Date.now() + 30 * 86400000).toISOString(),
          demo: true,
        };
      },
      async cancelSubscription() {
        if (!identity) throw new Error("Entre em sua conta para cancelar a assinatura.");
        return { status: "cancelled", demo: true };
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
      async signOut() {
        identity = null;
        sessionStorage.removeItem(key("session"));
      },
      getCurrentUser() {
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
        for (const method of ["signUp", "signIn", "signInWithGoogle", "processPayment", "processSubscription", "cancelSubscription", "loadMentorWorkspace", "createMentorMessage", "createMentorRequest", "signOut", "getCurrentUser", "loadUserState", "saveUserState", "loadSharedState", "loadSubscriptionPlans", "saveSharedState"]) {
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
    return createLocalAdapter(config);
  }

  window.VantMarketplaceData = { createAdapter, normalizeEmail };
}());
