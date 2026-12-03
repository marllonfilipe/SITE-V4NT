(function () {
  "use strict";

  const injected = window.__VANT_MARKETPLACE_CONFIG__ || {};
  const defaults = {
    provider: "local",
    namespace: "vant.marketplace.v3",
    localAdminEmails: [],
    demoAccounts: [{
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
  window.__VANT_MARKETPLACE_CONFIG__ = {
    ...defaults,
    ...injected,
    firebase: { ...defaults.firebase, ...(injected.firebase || {}) },
    google: { ...defaults.google, ...(injected.google || {}) },
    functions: { ...defaults.functions, ...(injected.functions || {}) },
    appCheck: { ...defaults.appCheck, ...(injected.appCheck || {}) },
    payments: { ...defaults.payments, ...(injected.payments || {}), mercadoPago: { ...defaults.payments.mercadoPago, ...(injected.payments?.mercadoPago || {}) } },
  };
}());
