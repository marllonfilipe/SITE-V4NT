/* Consumer privacy self-service for the Marketplace account area. */
(function () {
  "use strict";
  const escText = (value) => String(value || "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
  const adapter = () => window.VantMarketplaceAdapter;
  let lastRequest = null;

  function renderCard() {
    const account = document.querySelector("#acc .acc");
    if (!account || account.querySelector("[data-privacy-card]")) return;
    const card = document.createElement("section");
    card.dataset.privacyCard = "true";
    card.className = "privacy-card";
    card.innerHTML = `<div><span class="summary-label">PRIVACIDADE E DADOS</span><h2>Controle seus dados</h2><p>Solicite uma cópia dos dados da sua conta ou peça a exclusão, respeitando obrigações legais e registros financeiros.</p></div><div class="privacy-actions"><button class="btn s" data-privacy-action="export">Solicitar exportação</button><button class="btn s" data-privacy-action="delete">Solicitar exclusão</button></div><p class="privacy-status" aria-live="polite">${lastRequest ? `Solicitação ${escText(lastRequest.id)}: ${escText(lastRequest.status)}.` : "As solicitações são processadas pelo backend com isolamento da sua conta."}</p>`;
    account.appendChild(card);
  }

  async function request(action) {
    const status = document.querySelector("[data-privacy-card] .privacy-status");
    const buttons = document.querySelectorAll("[data-privacy-action]");
    buttons.forEach((button) => { button.disabled = true; });
    if (status) status.textContent = "Enviando solicitação segura…";
    try {
      const result = await adapter()?.requestPrivacyAction({ action });
      lastRequest = result;
      if (status) status.textContent = `Solicitação ${escText(result?.id || "registrada")}: ${escText(result?.status || "recebida")}.`;
    } catch (error) {
      if (status) status.textContent = error?.message || "Não foi possível registrar a solicitação.";
    } finally {
      buttons.forEach((button) => { button.disabled = false; });
    }
  }

  document.addEventListener("click", (event) => {
    const button = event.target.closest("[data-privacy-action]");
    if (button) void request(button.dataset.privacyAction);
  });
  new MutationObserver(renderCard).observe(document.body, { childList: true, subtree: true });
  renderCard();
}());
