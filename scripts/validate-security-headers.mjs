import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const firebase = JSON.parse(await readFile(new URL("../firebase.json", import.meta.url), "utf8"));
const netlify = await readFile(new URL("../netlify.toml", import.meta.url), "utf8");
const required = [
  "default-src",
  "script-src",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
  "upgrade-insecure-requests",
];
const baselineHeaders = [
  "X-Content-Type-Options",
  "Strict-Transport-Security",
  "Referrer-Policy",
  "Permissions-Policy",
  "X-Frame-Options",
];

function assertPolicy(policy, source) {
  assert.ok(policy, `${source} precisa declarar Content-Security-Policy`);
  for (const directive of required) assert.match(policy, new RegExp(directive.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")), `${source}: diretiva ausente: ${directive}`);
  assert.doesNotMatch(policy, /script-src[^;]*unsafe-inline/i, `${source}: scripts inline não são permitidos`);
}

const firebaseWildcard = firebase.hosting?.headers?.find((entry) => entry.source === "**");
assertPolicy(firebaseWildcard?.headers?.find((entry) => entry.key === "Content-Security-Policy")?.value, "Firebase Hosting (**)");
assertPolicy(netlify.match(/Content-Security-Policy\s*=\s*"([^"]+)"/)?.[1], "Netlify (/*)");
for (const header of baselineHeaders) {
  assert.ok(firebaseWildcard?.headers?.some((entry) => entry.key === header), `Firebase Hosting: cabeçalho ausente: ${header}`);
  assert.match(netlify, new RegExp(`${header.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*=`), `Netlify: cabeçalho ausente: ${header}`);
}

for (const source of ["/marketplace.html", "/marketplace/**"]) {
  assert.ok(firebase.hosting?.headers?.some((entry) => entry.source === source), `Firebase não possui cabeçalho para ${source}`);
}
assert.match(netlify, /for\s*=\s*"\/marketplace\.html"/);

console.log("Headers de segurança validados: CSP global e Marketplace, HSTS e políticas de isolamento presentes.");
