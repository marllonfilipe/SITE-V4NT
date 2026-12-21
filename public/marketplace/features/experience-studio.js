/* Experience Intelligence view reusing the existing Marketplace admin shell. */
(function () {
  "use strict";
  const esc = (value) => String(value || "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
  let previousMarkup = "";
  const adapter = () => window.VantMarketplaceAdapter;
  const rows = (items) => items?.length ? items.map((item) => `<div class="experience-row"><span>${esc(item.name)}</span><b>${item.count}</b></div>`).join("") : `<p class="experience-empty">Sem eventos observados no período.</p>`;
  const metric = (label, value) => `<div class="a-k"><small>${esc(label)}</small><b>${Number(value || 0)}</b><em>eventos observados</em></div>`;

  function installButton() {
    const nav = document.querySelector("#adm .a-nav");
    if (nav && !nav.querySelector("[data-experience-studio]")) {
      const button = document.createElement("button");
      button.dataset.experienceStudio = "true";
      button.textContent = "Experiência";
      nav.appendChild(button);
    }
  }

  async function render(days = 30) {
    const root = document.querySelector("#adm");
    if (!root) return;
    const data = await adapter()?.loadExperienceDashboard({ days }) || { events: 0, totals: {}, funnel: {}, topPages: [], topProducts: [], opportunities: [] };
    root.innerHTML = `<div class="a-hd"><span class="logo" role="img" aria-label="VANT"></span><span class="a-pill">STUDIO</span><nav class="a-nav"><button data-experience-back>Voltar ao admin</button></nav><div class="a-r2"><span class="status-pill">DADOS OBSERVADOS</span></div></div><div class="a-pg experience-studio"><div class="a-ttl"><div><h1>Experiência da loja</h1><p>Diagnósticos derivados dos eventos coletados, sem métricas inventadas.</p></div><div class="chips">${[7, 30, 90].map((value) => `<button data-experience-days="${value}" aria-pressed="${value === days}">${value} dias</button>`).join("")}</div></div><div class="a-kpis">${metric("Eventos", data.events)}${metric("Visualizações", data.totals?.page_view)}${metric("Produtos", data.totals?.product_view)}${metric("Compras", data.totals?.purchase)}</div><div class="experience-columns"><section class="a-pn"><h3>Funil observado</h3>${rows(Object.entries(data.funnel || {}).map(([name, count]) => ({ name, count })))}</section><section class="a-pn"><h3>Páginas com eventos</h3>${rows(data.topPages)}</section><section class="a-pn"><h3>Produtos com interação</h3>${rows(data.topProducts)}</section></div><section class="a-pn"><h3>Oportunidades</h3>${data.opportunities?.length ? data.opportunities.map((item) => `<article class="experience-opportunity"><b>${esc(item.type)}</b><p>${esc(item.evidence)}</p><small>${esc(item.confidence)} · ${esc(item.action)}</small></article>`).join("") : `<p class="experience-empty">Sem oportunidade calculável. Colete mais eventos antes de interpretar o comportamento.</p>`}</section><p class="experience-footnote">Período: ${days} dias · Fonte: eventos do tenant VANT Marketplace · Evidência: ${esc(data.evidence || "observed")}</p></div>`;
  }

  document.addEventListener("click", (event) => {
    const studio = event.target.closest("[data-experience-studio]"), back = event.target.closest("[data-experience-back]"), days = event.target.closest("[data-experience-days]");
    if (studio) { const root = document.querySelector("#adm"); previousMarkup = root?.innerHTML || ""; void render(); }
    if (back) { const root = document.querySelector("#adm"); if (root && previousMarkup) root.innerHTML = previousMarkup; previousMarkup = ""; }
    if (days) void render(Number(days.dataset.experienceDays));
  });
  new MutationObserver(installButton).observe(document.body, { childList: true, subtree: true });
  installButton();
}());
