import assert from "node:assert/strict";
import { webcrypto } from "node:crypto";
import { readFile } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";

const marketplacePath = new URL("../public/marketplace.html", import.meta.url);
const dataAdapterPath = new URL("../public/marketplace-data.js", import.meta.url);

async function source() {
  return readFile(marketplacePath, "utf8");
}

test("keeps every marketplace script syntactically valid", async () => {
  const html = await source();
  const scripts = html
    .split("<script>")
    .slice(1)
    .map((part) => part.split("</script>", 1)[0]);

  assert.equal(scripts.length, 4);
  scripts.forEach((script, index) => {
    assert.doesNotThrow(() => new vm.Script(script, { filename: `marketplace-${index + 1}.js` }));
  });

  const adapter = await readFile(dataAdapterPath, "utf8");
  assert.doesNotThrow(() => new vm.Script(adapter, { filename: "marketplace-data.js" }));
});

test("uses isolated accounts without shipping login fixtures", async () => {
  const html = await source();
  const adapter = await readFile(dataAdapterPath, "utf8");

  for (const fixture of [
    "demo@vant.com.br",
    "vant2026",
    "admin@growtht3ck.com",
    "admin2026",
    'data-act="fill"',
    ">Preencher<",
  ]) {
    assert.ok(!html.includes(fixture), `login fixture leaked into marketplace: ${fixture}`);
  }

  assert.match(html, /marketplace-data\.js/);
  assert.match(html, /loadUserState/);
  assert.match(html, /saveSharedState/);
  assert.match(adapter, /PBKDF2/);
  assert.match(adapter, /iterations:\s*120000/);
  assert.match(adapter, /identity\.id/);
  assert.match(adapter, /VantMarketplaceFirebase/);
  assert.match(adapter, /signInWithGoogle/);
  assert.match(html, /Continuar com Google/);
});

test("local adapter keeps account records isolated and enforces admin role", async () => {
  const adapterSource = await readFile(dataAdapterPath, "utf8");
  const makeStorage = () => {
    const values = new Map();
    return {
      getItem: (key) => values.has(key) ? values.get(key) : null,
      setItem: (key, value) => values.set(key, String(value)),
      removeItem: (key) => values.delete(key),
    };
  };
  const context = {
    crypto: webcrypto,
    TextEncoder,
    Uint8Array,
    btoa: (value) => Buffer.from(value, "binary").toString("base64"),
    atob: (value) => Buffer.from(value, "base64").toString("binary"),
    localStorage: makeStorage(),
    sessionStorage: makeStorage(),
    console,
  };
  context.window = context;
  vm.runInNewContext(adapterSource, context, { filename: "marketplace-data.js" });
  const adapter = context.VantMarketplaceData.createAdapter({
    namespace: "marketplace.test",
    localAdminEmails: ["admin@example.test"],
  });

  await adapter.signUp({ name: "Conta A", email: "a@example.test", password: "senha-a" });
  await adapter.saveUserState({ own: [1] });
  await adapter.signOut();
  await adapter.signUp({ name: "Conta B", email: "b@example.test", password: "senha-b" });
  assert.equal(await adapter.loadUserState(), null);
  await adapter.saveUserState({ own: [2] });
  await adapter.signOut();
  await adapter.signIn({ email: "a@example.test", password: "senha-a" });
  assert.deepEqual(JSON.parse(JSON.stringify(await adapter.loadUserState())), { own: [1] });
  await adapter.signOut();
  await assert.rejects(
    adapter.signIn({ email: "b@example.test", password: "senha-b", requestedRole: "admin" }),
    /não possui permissão administrativa/,
  );
  const admin = await adapter.signUp({
    name: "Admin",
    email: "admin@example.test",
    password: "senha-admin",
  });
  assert.equal(admin.role, "admin");
});

test("covers the four Marketplace missions without claiming external homologation", async () => {
  const html = await source();

  for (const contract of [
    "CHECKOUT DEMO",
    "validCPF",
    "validCard",
    "Minha biblioteca",
    "Baixar certificado",
    "Automações",
    "SEM ENVIO EXTERNO",
    "Mentor IA",
    "ORIENTAÇÃO LOCAL",
    "saveState",
  ]) {
    assert.ok(html.includes(contract), `missing Marketplace contract: ${contract}`);
  }

  assert.match(html, /nenhum e-mail ou cobrança foi realizado/i);
  assert.doesNotMatch(html, /A aprovação é imediata|Enviamos o recibo|Enviamos um link de recuperação/i);
});

test("Academy product links into a real Marketplace detail route", async () => {
  const component = await readFile(
    new URL("../app/components/AcademyLanding.tsx", import.meta.url),
    "utf8",
  );
  const paths = await readFile(new URL("../app/academy/paths.ts", import.meta.url), "utf8");

  assert.match(paths, /academyEntry = "\/marketplace\.html"/);
  assert.match(component, /academyEntry}#mentoria=1/);
  assert.match(await source(), /#mentoria=\(\\d\+\)/);
});
