import assert from "node:assert/strict";
import { readdir, readFile, stat } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const fromRoot = (...parts) => resolve(root, ...parts);
const read = (...parts) => readFile(fromRoot(...parts), "utf8");

const marketplaceScripts = [
  "/marketplace/config/runtime-config.js",
  "/marketplace/intelligence/vant-intelligence.js",
  "/marketplace/integrations/firebase-adapter.js",
  "/marketplace/core/data.js",
  "/marketplace/integrations/payment.js",
  "/marketplace/core/catalog.js",
  "/marketplace/features/membership.js",
  "/marketplace/features/experience.js",
  "/marketplace/core/shell.js",
  "/marketplace/features/experts.js",
  "/marketplace/features/admin.js",
  "/marketplace/features/privacy.js",
  "/marketplace/features/experience-tracker.js",
  "/marketplace/features/experience-studio.js",
];

const academyImages = [
  "01_Hero_VANT_Academy.webp",
  "02_LinkedIn_Revenue_Mentoring.webp",
  "03_Vendas_e_Desenvolvimento_Comercial.webp",
  "04_LinkedIn_e_Prospeccao_B2B.webp",
  "05_Inteligencia_Artificial_Aplicada.webp",
  "06_Gestao_e_Processos.webp",
  "07_Nossa_Abordagem.webp",
  "08_Sobre_a_VANT_Academy.webp",
  "09_CTA_Final.webp",
];

async function requireFile(...parts) {
  const target = fromRoot(...parts);
  assert.equal((await stat(target)).isFile(), true, `Arquivo obrigatório ausente: ${parts.join("/")}`);
}

const html = await read("public", "marketplace.html");
const loadedScripts = [...html.matchAll(/<script\s+src="([^"?]+)(?:\?[^" ]*)?"[^>]*><\/script>/g)]
  .map((match) => match[1]);
assert.deepEqual(loadedScripts, marketplaceScripts, "A ordem ou os caminhos dos módulos do Marketplace mudaram");

for (const script of marketplaceScripts) {
  await requireFile("public", ...script.slice(1).split("/"));
}
for (const image of academyImages) {
  await requireFile("public", "images", "academy", image);
}

const publicRootFiles = await readdir(fromRoot("public"));
const misplacedModules = publicRootFiles.filter((name) =>
  /^marketplace-.*\.js$/.test(name) || name === "vant-intelligence.js",
);
assert.deepEqual(misplacedModules, [], `Módulos do Marketplace fora da pasta própria: ${misplacedModules.join(", ")}`);

const academyPaths = await read("app", "academy", "paths.ts");
assert.match(academyPaths, /academyEntry = "\/marketplace\.html"/, "Entrada estável do Marketplace foi alterada");

for (const appFile of ["app/page.tsx", "app/components/AcademyLanding.tsx"]) {
  const source = await read(...appFile.split("/"));
  assert.doesNotMatch(source, /https:\/\/v4nnt\.netlify\.app\/marketplace/, `${appFile} contorna o caminho centralizado`);
}

const netlify = await read("netlify.toml");
assert.match(netlify, /publish = "dist\/client"/);
assert.match(netlify, /for = "\/marketplace\.html"[\s\S]*?Cache-Control = "no-store"/);
assert.match(netlify, /for = "\/marketplace\/\*"[\s\S]*?Cache-Control = "no-store"/);

const firebase = JSON.parse(await read("firebase.json"));
assert.equal(firebase.functions?.source, "functions");
assert.equal(firebase.hosting?.public, "dist/client");
const firebaseHeaders = firebase.hosting?.headers || [];
assert.ok(firebaseHeaders.some((entry) => entry.source === "/marketplace.html"));
assert.ok(firebaseHeaders.some((entry) => entry.source === "/marketplace/**"));

for (const required of [
  ["functions", "index.js"],
  ["firestore.rules"],
  ["storage.rules"],
  ["firebase", "seed", "marketplace.json"],
]) {
  await requireFile(...required);
}

console.log(`Estrutura validada: ${marketplaceScripts.length} módulos, ${academyImages.length} imagens e contratos de deploy íntegros.`);
