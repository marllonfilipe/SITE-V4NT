(function () {
  "use strict";

  const injected = window.__VANT_MARKETPLACE_CONFIG__ || {};
  const localHost = typeof location === "undefined" || ["localhost", "127.0.0.1", "::1"].includes(location.hostname);
  const defaults = {
    provider: localHost ? "local" : "firebase",
    namespace: "vant.marketplace.v3",
    localAdminEmails: [],
    localAccounts: [{
      email: "marllonfilipe@t3ck.com.br",
      name: "Marllon Filipe",
      role: "aluno",
      salt: "8XN/HMNnXR/ID6w6Zl2VIQ==",
      passwordHash: "1SSQ3jFZg0xs3R1Ni4HvN2s5wlFKqIP4GmvipJIuCW4=",
    }],
    google: { enabled: true, useRedirect: false },
    firebase: {
      apiKey: "",
      authDomain: "",
      projectId: "",
      storageBucket: "",
      messagingSenderId: "",
      appId: "",
      useHostingInit: true,
    },
    functions: { region: "southamerica-east1" },
    appCheck: { enabled: false, provider: "enterprise", siteKey: "" },
    payments: { provider: "mercadoPago", mercadoPago: { publicKey: "" } },
  };
  const resolved = {
    ...defaults,
    ...injected,
    firebase: { ...defaults.firebase, ...(injected.firebase || {}) },
    google: { ...defaults.google, ...(injected.google || {}) },
    functions: { ...defaults.functions, ...(injected.functions || {}) },
    appCheck: { ...defaults.appCheck, ...(injected.appCheck || {}) },
    payments: { ...defaults.payments, ...(injected.payments || {}), mercadoPago: { ...defaults.payments.mercadoPago, ...(injected.payments?.mercadoPago || {}) } },
  };
  if (!localHost) {
    resolved.provider = "firebase";
    resolved.localAccounts = [];
    resolved.localAdminEmails = [];
  }
  window.__VANT_MARKETPLACE_CONFIG__ = resolved;
}());
