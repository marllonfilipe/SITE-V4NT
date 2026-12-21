import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
const read = (file) => fs.readFileSync(file, "utf8");

test("auditoria central e backend-only", () => {
  const audit = read("functions/domains/audit.js"), rules = read("firestore.rules");
  for (const field of ["actorUid", "actorRole", "organizationId", "action", "resource", "result", "timestamp", "metadata"]) assert.match(audit, new RegExp(field));
  assert.match(audit, /REDACTED/);
  assert.match(rules, /match \/auditLogs\/{logId}/);
  assert.match(rules, /match \/operationalAlerts\/{alertId}/);
});

test("continuidade define RPO, RTO, retenção, restore e reconciliação", () => {
  const policy = JSON.parse(read("ops/backup/continuity-policy.json"));
  assert.ok(policy.firestore.retentionDays >= 7 && policy.firestore.rtoMinutes > policy.firestore.rpoMinutes);
  assert.ok(policy.storage.retentionDays >= 7);
  assert.ok(policy.restoreOrder.some((step) => step.includes("reconcile")));
  assert.ok(policy.verification.requiredArtifacts.includes("restoreEvidence"));
});

test("homologação cobre contratos críticos", () => {
  const index = read("functions/index.js"), rules = read("firestore.rules");
  assert.match(index, /transaction_amount: price\.totalCents \/ 100/);
  assert.match(index, /validProviderPayment/);
  assert.match(index, /checkoutAttemptDecision/);
  assert.match(index, /enforceOperationRate\(uid, "expert-message"/);
  assert.match(rules, /allow write: if false/);
  assert.match(read("docs/homologation-marketplace.md"), /avaliação independente/);
});
