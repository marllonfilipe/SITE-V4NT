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
  assert.match(html.slice(platform, platform + 100), /\shidden(?:="")?\s/);
  assert.match(html, /href="#platform-apresentacao">VANT Platform/);
  const introSection = html.slice(intro).split("</section>", 1)[0];
  assert.match(introSection, /vant-platform-dashboard\.jpg/);
  assert.doesNotMatch(introSection, /href="#platform"/);
  assert.match(html, /href="#academy-inicio"/);
  assert.match(html, /href="#platform"/);

  const navigation = html.slice(platform).match(
    /<nav[^>]*aria-label="Seções da VANT Platform"[^>]*>[\s\S]*?<\/nav>/,
  )?.[0];
  assert.ok(navigation);
  for (const id of ["platform", "platform-problema", "platform-demo", "platform-modulos", "platform-execucao", "platform-integracoes", "platform-publico", "platform-planos", "platform-faq"]) {
    assert.ok(navigation.includes('href="#' + id + '"'));
    assert.equal(html.split('id="' + id + '"').length - 1, 1);
  }
});

test("renders the six approved modules inside the Platform area", async () => {
  const html = await (await render()).text();
  const modules = html.match(/<section id="platform-modulos"[\s\S]*?<\/section>/)?.[0];
  assert.ok(modules);
  for (const title of ["CRM e funil comercial", "Central de relacionamento pelo WhatsApp", "Inteligência de oportunidades", "Agentes de IA", "Inteligência de Receita", "Motor de Automação"]) {
    assert.ok(modules.includes("<h4>" + title + "</h4>"));
  }
  assert.equal(modules.split("Exemplo ilustrativo:").length - 1, 6);
  assert.equal(modules.split('class="module-demo ').length - 1, 6);
  for (const label of ["funil comercial", "caixa de relacionamento", "inteligência de oportunidades", "painel de agentes", "inteligência de receita", "fluxo de automação comercial"]) {
    assert.match(modules, new RegExp(`aria-label="[^"]*${label}`, "i"));
  }
});

test("renders Platform sections 07 to 09 with plans, FAQ and final action", async () => {
  const html = await (await render()).text();
  const audience = html.indexOf('id="platform-publico"');
  const plans = html.indexOf('id="platform-planos"');
  const faq = html.indexOf('id="platform-faq"');
  assert.ok(audience >= 0 && plans > audience && faq > plans);

  const plansSection = html.slice(plans, faq);
  for (const plan of ["Essencial", "Crescimento", "Inteligência", "Sob medida"]) {
    assert.ok(plansSection.includes(`<h4>${plan}</h4>`));
  }
  assert.equal(plansSection.split("Solicitar diagnóstico").length - 1, 4);

  const faqSection = html.slice(faq);
  assert.equal(faqSection.split("<details>").length - 1, 6);
  assert.match(faqSection, /Descubra quais módulos fazem sentido para sua operação/);
  assert.match(faqSection, /href="#diagnostico">Diagnosticar minha operação/);
});

test("presents Mini Experts as the last two independent solution products", async () => {
  const html = await (await render()).text();
  assert.match(html, /<h3>Mini Expert de Inteligência Comercial<\/h3>/);
  assert.match(html, /pesquisas de empresas, qualificação de oportunidades, preparação de abordagens e atividades de prospecção/);
  assert.match(html, /Mais orientação e inteligência aplicada às atividades de prospecção e desenvolvimento comercial/);
  assert.match(html, /<h3>Mini Expert de IA e Automação<\/h3>/);
  assert.match(html, /identificação de oportunidades de automação, estruturar processos e apoiar a aplicação de IA/);
  assert.match(html, /Mais clareza para aplicar IA, organizar processos e identificar possibilidades de automação/);
  assert.equal((html.match(/href="https:\/\/v4nnt\.netlify\.app\/marketplace"/g) || []).length >= 2, true);
});

test("preserves Academy images and visual cards while updating its copy", async () => {
  const html = await (await render()).text();
  const start = html.indexOf('academy-page-embedded');
  const end = html.indexOf('<section id="platform"', start);
  const academy = html.slice(start, end);

  for (const image of [
    "01_Hero_VANT_Academy.webp",
    "02_LinkedIn_Revenue_Mentoring.webp",
    "03_Vendas_e_Desenvolvimento_Comercial.webp",
    "04_LinkedIn_e_Prospeccao_B2B.webp",
    "05_Inteligencia_Artificial_Aplicada.webp",
    "06_Gestao_e_Processos.webp",
    "07_Nossa_Abordagem.webp",
    "08_Sobre_a_VANT_Academy.webp",
    "09_CTA_Final.webp",
  ]) {
    assert.ok(academy.includes(image), `missing Academy image: ${image}`);
  }

  assert.equal(academy.split('class="academy-category-card"').length - 1, 4);
  assert.equal(academy.split('class="academy-expert-card"').length - 1, 4);
  const miniExperts = academy.match(/<section id="academy-mini-experts"[\s\S]*?<\/section>/)?.[0];
  assert.ok(miniExperts);
  assert.equal(miniExperts.split("<article").length - 1, 3);
  assert.match(miniExperts, /Relacionados às formações/);
  assert.match(miniExperts, /Apoio à aplicação/);
  assert.match(miniExperts, /Contratação independente/);
});
