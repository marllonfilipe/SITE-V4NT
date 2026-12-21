import fs from "node:fs";
const policy = JSON.parse(fs.readFileSync("ops/backup/continuity-policy.json", "utf8"));
for (const key of ["firestore", "storage", "payments", "restoreOrder", "incidentProcedure", "verification"]) if (!policy[key]) throw new Error(`Política de continuidade sem ${key}`);
for (const area of ["firestore", "storage"]) {
  const value = policy[area];
  if (!Number.isInteger(value.retentionDays) || value.retentionDays < 7) throw new Error(`${area}.retentionDays inválido`);
  if (!Number.isInteger(value.rpoMinutes) || value.rpoMinutes <= 0) throw new Error(`${area}.rpoMinutes inválido`);
  if (!Number.isInteger(value.rtoMinutes) || value.rtoMinutes <= value.rpoMinutes) throw new Error(`${area}.rtoMinutes inválido`);
}
if (policy.restoreOrder.length < 5 || policy.incidentProcedure.length < 5) throw new Error("Runbook de recuperação incompleto");
if (!policy.verification.requiredArtifacts.includes("restoreEvidence")) throw new Error("Evidência de restore não definida");
console.log("Política de backup, recuperação e continuidade validada; execução externa não simulada.");
