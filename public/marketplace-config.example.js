// Copy this object into a runtime-only configuration file or inject it before
// marketplace-data.js. Do not commit environment-specific configuration,
// service-account credentials or administrator lists.
window.__VANT_MARKETPLACE_CONFIG__ = {
  provider: "firebase",
  namespace: "vant.marketplace.v2",
  localAdminEmails: [],
  google: { enabled: true, useRedirect: false },
  firebase: {
    apiKey: "",
    authDomain: "",
    projectId: "",
    storageBucket: "",
    messagingSenderId: "",
    appId: "",
  },
};
