export const marketplaceDomains = Object.freeze({
  authentication: { owner: "domains/security.js", responsibility: "identity, MFA, revocation and operation limits" },
  catalog: { owner: "index.js", responsibility: "published courses, products and pricing reads" },
  enrollment: { owner: "index.js", responsibility: "entitlements, access checks and progress" },
  payments: { owner: "domains/payments.js", responsibility: "price policy, checkout state and provider contracts" },
  subscriptions: { owner: "index.js", responsibility: "plans, recurring access and cancellation" },
  miniExperts: { owner: "index.js", responsibility: "drafts, versions, approved knowledge and isolated chats" },
  administration: { owner: "index.js", responsibility: "MFA-protected administrative commands" },
  storage: { owner: "domains/storage.js", responsibility: "quarantine, inspection and promotion policy" },
  automations: { owner: "domains/automations.js", responsibility: "scheduled notifications and idempotent events" },
  support: { owner: "domains/support.js", responsibility: "tickets, human handoff, financial care and controlled AI context" },
  audit: { owner: "domains/audit.js", responsibility: "central immutable operational and security events" },
});
