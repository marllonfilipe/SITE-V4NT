(function () {
  "use strict";

  const SDK_VERSION = "13.4.0";
  const sdk = (service) => import(`https://www.gstatic.com/firebasejs/${SDK_VERSION}/firebase-${service}.js`);
  const cleanText = (value, max = 200) => String(value || "").trim().slice(0, max);
  const safeJson = (value, fallback = null) => { try { return JSON.parse(value); } catch { return fallback; } };

  function createAdapter(firebaseConfig, appConfig = {}) {
    const namespace = appConfig.namespace || "vant.marketplace.v3";
    const sessionKey = `${namespace}:firebase-session`;
    let cachedIdentity = safeJson(sessionStorage.getItem(sessionKey));
    let servicePromise;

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

    async function identityFor(firebaseUser) {
      const { authSdk } = await services();
      const token = await authSdk.getIdTokenResult(firebaseUser, true);
      const identity = {
        id: firebaseUser.uid,
        email: firebaseUser.email || "",
        name: firebaseUser.displayName || firebaseUser.email?.split("@")[0] || "Aluno VANT",
        role: token.claims.admin === true ? "admin" : "aluno",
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
        const { auth, authSdk } = await services();
        const result = await authSdk.createUserWithEmailAndPassword(auth, String(email).trim(), password);
        await authSdk.updateProfile(result.user, { displayName: cleanText(name, 120) });
        await ensureProfile(result.user, name);
        return identityFor(result.user);
      },
      async signIn({ email, password, requestedRole = "aluno" }) {
        const { auth, authSdk } = await services();
        const result = await authSdk.signInWithEmailAndPassword(auth, String(email).trim(), password);
        await ensureProfile(result.user);
        return requireRole(await identityFor(result.user), requestedRole);
      },
      async signInWithGoogle({ requestedRole = "aluno" } = {}) {
        if (appConfig.google?.enabled === false) throw new Error("Login com Google desativado neste ambiente.");
        const { auth, authSdk } = await services();
        const provider = new authSdk.GoogleAuthProvider();
        provider.setCustomParameters({ prompt: "select_account" });
        const result = await authSdk.signInWithPopup(auth, provider);
        await ensureProfile(result.user);
        return requireRole(await identityFor(result.user), requestedRole);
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
        const { db, firestoreSdk } = await services();
        const snapshot = await firestoreSdk.getDoc(firestoreSdk.doc(db, "marketplaceAdmin", "shared"));
        return snapshot.exists() ? snapshot.data() : null;
      },
      async loadSubscriptionPlans() {
        const { db, firestoreSdk } = await services();
        const snapshot = await firestoreSdk.getDocs(firestoreSdk.collection(db, "subscriptionPlans"));
        return snapshot.docs.map(item => ({ id: item.id, ...item.data() })).filter(plan => plan.active === true);
      },
      async saveSharedState(value) {
        if (cachedIdentity?.role !== "admin") throw new Error("Permissão administrativa necessária.");
        const { db, firestoreSdk } = await services();
        const batch = firestoreSdk.writeBatch(db);
        batch.set(firestoreSdk.doc(db, "marketplaceAdmin", "shared"), {
          ...value,
          updatedAt: firestoreSdk.serverTimestamp(),
          updatedBy: cachedIdentity.id,
        }, { merge: true });
        for (const plan of Array.isArray(value?.subscriptionPlans) ? value.subscriptionPlans : []) {
          if (!["start", "pro", "business"].includes(plan.id)) continue;
          batch.set(firestoreSdk.doc(db, "subscriptionPlans", plan.id), {
            name: cleanText(plan.name, 60),
            price: Math.max(1, Math.min(100000, Number(plan.price) || 1)),
            courseIds: Array.isArray(plan.courseIds) ? [...new Set(plan.courseIds.map(String))].slice(0, 30) : [],
            liveCredits: Math.max(0, Math.min(20, Math.round(Number(plan.liveCredits) || 0))),
            description: cleanText(plan.description, 180),
            active: true,
            updatedAt: firestoreSdk.serverTimestamp(),
            updatedBy: cachedIdentity.id,
          }, { merge: true });
        }
        await batch.commit();
      },
      async processPayment(input) {
        const { functions, functionsSdk } = await services();
        const callable = functionsSdk.httpsCallable(functions, "processMarketplacePayment");
        const result = await callable({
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
        if (!["start", "pro", "business"].includes(planId)) throw new Error("Plano de assinatura inválido.");
        const { functions, functionsSdk } = await services();
        const token = cleanText(input?.formData?.token, 600);
        const paymentMethodId = cleanText(input?.formData?.payment_method_id, 40);
        if (!token || !/^[a-z0-9_-]{2,40}$/i.test(paymentMethodId)) throw new Error("Dados do cartão incompletos.");
        const callable = functionsSdk.httpsCallable(functions, "processMarketplaceSubscription");
        const result = await callable({ planId, cardToken: token, paymentMethodId });
        const data = result?.data || {};
        return {
          subscriptionId: cleanText(data.subscriptionId, 80),
          planId,
          status: data.status === "active" ? "active" : "pending",
          currentPeriodEnd: cleanText(data.currentPeriodEnd, 40),
        };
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
        const firebaseUser = await currentUser();
        const { db, firestoreSdk } = await services();
        const text = cleanText(input?.text, 1200);
        if (!text) throw new Error("Escreva uma mensagem para o mentor.");
        const ref = await firestoreSdk.addDoc(firestoreSdk.collection(db, "users", firebaseUser.uid, "mentorMessages"), {
          courseId: String(input.courseId), role: "student", text, createdAt: firestoreSdk.serverTimestamp(),
        });
        return { id: ref.id, courseId: Number(input.courseId), role: "student", text, createdAt: new Date().toISOString() };
      },
      async createMentorRequest(input) {
        const firebaseUser = await currentUser();
        const { db, firestoreSdk } = await services();
        const payload = { courseId: String(input.courseId), date: cleanText(input.date, 10), period: cleanText(input.period, 10), topic: cleanText(input.topic, 280), status: "requested", createdAt: firestoreSdk.serverTimestamp() };
        const ref = await firestoreSdk.addDoc(firestoreSdk.collection(db, "users", firebaseUser.uid, "mentorRequests"), payload);
        return { id: ref.id, ...payload, courseId: Number(input.courseId), createdAt: new Date().toISOString() };
      },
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
        const [entitlements, conversations, progress] = await Promise.all([
          firestoreSdk.getDocs(firestoreSdk.collection(userRef, "expertEntitlements")),
          firestoreSdk.getDocs(firestoreSdk.collection(userRef, "expertConversations")),
          firestoreSdk.getDocs(firestoreSdk.collection(userRef, "expertProgress")),
        ]);
        return {
          entitlements: entitlements.docs.map((item) => ({ id: item.id, ...item.data() })),
          conversations: conversations.docs.map((item) => ({ id: item.id, ...item.data(), createdAt: item.data().createdAt?.toDate?.().toISOString?.() || "" })).sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt))).slice(-300),
          progress: progress.docs.map((item) => ({ id: item.id, ...item.data() })),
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
        if (cachedIdentity?.role !== "admin") throw new Error("Permissão administrativa necessária.");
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
        if (cachedIdentity?.role !== "admin") throw new Error("Permissão administrativa necessária.");
        const id = cleanText(input?.id, 80);
        if (!/^[A-Za-z0-9_-]{1,80}$/.test(id)) throw new Error("Identificador inválido.");
        const { db, firestoreSdk } = await services(), root = firestoreSdk.doc(db, "miniExperts", id), draft = input.draft || {}, current = await firestoreSdk.getDoc(root);
        const batch = firestoreSdk.writeBatch(db);
        if (!current.exists()) batch.set(root, { expertId: id, name: cleanText(draft.name, 120), description: cleanText(draft.description, 600), courseId: String(draft.courseId || ""), status: "draft", updatedAt: firestoreSdk.serverTimestamp() });
        batch.set(firestoreSdk.doc(root, "private", "draft"), { ...draft, updatedAt: firestoreSdk.serverTimestamp(), updatedBy: cachedIdentity.id }, { merge: false });
        await batch.commit();
        return { id, ...draft, status: input.status || "draft" };
      },
      async addExpertTrainingMessage(expertId, message) {
        if (cachedIdentity?.role !== "admin") throw new Error("Permissão administrativa necessária.");
        const { db, firestoreSdk } = await services(), text = cleanText(message?.text, 4000);
        const ref = await firestoreSdk.addDoc(firestoreSdk.collection(db, "miniExperts", cleanText(expertId, 80), "trainingMessages"), { role: message?.role === "assistant" ? "assistant" : "admin", text, createdAt: firestoreSdk.serverTimestamp(), createdBy: cachedIdentity.id });
        return { id: ref.id, role: message?.role === "assistant" ? "assistant" : "admin", text };
      },
      async publishMiniExpert(expertId) {
        const { functions, functionsSdk } = await services();
        const result = await functionsSdk.httpsCallable(functions, "publishMiniExpert")({ expertId: cleanText(expertId, 80) });
        return result.data;
      },
      async restoreMiniExpertVersion(expertId, versionId) {
        const { functions, functionsSdk } = await services();
        const result = await functionsSdk.httpsCallable(functions, "restoreMiniExpertVersion")({ expertId: cleanText(expertId, 80), versionId: cleanText(versionId, 80) });
        return result.data;
      },
      async previewMiniExpert(expertId, message) {
        const { functions, functionsSdk } = await services();
        const result = await functionsSdk.httpsCallable(functions, "previewMiniExpert")({ expertId: cleanText(expertId, 80), message: cleanText(message, 1200) });
        return result.data;
      },
      async uploadMiniExpertMaterial(expertId, file) {
        if (cachedIdentity?.role !== "admin") throw new Error("Permissão administrativa necessária.");
        const allowed = ["application/pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "text/plain", "text/csv", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "image/png", "image/jpeg", "image/webp"];
        if (!file || file.size <= 0 || file.size > 20 * 1024 * 1024 || !allowed.includes(file.type)) throw new Error("Use PDF, DOCX, TXT, CSV, XLSX, PNG, JPG ou WEBP de até 20 MB.");
        const { storage, storageSdk } = await services(), materialId = crypto.randomUUID(), safeName = String(file.name || "material").replace(/[^A-Za-z0-9._-]/g, "_").slice(0, 120), path = `mini-experts/${cleanText(expertId, 80)}/materials/${materialId}_${safeName}`;
        await storageSdk.uploadBytes(storageSdk.ref(storage, path), file, { contentType: file.type, customMetadata: { expertId: cleanText(expertId, 80), uploadedBy: cachedIdentity.id } });
        return { id: materialId, name: cleanText(file.name, 180), path, contentType: file.type, size: file.size };
      },
    };
  }

  window.VantMarketplaceFirebase = { createAdapter, SDK_VERSION };
}());
