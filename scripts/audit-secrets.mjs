import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";

const tracked = execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" }).split("\0").filter(Boolean);
const candidates = tracked.filter((file) => /^(functions|public|app|worker|scripts)\//.test(file) || /^(firebase\.json|netlify\.toml|package\.json)$/.test(file));
const highRisk = [
  /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/i,
  /(?:ghp|github_pat|sk_live|rk_live|AKIA)[A-Za-z0-9_-]{12,}/,
  /(?:access[_-]?token|client[_-]?secret|private[_-]?key)\s*[:=]\s*["'][^"']{12,}["']/i,
];
const findings = [];
for (const file of candidates) {
  const source = await readFile(file, "utf8");
  for (const pattern of highRisk) if (pattern.test(source)) findings.push(`${file}: ${pattern}`);
}
assert.deepEqual(findings, [], `Possível segredo versionado encontrado:\n${findings.join("\n")}`);
console.log(`Auditoria de segredos aprovada: ${candidates.length} arquivos verificados.`);
