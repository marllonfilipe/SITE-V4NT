(function () {
  "use strict";

  const SDK_VERSION = "13.4.0";
  const sdk = (service) => import(`https://www.gstatic.com/firebasejs/${SDK_VERSION}/firebase-${service}.js`);
  const cleanText = (value, max = 200) => String(value || "").trim().slice(0, max);
  const ADMIN_REAUTH_SECONDS = 10 * 60;

  function createAdapter(firebaseConfig, appConfig = {}) {
    const namespace = appConfig.namespace || "vant.marketplace.v3";
    const sessionKey = `${namespace}:firebase-session`;
    let cachedIdentity = null;
    let servicePromise;

    function authThrottle(operation, limit, windowMs) {
      const key = `${namespace}:auth-throttle:${operation}`;
      let state = null;
      try { state = JSON.parse(sessionStorage.getItem(key) || "null"); } catch { state = null; }
      const now = Date.now(), count = state && now - Number(state.start || 0) < windowMs ? Number(state.count || 0) : 0;
      if (count >= limit) throw new Error("Muitas tentativas. Aguarde alguns minutos e tente novamente.");
      sessionStorage.setItem(key, JSON.stringify({ start: count ? Number(state.start) : now, count: count + 1 }));
    }

    function requestChallenge({ title, description, label, type = "text", autocomplete = "one-time-code", value = "" }) {
      const dialog = document.getElementById("auth-challenge");
      const form = document.getElementById("auth-challenge-form");
      const input = document.getElementById("auth-challenge-input");
      if (!dialog || !form || !input || typeof dialog.showModal !== "function") throw new Error("Não foi possível abrir a validação de segurança.");
      document.getElementById("auth-challenge-title").textContent = title;
      document.getElementById("auth-challenge-description").textContent = description;
      document.getElementById("auth-challenge-label").textContent = label;
      document.getElementById("auth-challenge-error").textContent = "";
      input.type = type;
      input.autocomplete = autocomplete;
      input.value = value;
      dialog.returnValue = "";
      return new Promise((resolve, reject) => {
        dialog.addEventListener("close", () => {
          if (dialog.returnValue !== "confirm" || !input.value.trim()) {
            reject(new Error("Validação de segurança cancelada."));
            return;
          }
          resolve(input.value.trim());
        }, { once: true });
        dialog.showModal();
        setTimeout(() => input.focus(), 0);
      });
    }

    async function resolveConfig() {
      if (firebaseConfig && firebaseConfig.apiKey && firebaseConfig.projectId) return firebaseConfig;
      if (firebaseConfig?.useHostingInit !== false) {
        const response = await fetch("/__/firebase/init.json", { credentials: "same-origin", cache: "no-store" });
        if (response.ok) return response.json();
      }
      throw new Error("Configuração pública do Firebase ausente.");
    }

    async function services() {
      if (!servicePromise) servicePromise = (async () => {
        const [appSdk, authSdk, firestoreSdk, functionsSdk, appCheckSdk, storageSdk] = await Promise.all([
          sdk("app"), sdk("auth"), sdk("firestore"), sdk("functions"), sdk("app-check"), sdk("storage"),
        ]);
        const config = await resolveConfig();
        const app = appSdk.initializeApp(config);
        const auth = authSdk.getAuth(app);
        await authSdk.setPersistence(auth, authSdk.browserSessionPersistence);
        const db = firestoreSdk.getFirestore(app);
        const functions = functionsSdk.getFunctions(app, appConfig.functions?.region || "southamerica-east1");
        const storage = storageSdk.getStorage(app);
        const check = appConfig.appCheck || {};
        if (check.enabled && check.siteKey) {
          const Provider = check.provider === "v3" ? appCheckSdk.ReCaptchaV3Provider : appCheckSdk.ReCaptchaEnterpriseProvider;
          appCheckSdk.initializeAppCheck(app, {
            provider: new Provider(check.siteKey),
            isTokenAutoRefreshEnabled: true,
          });
        }
        return { app, auth, db, functions, storage, authSdk, firestoreSdk, functionsSdk, storageSdk };
      })();
      return servicePromise;
    }

    async function currentUser() {
      const { auth, authSdk } = await services();
      if (auth.currentUser) return auth.currentUser;
      return new Promise((resolve, reject) => {
        let stop = () => {};
        const timer = setTimeout(() => { stop(); reject(new Error("Sessão Firebase não disponível.")); }, 8000);
        stop = authSdk.onAuthStateChanged(auth, (user) => {
          clearTimeout(timer); stop();
          if (user) resolve(user); else reject(new Error("Entre novamente para continuar."));
        }, reject);
      });
    }

    function tokenHasMfa(token) {
      return Boolean(token?.claims?.firebase?.sign_in_second_factor);
    }

    async function resolveMultiFactor(error, service) {
      if (error?.code !== "auth/multi-factor-auth-required") throw error;
      const { auth, authSdk } = service;
      const resolver = authSdk.getMultiFactorResolver(auth, error);
      let selected = 0;
      if (resolver.hints.length > 1) {
        const options = resolver.hints.map((hint, index) => `${index + 1}. ${hint.displayName || hint.phoneNumber || hint.factorId}`).join("\n");
        selected = Number(await requestChallenge({
          title: "Confirme seu segundo fator",
          description: options,
          label: "Número do método",
          autocomplete: "off",
          value: "1",
        })) - 1;
      }
      const hint = resolver.hints[selected];
      if (!hint) throw new Error("Segundo fator inválido.");
      let assertion;
      if (hint.factorId === authSdk.PhoneMultiFactorGenerator.FACTOR_ID) {
        const verifier = new authSdk.RecaptchaVerifier(auth, "auth-recaptcha", { size: "invisible" });
        try {
          const verificationId = await new authSdk.PhoneAuthProvider(auth).verifyPhoneNumber({ multiFactorHint: hint, session: resolver.session }, verifier);
          const code = await requestChallenge({ title: "Código de segurança", description: `Enviamos um código para ${hint.phoneNumber || "o telefone cadastrado"}.`, label: "Código recebido" });
          assertion = authSdk.PhoneMultiFactorGenerator.assertion(authSdk.PhoneAuthProvider.credential(verificationId, code));
        } finally {
          verifier.clear();
        }
      } else if (hint.factorId === authSdk.TotpMultiFactorGenerator.FACTOR_ID) {
        const code = await requestChallenge({ title: "Código de segurança", description: "Digite o código do seu aplicativo autenticador.", label: "Código recebido" });
        assertion = authSdk.TotpMultiFactorGenerator.assertionForSignIn(hint.uid, code);
      } else {
        throw new Error("O segundo fator cadastrado não é compatível.");
      }
      return resolver.resolveSignIn(assertion);
    }

    async function enrollAdminMfa(firebaseUser, service) {
      const { auth, authSdk } = service;
      const phoneNumber = await requestChallenge({
        title: "Proteja o acesso administrativo",
        description: "O segundo fator é obrigatório para administradores. Informe um celular com DDI; ele será usado pelo Firebase para validar o acesso.",
        label: "Celular com DDI",
        type: "tel",
        autocomplete: "tel",
        value: "+55",
      });
      if (!/^\+[1-9]\d{7,14}$/.test(phoneNumber.replace(/[\s()-]/g, ""))) throw new Error("Informe o celular no formato internacional, por exemplo +5511999999999.");
      const verifier = new authSdk.RecaptchaVerifier(auth, "auth-recaptcha", { size: "invisible" });
      try {
        const session = await authSdk.multiFactor(firebaseUser).getSession();
        const verificationId = await new authSdk.PhoneAuthProvider(auth).verifyPhoneNumber({ phoneNumber: phoneNumber.replace(/[\s()-]/g, ""), session }, verifier);
        const code = await requestChallenge({ title: "Confirme o segundo fator", description: "Digite o código enviado por SMS.", label: "Código recebido" });
        const assertion = authSdk.PhoneMultiFactorGenerator.assertion(authSdk.PhoneAuthProvider.credential(verificationId, code));
        await authSdk.multiFactor(firebaseUser).enroll(assertion, "Admin VANT");
      } finally {
        verifier.clear();
      }
    }

    async function validateServerSession() {
      const { functions, functionsSdk } = await services();
      const result = await functionsSdk.httpsCallable(functions, "validateMarketplaceSession")({});
      return result.data;
    }

    async function identityFor(firebaseUser) {
      const service = await services();
      const { auth, authSdk } = service;
      if (!firebaseUser.emailVerified) {
        if (firebaseUser.providerData.some((item) => item.providerId === "password")) await authSdk.sendEmailVerification(firebaseUser);
        await authSdk.signOut(auth);
        throw new Error("Verifique seu e-mail antes de entrar. Enviamos uma nova mensagem de confirmação.");
      }
      const token = await authSdk.getIdTokenResult(firebaseUser, true);
      if (token.claims.admin === true && !tokenHasMfa(token)) {
        const factors = authSdk.multiFactor(firebaseUser).enrolledFactors;
        if (!factors.length) {
          await enrollAdminMfa(firebaseUser, service);
          await authSdk.signOut(auth);
          throw new Error("Segundo fator cadastrado. Entre novamente para concluir o acesso administrativo.");
        }
        await authSdk.signOut(auth);
        throw new Error("O acesso administrativo exige confirmação do segundo fator. Entre novamente.");
      }
      let role = "aluno";
      if (token.claims.admin === true) {
        const verified = await validateServerSession();
        if (verified?.role !== "admin") throw new Error("A sessão administrativa não foi validada pelo servidor.");
        role = "admin";
      }
      const identity = {
        id: firebaseUser.uid,
        email: firebaseUser.email || "",
        name: firebaseUser.displayName || firebaseUser.email?.split("@")[0] || "Aluno VANT",
        role,
      };
      cachedIdentity = identity;
      sessionStorage.setItem(sessionKey, JSON.stringify(identity));
      return identity;
    }

    function requireRole(identity, requestedRole) {
      if (requestedRole === "admin" && identity.role !== "admin") {
        throw new Error("Esta conta não possui permissão administrativa.");
      }
      return identity;
    }

    async function signInOperation(operation) {
      const service = await services();
      try {
        return await operation(service);
      } catch (error) {
        return resolveMultiFactor(error, service);
      }
    }

    async function reauthenticateAdmin(firebaseUser) {
      const service = await services();
      const { authSdk } = service;
      const providers = new Set(firebaseUser.providerData.map((item) => item.providerId));
      try {
        if (providers.has("password")) {
          const password = await requestChallenge({ title: "Confirme sua identidade", description: "Esta operação administrativa exige autenticação recente.", label: "Sua senha", type: "password", autocomplete: "current-password" });
          const credential = authSdk.EmailAuthProvider.credential(firebaseUser.email, password);
          return await authSdk.reauthenticateWithCredential(firebaseUser, credential);
        }
        if (providers.has("google.com")) {
          const provider = new authSdk.GoogleAuthProvider();
          provider.setCustomParameters({ prompt: "select_account" });
          return await authSdk.reauthenticateWithPopup(firebaseUser, provider);
        }
      } catch (error) {
        return resolveMultiFactor(error, service);
      }
      throw new Error("Não foi possível reautenticar esta conta administrativa.");
    }

    async function ensureAdminSession({ recent = false } = {}) {
      const firebaseUser = await currentUser();
      const { authSdk } = await services();
      let token = await authSdk.getIdTokenResult(firebaseUser, true);
      if (token.claims.admin !== true || !tokenHasMfa(token) || firebaseUser.emailVerified !== true) throw new Error("Sessão administrativa inválida.");
      const authAge = (Date.now() - new Date(token.authTime).getTime()) / 1000;
      if (recent && (!Number.isFinite(authAge) || authAge > ADMIN_REAUTH_SECONDS)) {
        await reauthenticateAdmin(firebaseUser);
        token = await authSdk.getIdTokenResult(firebaseUser, true);
        if (!tokenHasMfa(token)) throw new Error("Confirme o segundo fator para continuar.");
      }
      const identity = await identityFor(firebaseUser);
      if (identity.role !== "admin") throw new Error("Permissão administrativa necessária.");
      return identity;
    }

    async function ensureProfile(firebaseUser, name) {
      const { db, firestoreSdk } = await services();
      await firestoreSdk.setDoc(firestoreSdk.doc(db, "users", firebaseUser.uid), {
        name: cleanText(name || firebaseUser.displayName || "Aluno VANT", 120),
        email: firebaseUser.email || "",
        updatedAt: firestoreSdk.serverTimestamp(),
      }, { merge: true });
    }

    return {
      provider: "firebase",
      async signUp({ name, email, password }) {
        authThrottle("signup", 3, 15 * 60 * 1000);
        const { auth, authSdk } = await services();
        const result = await authSdk.createUserWithEmailAndPassword(auth, String(email).trim(), password);
        await authSdk.updateProfile(result.user, { displayName: cleanText(name, 120) });
        await authSdk.sendEmailVerification(result.user);
        await authSdk.signOut(auth);
        cachedIdentity = null;
        sessionStorage.removeItem(sessionKey);
        throw new Error("Conta criada. Confirme o e-mail enviado antes de entrar.");
      },
      async signIn({ email, password, requestedRole = "aluno" }) {
        authThrottle("signin", 5, 60 * 1000);
        const { auth, authSdk } = await services();
        const result = await signInOperation(({ auth: activeAuth, authSdk: activeSdk }) => activeSdk.signInWithEmailAndPassword(activeAuth, String(email).trim(), password));
        const identity = await identityFor(result.user);
        await ensureProfile(result.user);
        try {
          return requireRole(identity, requestedRole);
        } catch (error) {
          await authSdk.signOut(auth);
          cachedIdentity = null;
          sessionStorage.removeItem(sessionKey);
          throw error;
        }
      },
      async signInWithGoogle({ requestedRole = "aluno" } = {}) {
        authThrottle("signin", 5, 60 * 1000);
        if (appConfig.google?.enabled === false) throw new Error("Login com Google desativado neste ambiente.");
        const { auth, authSdk } = await services();
        const provider = new authSdk.GoogleAuthProvider();
        provider.setCustomParameters({ prompt: "select_account" });
        const result = await signInOperation(({ auth: activeAuth, authSdk: activeSdk }) => activeSdk.signInWithPopup(activeAuth, provider));
        const identity = await identityFor(result.user);
        await ensureProfile(result.user);
        try {
          return requireRole(identity, requestedRole);
        } catch (error) {
          await authSdk.signOut(auth);
          cachedIdentity = null;
          sessionStorage.removeItem(sessionKey);
          throw error;
        }
      },
      async sendPasswordReset(email) {
        authThrottle("password-reset", 3, 15 * 60 * 1000);
        const normalized = String(email || "").trim().toLowerCase();
        if (!/^\S+@\S+\.\S+$/.test(normalized)) throw new Error("Digite seu e-mail para recuperar a senha.");
        const { auth, authSdk } = await services();
        await authSdk.sendPasswordResetEmail(auth, normalized);
        return { sent: true };
      },
      async signOut() {
        const { auth, authSdk } = await services();
        await authSdk.signOut(auth);
        cachedIdentity = null;
        sessionStorage.removeItem(sessionKey);
      },
      getCurrentUser() {
        return cachedIdentity;
      },
      async restoreSession() {
        try {
          const firebaseUser = await currentUser();
          return await identityFor(firebaseUser);
        } catch (error) {
          cachedIdentity = null;
          sessionStorage.removeItem(sessionKey);
          if (/Entre novamente|Sessão Firebase não disponível/.test(error?.message || "")) return null;
          throw error;
        }
      },
      async loadUserState() {
        const firebaseUser = await currentUser();
        const { db, firestoreSdk } = await services();
        const userRef = firestoreSdk.doc(db, "users", firebaseUser.uid);
        const [profile, preferences, enrollments, progress, orders, subscription] = await Promise.all([
          firestoreSdk.getDoc(userRef),
          firestoreSdk.getDoc(firestoreSdk.doc(userRef, "preferences", "marketplace")),
          firestoreSdk.getDocs(firestoreSdk.collection(userRef, "enrollments")),
          firestoreSdk.getDocs(firestoreSdk.collection(userRef, "progress")),
          firestoreSdk.getDocs(firestoreSdk.collection(userRef, "orders")),
          firestoreSdk.getDoc(firestoreSdk.doc(userRef, "subscriptions", "current")),
        ]);
        const own = enrollments.docs.map((item) => Number(item.id)).filter(Number.isFinite);
        const profileData = profile.exists() ? profile.data() : {};
        const subscriptionData = subscription.exists() ? subscription.data() : null;
        const subscriptionExpiry = subscriptionData?.expiresAt?.toDate?.().getTime?.() || Date.parse(subscriptionData?.currentPeriodEnd || "");
        const state = {
          own,
          prog: {},
          done: {},
          user: {
            name: profileData.name || cachedIdentity?.name,
            email: profileData.email || cachedIdentity?.email,
            co: profileData.company || "",
            role: profileData.jobTitle || "",
            phone: profileData.phone || "",
            whatsappOptIn: profileData.whatsappOptIn === true,
          },
          orders: orders.docs.map((item) => ({ no: item.id, ...item.data() })),
          prefs: [],
          mentorHistory: [],
          aiChats: [],
          activeAiChatId: "",
          membership: subscriptionData ? {
            ...subscriptionData,
            status: subscriptionData.status === "active" && Number.isFinite(subscriptionExpiry) && subscriptionExpiry > Date.now() ? "active" : "inactive",
            renewalAt: subscriptionData.currentPeriodEnd || subscriptionData.expiresAt?.toDate?.().toISOString?.() || "",
          } : null,
          mentorThreads: {},
          mentorRequests: [],
        };
        progress.docs.forEach((item) => {
          const data = item.data(), id = Number(item.id);
          if (Number.isFinite(id)) {
            state.prog[id] = Number(data.percent || 0);
            state.done[id] = Array.isArray(data.completedLessons) ? data.completedLessons : [];
          }
        });
        if (preferences.exists()) {
          const data = preferences.data();
          state.prefs = Array.isArray(data.prefs) ? data.prefs : [];
          state.mentorHistory = Array.isArray(data.mentorHistory) ? data.mentorHistory : [];
          state.aiChats = Array.isArray(data.aiChats) ? data.aiChats : [];
          state.activeAiChatId = cleanText(data.activeAiChatId, 40);
        }
        return state;
      },
      async saveUserState(value) {
        const firebaseUser = await currentUser();
        const { db, firestoreSdk } = await services();
        const userRef = firestoreSdk.doc(db, "users", firebaseUser.uid);
        const batch = firestoreSdk.writeBatch(db);
        batch.set(userRef, {
          name: cleanText(value?.user?.name || cachedIdentity?.name, 120),
          email: firebaseUser.email || "",
          company: cleanText(value?.user?.co, 160),
          jobTitle: cleanText(value?.user?.role, 120),
          phone: cleanText(value?.user?.phone, 15).replace(/\D/g, ""),
          whatsappOptIn: value?.user?.whatsappOptIn === true,
          updatedAt: firestoreSdk.serverTimestamp(),
        }, { merge: true });
        batch.set(firestoreSdk.doc(userRef, "preferences", "marketplace"), {
          prefs: Array.isArray(value?.prefs) ? value.prefs.slice(0, 10) : [],
          mentorHistory: Array.isArray(value?.mentorHistory) ? value.mentorHistory.slice(-24) : [],
          aiChats: Array.isArray(value?.aiChats) ? value.aiChats.slice(-12) : [],
          activeAiChatId: cleanText(value?.activeAiChatId, 40),
          updatedAt: firestoreSdk.serverTimestamp(),
        }, { merge: true });
        const owned = new Set((value?.own || []).map(String));
        for (const [courseId, percent] of Object.entries(value?.prog || {})) {
          if (!owned.has(String(courseId))) continue;
          batch.set(firestoreSdk.doc(userRef, "progress", String(courseId)), {
            percent: Math.max(0, Math.min(100, Number(percent) || 0)),
            completedLessons: Array.isArray(value?.done?.[courseId]) ? value.done[courseId].slice(0, 500) : [],
            updatedAt: firestoreSdk.serverTimestamp(),
          }, { merge: true });
        }
        await batch.commit();
      },
      async loadSharedState() {
        if (cachedIdentity?.role !== "admin") return null;
        await ensureAdminSession();
        const { db, firestoreSdk } = await services();
        const snapshot = await firestoreSdk.getDoc(firestoreSdk.doc(db, "marketplaceAdmin", "shared"));
        return snapshot.exists() ? snapshot.data() : null;
      },
      async loadPublicCatalog() {
        const { db, firestoreSdk } = await services();
        const [catalogSnap, bumpSnap] = await Promise.all([
          firestoreSdk.getDocs(firestoreSdk.collection(db, "catalog")),
          firestoreSdk.getDoc(firestoreSdk.doc(db, "products", "order-bump")).catch(() => null),
        ]);
        const catalog = catalogSnap.docs.map((item) => ({ id: item.id, ...item.data() })).filter((item) => item.published === true);
        const bump = bumpSnap && bumpSnap.exists() && bumpSnap.data()?.active === true ? bumpSnap.data() : null;
        return { catalog, bump };
      },
      async validateCheckoutCoupon(input) {
        const { functions, functionsSdk } = await services();
        const result = await functionsSdk.httpsCallable(functions, "validateCheckoutCoupon")({
          code: cleanText(input?.code, 40),
          courseId: cleanText(input?.courseId, 40),
          courseTitle: cleanText(input?.courseTitle, 160),
        });
        return result.data;
      },
      async chatAiTutor(input) {
        const { functions, functionsSdk } = await services();
        const result = await functionsSdk.httpsCallable(functions, "chatAiTutor")({
          message: cleanText(input?.message, 1200),
          courseId: cleanText(input?.courseId, 40),
          courseTitle: cleanText(input?.courseTitle, 160),
          lessonTitle: cleanText(input?.lessonTitle, 180),
          history: Array.isArray(input?.history) ? input.history.slice(-10) : [],
        });
        return result.data;
      },
      async grantCourseAccessAdmin(input) {
        await ensureAdminSession();
        const { functions, functionsSdk } = await services();
        return (await functionsSdk.httpsCallable(functions, "grantCourseAccessAdmin")({ ticketId: cleanText(input.ticketId, 80), courseId: String(input.courseId) })).data;
      },
      async createConsultancyRequest(input) {
        const { functions, functionsSdk } = await services();
        return (await functionsSdk.httpsCallable(functions, "createConsultancyRequest")({
          expertId: cleanText(input?.expertId, 80), expertName: cleanText(input?.expertName, 140),
          scenario: cleanText(input?.scenario, 2000), goal: cleanText(input?.goal, 400), budget: cleanText(input?.budget, 80),
        })).data;
      },
      async listConsultancyRequests() {
        const { functions, functionsSdk } = await services();
        return (await functionsSdk.httpsCallable(functions, "listConsultancyRequests")({})).data || [];
      },
      async updateConsultancyRequest(input) {
        await ensureAdminSession();
        const { functions, functionsSdk } = await services();
        return (await functionsSdk.httpsCallable(functions, "updateConsultancyRequest")({
          requestId: cleanText(input?.requestId, 128), status: cleanText(input?.status, 40), proposal: cleanText(input?.proposal, 2000),
        })).data;
      },
      async submitCreatorExpert(input) {
        const { functions, functionsSdk } = await services();
        return (await functionsSdk.httpsCallable(functions, "submitCreatorExpert")({
          name: cleanText(input?.name, 120), headline: cleanText(input?.headline, 240), category: cleanText(input?.category, 80),
          instructions: cleanText(input?.instructions, 3000), courseId: cleanText(input?.courseId, 40),
          monthlyPrice: Number(input?.monthlyPrice) || 0, oneTimePrice: Number(input?.oneTimePrice) || 0,
        })).data;
      },
      async listCreatorExperts() {
        const { functions, functionsSdk } = await services();
        return (await functionsSdk.httpsCallable(functions, "listCreatorExperts")({})).data || [];
      },
      async createExpertReview(input) { const { functions, functionsSdk } = await services(); return (await functionsSdk.httpsCallable(functions, "createExpertReview")({ expertId: cleanText(input?.expertId, 80), rating: Number(input?.rating) || 5, comment: cleanText(input?.comment, 1000) })).data; },
      async listExpertReviews(expertId = "") { const { functions, functionsSdk } = await services(); return (await functionsSdk.httpsCallable(functions, "listExpertReviews")({ expertId: cleanText(expertId, 80) })).data || []; },
      async reviewCreatorExpert(input) {
        await ensureAdminSession();
        const { functions, functionsSdk } = await services();
        return (await functionsSdk.httpsCallable(functions, "reviewCreatorExpert")({
          submissionId: cleanText(input?.submissionId, 128), status: cleanText(input?.status, 30), note: cleanText(input?.note, 1000),
        })).data;
      },
      async loadSubscriptionPlans() {
        const { db, firestoreSdk } = await services();
        const snapshot = await firestoreSdk.getDocs(firestoreSdk.collection(db, "subscriptionPlans"));
        return snapshot.docs.map(item => ({ id: item.id, ...item.data() })).filter(plan => plan.active === true);
      },
      async saveSharedState(value) {
        await ensureAdminSession({ recent: true });
        const { functions, functionsSdk } = await services();
        await functionsSdk.httpsCallable(functions, "saveMarketplaceAdminState")({ state: value });
      },
      async processPayment(input) {
        const { functions, functionsSdk } = await services();
        const callable = functionsSdk.httpsCallable(functions, "processMarketplacePayment");
        const result = await callable({
          attemptId: cleanText(input.attemptId, 80),
          courseId: String(input.courseId),
          expertId: cleanText(input.expertId, 80),
          productType: ["course", "expert", "bundle"].includes(input.productType) ? input.productType : "course",
          coupon: cleanText(input.coupon, 40),
          includeBump: input.includeBump === true,
          formData: input.formData,
        });
        return result.data;
      },
      async processSubscription(input) {
        const planId = cleanText(input?.planId, 20);
        if (!["essential", "professional", "corporate", "elite"].includes(planId)) throw new Error("Plano de assinatura inválido.");
        const { functions, functionsSdk } = await services();
        const token = cleanText(input?.formData?.token, 600);
        const paymentMethodId = cleanText(input?.formData?.payment_method_id, 40);
        if (!token || !/^[a-z0-9_-]{2,40}$/i.test(paymentMethodId)) throw new Error("Dados do cartão incompletos.");
        const callable = functionsSdk.httpsCallable(functions, "processMarketplaceSubscription");
        const result = await callable({ attemptId: cleanText(input?.attemptId, 80), planId, cardToken: token, paymentMethodId });
        const data = result?.data || {};
        return {
          subscriptionId: cleanText(data.subscriptionId, 80),
          planId,
          status: data.status === "active" ? "active" : "pending",
          currentPeriodEnd: cleanText(data.currentPeriodEnd, 40),
        };
      },
      async processMiniExpertSubscription(input) {
        const { functions, functionsSdk } = await services();
        const cardToken = cleanText(input?.formData?.token || input?.cardToken, 600);
        const paymentMethodId = cleanText(input?.formData?.payment_method_id || input?.paymentMethodId, 40);
        if (!cardToken || !/^[a-z0-9_-]{2,40}$/i.test(paymentMethodId)) throw new Error("Dados do cartão incompletos.");
        const callable = functionsSdk.httpsCallable(functions, "processMiniExpertSubscription");
        const result = await callable({
          attemptId: cleanText(input?.attemptId, 80),
          planId: cleanText(input?.planId, 30),
          cardToken,
          paymentMethodId,
        });
        return result.data;
      },
      async cancelMiniExpertSubscription() {
        const { functions, functionsSdk } = await services();
        const result = await functionsSdk.httpsCallable(functions, "cancelMiniExpertSubscription")({});
        return { status: result?.data?.status === "cancelled" ? "cancelled" : "pending" };
      },
      async cancelSubscription() {
        const { functions, functionsSdk } = await services();
        const callable = functionsSdk.httpsCallable(functions, "cancelMarketplaceSubscription");
        const result = await callable({});
        return { status: result?.data?.status === "cancelled" ? "cancelled" : "pending" };
      },
      async loadMentorWorkspace() {
        const firebaseUser = await currentUser();
        const { db, firestoreSdk } = await services();
        const userRef = firestoreSdk.doc(db, "users", firebaseUser.uid);
        const [messages, requests] = await Promise.all([
          firestoreSdk.getDocs(firestoreSdk.collection(userRef, "mentorMessages")),
          firestoreSdk.getDocs(firestoreSdk.collection(userRef, "mentorRequests")),
        ]);
        return {
          messages: messages.docs.map((item) => ({ id: item.id, ...item.data(), createdAt: item.data().createdAt?.toDate?.().toISOString?.() || "" })).slice(-100),
          requests: requests.docs.map((item) => ({ id: item.id, ...item.data(), createdAt: item.data().createdAt?.toDate?.().toISOString?.() || "" })).slice(-30),
        };
      },
      async createMentorMessage(input) {
        const text = cleanText(input?.text, 1200);
        if (!text) throw new Error("Escreva uma mensagem para o mentor.");
        const { functions, functionsSdk } = await services();
        const result = await functionsSdk.httpsCallable(functions, "createMentorMessage")({ courseId: String(input.courseId), text });
        return result.data;
      },
      async createMentorRequest(input) {
        const { functions, functionsSdk } = await services();
        const result = await functionsSdk.httpsCallable(functions, "createMentorRequest")({ courseId: String(input.courseId), date: cleanText(input.date, 10), period: cleanText(input.period, 10), topic: cleanText(input.topic, 280) });
        return result.data;
      },
      async createSupportTicket(input) { const { functions, functionsSdk } = await services(); const result = await functionsSdk.httpsCallable(functions, "createSupportTicket")({ category: cleanText(input.category, 30), subject: cleanText(input.subject, 160), description: cleanText(input.description, 4000), orderId: cleanText(input.orderId, 80), productId: cleanText(input.productId, 80), subscriptionId: cleanText(input.subscriptionId, 80), priority: cleanText(input.priority, 12) }); return result.data; },
      async listSupportTickets() { const { functions, functionsSdk } = await services(); return (await functionsSdk.httpsCallable(functions, "listSupportTickets")({})).data || []; },
      async getSupportTicket(ticketId) { const { functions, functionsSdk } = await services(); return (await functionsSdk.httpsCallable(functions, "getSupportTicket")({ ticketId: cleanText(ticketId, 80) })).data; },
      async addSupportMessage(input) { const { functions, functionsSdk } = await services(); return (await functionsSdk.httpsCallable(functions, "addSupportMessage")({ ticketId: cleanText(input.ticketId, 80), body: cleanText(input.body, 4000), internal: input.internal === true })).data; },
      async requestHumanHandoff(input) { const { functions, functionsSdk } = await services(); return (await functionsSdk.httpsCallable(functions, "requestHumanHandoff")({ ticketId: cleanText(input.ticketId, 80), summary: cleanText(input.summary, 2000) })).data; },
      async careAgentMessage(input) { const { functions, functionsSdk } = await services(); return (await functionsSdk.httpsCallable(functions, "careAgentMessage")({ ticketId: cleanText(input.ticketId, 80), message: cleanText(input.message, 2000) })).data; },
      async getCustomerOrders() { const { functions, functionsSdk } = await services(); return (await functionsSdk.httpsCallable(functions, "getCustomerOrders")({})).data || []; },
      async getCustomerSubscriptions() { const { functions, functionsSdk } = await services(); return (await functionsSdk.httpsCallable(functions, "getCustomerSubscriptions")({})).data || []; },
      async getPaymentStatus(orderId) { const { functions, functionsSdk } = await services(); return (await functionsSdk.httpsCallable(functions, "getPaymentStatus")({ orderId: cleanText(orderId, 80) })).data; },
      async getProductAccess(productId) { const { functions, functionsSdk } = await services(); return (await functionsSdk.httpsCallable(functions, "getProductAccess")({ productId: cleanText(productId, 80) })).data; },
      async createRefundRequest(input) { const { functions, functionsSdk } = await services(); return (await functionsSdk.httpsCallable(functions, "createRefundRequest")({ orderId: cleanText(input.orderId, 80), reason: cleanText(input.reason, 120), description: cleanText(input.description, 2000) })).data; },
      async listRefundRequests() { const { functions, functionsSdk } = await services(); return (await functionsSdk.httpsCallable(functions, "listRefundRequests")({})).data || []; },
      async authorizeSupportUpload(ticketId) { const { functions, functionsSdk } = await services(); return (await functionsSdk.httpsCallable(functions, "authorizeSupportUpload")({ ticketId: cleanText(ticketId, 80) })).data; },
      async uploadSupportAttachment(ticketId, file) { const allowed = ["application/pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "text/plain", "text/csv", "image/png", "image/jpeg", "image/webp"]; if (!file || file.size <= 0 || file.size > 10 * 1024 * 1024 || !allowed.includes(file.type)) throw new Error("Use PDF, DOCX, TXT, CSV, PNG, JPG ou WEBP de até 10 MB."); const authResult = await this.authorizeSupportUpload(ticketId), safeName = String(file.name || "anexo").replace(/[^A-Za-z0-9._-]/g, "_").slice(0, 120), { storage, storageSdk } = await services(), path = `quarantine/support/${ticketId}/${cachedIdentity.id}/${authResult.uploadId}_${safeName}`; await storageSdk.uploadBytes(storageSdk.ref(storage, path), file, { contentType: file.type, customMetadata: { uploadedBy: cachedIdentity.id, uploadId: authResult.uploadId, targetType: "support", targetScope: "private", resourceId: ticketId, originalName: safeName, scanStatus: "pending" } }); return { uploadId: authResult.uploadId, name: safeName, scanStatus: "pending" }; },
      async listMentorRequestsAdmin() { await ensureAdminSession(); const { functions, functionsSdk } = await services(); return (await functionsSdk.httpsCallable(functions, "listMentorRequestsAdmin")({})).data || []; },
      async updateMentorRequestAdmin(input) { await ensureAdminSession(); const { functions, functionsSdk } = await services(); return (await functionsSdk.httpsCallable(functions, "updateMentorRequestAdmin")({ uid: cleanText(input.uid, 128), requestId: cleanText(input.requestId, 128), status: cleanText(input.status, 20) })).data; },
      async listMentorMessagesAdmin() { await ensureAdminSession(); const { functions, functionsSdk } = await services(); return (await functionsSdk.httpsCallable(functions, "listMentorMessagesAdmin")({})).data || []; },
      async authorizeCourseVideoUpload(courseId, scope = "protected") { await ensureAdminSession({ recent: true }); const { functions, functionsSdk } = await services(); return (await functionsSdk.httpsCallable(functions, "authorizeCourseVideoUpload")({ courseId: String(courseId), scope: scope === "public" ? "public" : "protected" })).data; },
      async uploadCourseVideo(courseId, file, scope = "protected") { if (!file || file.size <= 0 || file.size > 100 * 1024 * 1024 || !String(file.type || "").startsWith("video/")) throw new Error("Envie um arquivo de vídeo de até 100 MB."); const authResult = await this.authorizeCourseVideoUpload(courseId, scope), safeName = String(file.name || "aula.mp4").replace(/[^A-Za-z0-9._-]/g, "_").slice(0, 120), { storage, storageSdk } = await services(), path = `quarantine/courses/${courseId}/${cachedIdentity.id}/${authResult.uploadId}_${safeName}`; await storageSdk.uploadBytes(storageSdk.ref(storage, path), file, { contentType: file.type, customMetadata: { uploadedBy: cachedIdentity.id, uploadId: authResult.uploadId, targetType: "course", targetScope: authResult.targetScope, resourceId: String(courseId), originalName: safeName, scanStatus: "pending" } }); return { uploadId: authResult.uploadId, fn: safeName, sz: file.size, url: `storage://courses/${courseId}/${authResult.targetScope}/${authResult.uploadId}_${safeName}`, scanStatus: "pending" }; },
      async getCourseVideoUrl(courseId, storagePath) { const { functions, functionsSdk } = await services(); return (await functionsSdk.httpsCallable(functions, "getCourseVideoUrl")({ courseId: String(courseId), storagePath: cleanText(storagePath, 300) })).data; },
      async authorizeMentorUpload(courseId) { const { functions, functionsSdk } = await services(); return (await functionsSdk.httpsCallable(functions, "authorizeMentorUpload")({ courseId: String(courseId) })).data; },
      async uploadMentorAttachment(courseId, file) { const allowed = ["application/pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "text/plain", "text/csv", "image/png", "image/jpeg", "image/webp"]; if (!file || file.size <= 0 || file.size > 10 * 1024 * 1024 || !allowed.includes(file.type)) throw new Error("Use PDF, DOCX, TXT, CSV, PNG, JPG ou WEBP de até 10 MB."); const authResult = await this.authorizeMentorUpload(courseId), safeName = String(file.name || "anexo").replace(/[^A-Za-z0-9._-]/g, "_").slice(0, 120), { storage, storageSdk } = await services(), path = `quarantine/mentor/${courseId}/${cachedIdentity.id}/${authResult.uploadId}_${safeName}`; await storageSdk.uploadBytes(storageSdk.ref(storage, path), file, { contentType: file.type, customMetadata: { uploadedBy: cachedIdentity.id, uploadId: authResult.uploadId, targetType: "mentor", targetScope: "private", resourceId: String(courseId), originalName: safeName, scanStatus: "pending" } }); return { uploadId: authResult.uploadId, name: safeName, size: file.size, type: file.type, scanStatus: "pending" }; },
      async replyMentorMessageAdmin(input) { await ensureAdminSession(); const { functions, functionsSdk } = await services(); return (await functionsSdk.httpsCallable(functions, "replyMentorMessageAdmin")({ uid: cleanText(input.uid, 128), courseId: String(input.courseId), text: cleanText(input.text, 1200), attachments: Array.isArray(input.attachments) ? input.attachments : [] })).data; },
      async updateSupportTicketAdmin(input) { await ensureAdminSession(); const { functions, functionsSdk } = await services(); const payload = { ticketId: cleanText(input.ticketId, 80) }; if (input.status !== undefined) payload.status = cleanText(input.status, 30); if (input.assignedTo !== undefined) payload.assignedTo = cleanText(input.assignedTo, 80); return (await functionsSdk.httpsCallable(functions, "updateSupportTicketAdmin")(payload)).data; },
      async loadAdminSupportQueue() { await ensureAdminSession(); const { functions, functionsSdk } = await services(); return (await functionsSdk.httpsCallable(functions, "listSupportTickets")({})).data || []; },
      async decideRefundRequest(input) { await ensureAdminSession({ recent: true }); const { functions, functionsSdk } = await services(); return (await functionsSdk.httpsCallable(functions, "decideRefundRequest")({ refundId: cleanText(input.refundId, 80), status: cleanText(input.status, 30), note: cleanText(input.note, 2000) })).data; },
      async executeRefundRequest(refundId) { await ensureAdminSession({ recent: true }); const { functions, functionsSdk } = await services(); return (await functionsSdk.httpsCallable(functions, "executeRefundRequest")({ refundId: cleanText(refundId, 80) })).data; },
      async loadMiniExperts() {
        const { db, firestoreSdk } = await services();
        const source = cachedIdentity?.role === "admin"
          ? firestoreSdk.collection(db, "miniExperts")
          : firestoreSdk.query(firestoreSdk.collection(db, "miniExperts"), firestoreSdk.where("status", "==", "published"));
        const snapshot = await firestoreSdk.getDocs(source);
        return snapshot.docs.map((item) => ({ id: item.id, ...item.data() })).filter((item) => item.status === "published" || cachedIdentity?.role === "admin");
      },
      async loadExpertWorkspace() {
        const firebaseUser = await currentUser();
        const { db, firestoreSdk } = await services();
        const userRef = firestoreSdk.doc(db, "users", firebaseUser.uid);
        const [entitlements, conversations, progress, miniSub] = await Promise.all([
          firestoreSdk.getDocs(firestoreSdk.collection(userRef, "expertEntitlements")),
          firestoreSdk.getDocs(firestoreSdk.collection(userRef, "expertConversations")),
          firestoreSdk.getDocs(firestoreSdk.collection(userRef, "expertProgress")),
          firestoreSdk.getDoc(firestoreSdk.doc(userRef, "subscriptions", "mini-experts")).catch(() => null),
        ]);
        return {
          entitlements: entitlements.docs.map((item) => ({ id: item.id, ...item.data() })),
          conversations: conversations.docs.map((item) => ({ id: item.id, ...item.data(), createdAt: item.data().createdAt?.toDate?.().toISOString?.() || "" })).sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt))).slice(-300),
          progress: progress.docs.map((item) => ({ id: item.id, ...item.data() })),
          subscription: miniSub && miniSub.exists() ? { id: miniSub.id, ...miniSub.data(), currentPeriodEnd: miniSub.data().currentPeriodEnd || "" } : null,
        };
      },
      async chatMiniExpert(input) {
        const { functions, functionsSdk } = await services();
        const callable = functionsSdk.httpsCallable(functions, "chatMiniExpert");
        const result = await callable({ expertId: cleanText(input?.expertId, 80), message: cleanText(input?.message, 1200) });
        return result.data;
      },
      async saveMiniExpertProgress(input) {
        const { functions, functionsSdk } = await services();
        const callable = functionsSdk.httpsCallable(functions, "saveMiniExpertProgress");
        const result = await callable({ expertId: cleanText(input?.expertId, 80), goal: cleanText(input?.goal, 300), tasks: Array.isArray(input?.tasks) ? input.tasks.slice(0, 12) : [] });
        return result.data;
      },
      async loadAdminMiniExperts() {
        await ensureAdminSession();
        const { db, firestoreSdk } = await services(), roots = await firestoreSdk.getDocs(firestoreSdk.collection(db, "miniExperts"));
        return Promise.all(roots.docs.map(async (root) => {
          const [draft, versions, training] = await Promise.all([
            firestoreSdk.getDoc(firestoreSdk.doc(root.ref, "private", "draft")),
            firestoreSdk.getDocs(firestoreSdk.collection(root.ref, "versions")),
            firestoreSdk.getDocs(firestoreSdk.collection(root.ref, "trainingMessages")),
          ]);
          return { id: root.id, ...root.data(), draft: draft.exists() ? draft.data() : null, versions: versions.docs.map((item) => ({ id: item.id, ...item.data() })).sort((a, b) => String(b.id).localeCompare(String(a.id))), training: training.docs.map((item) => ({ id: item.id, ...item.data() })).slice(-100) };
        }));
      },
      async saveMiniExpertDraft(input) {
        await ensureAdminSession({ recent: true });
        const id = cleanText(input?.id, 80);
        if (!/^[A-Za-z0-9_-]{1,80}$/.test(id)) throw new Error("Identificador inválido.");
        const { functions, functionsSdk } = await services();
        const result = await functionsSdk.httpsCallable(functions, "saveMiniExpertDraftAdmin")({ expertId: id, draft: input.draft || {} });
        return { id, ...result.data };
      },
      async addExpertTrainingMessage(expertId, message) {
        await ensureAdminSession({ recent: true });
        const { functions, functionsSdk } = await services();
        const result = await functionsSdk.httpsCallable(functions, "addMiniExpertTrainingMessage")({ expertId: cleanText(expertId, 80), role: message?.role === "assistant" ? "assistant" : "admin", text: cleanText(message?.text, 4000) });
        return result.data;
      },
      async publishMiniExpert(expertId) {
        await ensureAdminSession({ recent: true });
        const { functions, functionsSdk } = await services();
        const result = await functionsSdk.httpsCallable(functions, "publishMiniExpert")({ expertId: cleanText(expertId, 80) });
        return result.data;
      },
      async restoreMiniExpertVersion(expertId, versionId) {
        await ensureAdminSession({ recent: true });
        const { functions, functionsSdk } = await services();
        const result = await functionsSdk.httpsCallable(functions, "restoreMiniExpertVersion")({ expertId: cleanText(expertId, 80), versionId: cleanText(versionId, 80) });
        return result.data;
      },
      async previewMiniExpert(expertId, message) {
        await ensureAdminSession();
        const { functions, functionsSdk } = await services();
        const result = await functionsSdk.httpsCallable(functions, "previewMiniExpert")({ expertId: cleanText(expertId, 80), message: cleanText(message, 1200) });
        return result.data;
      },
      async uploadMiniExpertMaterial(expertId, file) {
        await ensureAdminSession({ recent: true });
        const allowed = ["application/pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "text/plain", "text/csv", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "image/png", "image/jpeg", "image/webp"];
        if (!file || file.size <= 0 || file.size > 20 * 1024 * 1024 || !allowed.includes(file.type)) throw new Error("Use PDF, DOCX, TXT, CSV, XLSX, PNG, JPG ou WEBP de até 20 MB.");
        const { functions, functionsSdk, storage, storageSdk } = await services();
        const authResult = await functionsSdk.httpsCallable(functions, "authorizeMiniExpertUpload")({ expertId: cleanText(expertId, 80) });
        const materialId = cleanText(authResult?.data?.uploadId, 80);
        if (!materialId) throw new Error("Não foi possível autorizar o upload.");
        const safeName = String(file.name || "material").replace(/[^A-Za-z0-9._-]/g, "_").slice(0, 120);
        const id = cleanText(expertId, 80), quarantinePath = `quarantine/mini-experts/${id}/${cachedIdentity.id}/${materialId}_${safeName}`;
        const finalPath = `mini-experts/${id}/materials/${materialId}_${safeName}`;
        await storageSdk.uploadBytes(storageSdk.ref(storage, quarantinePath), file, {
          contentType: file.type,
          customMetadata: {
            uploadedBy: cachedIdentity.id,
            uploadId: materialId,
            targetType: "mini-expert",
            targetScope: "private",
            resourceId: id,
            originalName: safeName,
            scanStatus: "pending",
          },
        });
        return { id: materialId, name: cleanText(file.name, 180), path: finalPath, contentType: file.type, size: file.size, scanStatus: "pending" };
      },
    };
  }

  window.VantMarketplaceFirebase = { createAdapter, SDK_VERSION };
}());
