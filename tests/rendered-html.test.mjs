import assert from "node:assert/strict";
import test from "node:test";

async function render() {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request("http://localhost/", {
      headers: { accept: "text/html" },
    }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );
}

test("renders Platform and Academy as separate areas of the home page", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  const home = html.indexOf('class="institutional-content"');
  const intro = html.indexOf('<section id="platform-apresentacao"', home);
  const academy = html.indexOf('academy-page-embedded', home);
  const platform = html.indexOf('<section id="platform"', academy);
  assert.ok(home >= 0 && intro > home && academy > intro && platform > academy);
  const introSection = html.slice(intro).split("</section>", 1)[0];
  assert.match(introSection, /vant-platform-dashboard\.jpg/);
  assert.match(introSection, /href="#platform">Conheça a VANT Platform/);
  assert.match(html, /href="#academy-inicio"/);
  assert.match(html, /href="#platform"/);

  const navigation = html.slice(platform).match(
    /<nav[^>]*aria-label="Seções da VANT Platform"[^>]*>[\s\S]*?<\/nav>/,
  )?.[0];
  assert.ok(navigation);
  for (const id of ["platform", "platform-problema", "platform-demo", "platform-modulos", "platform-execucao", "platform-integracoes"]) {
    assert.ok(navigation.includes('href="#' + id + '"'));
    assert.equal(html.split('id="' + id + '"').length - 1, 1);
  }
});

test("renders the six approved modules inside the Platform area", async () => {
  const html = await (await render()).text();
  const modules = html.match(/<section id="platform-modulos"[\s\S]*?<\/section>/)?.[0];
  assert.ok(modules);
  for (const title of ["CRM &amp; Pipeline", "WhatsApp Relationship Inbox", "Lead Intelligence", "AI Agents", "Revenue Intelligence", "Automation Engine"]) {
    assert.ok(modules.includes("<h4>" + title + "</h4>"));
  }
  assert.equal(modules.split("Exemplo ilustrativo:").length - 1, 6);
});
