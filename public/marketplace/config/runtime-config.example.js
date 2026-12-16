// Copy this object into a runtime-only configuration file or inject it before
// marketplace/core/data.js. Do not commit environment-specific configuration,
// service-account credentials or administrator lists.
window.__VANT_MARKETPLACE_CONFIG__ = {
  provider: "firebase",
  namespace: "vant.marketplace.v3",
  localAdminEmails: [],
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
  appCheck: {
    enabled: true,
    provider: "enterprise",
    siteKey: "",
  },
  payments: {
    provider: "mercadoPago",
    mercadoPago: { publicKey: "" },
  },
};
