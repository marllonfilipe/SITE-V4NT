(function () {
  "use strict";
  const allowed = new Set(["page_view", "category_view", "product_view", "search", "search_no_result", "filter", "cta_click", "cart_add", "cart_remove", "checkout_start", "purchase", "mentor_ai", "mentor_live", "comparison", "favorite"]);
  const sessionKey = "vant.marketplace.experience-session";
  let sessionId = sessionStorage.getItem(sessionKey);
  if (!/^[A-Za-z0-9_-]{16,80}$/.test(sessionId || "")) {
    sessionId = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 18)}`.slice(0, 80);
    sessionStorage.setItem(sessionKey, sessionId);
  }
  let adapter = null, queue = [], flushing = false;
  const clean = (value, max) => String(value || "").trim().slice(0, max);
  async function flush() {
    if (flushing || !adapter || !queue.length) return;
    flushing = true;
    const batch = queue.splice(0, 5);
    try { await Promise.all(batch.map((event) => adapter.trackExperienceEvent(event))); } catch { queue.unshift(...batch.slice(0, 5)); queue = queue.slice(-20); }
    flushing = false;
    if (queue.length) void flush();
  }
  function track(type, details = {}) {
    if (!allowed.has(type)) return;
    queue.push({ sessionId, type, page: clean(document.body.dataset.page || location.pathname, 120), entityId: clean(details.entityId, 80), component: clean(details.component, 80), query: clean(details.query, 120), context: clean(details.context, 240), occurredAt: new Date().toISOString() });
    if (queue.length >= 3) void flush();
  }
  function attach(next) { adapter = next && typeof next.trackExperienceEvent === "function" ? next : null; void flush(); }
  window.VantExperience = { attach, track, flush };
  document.addEventListener("click", (event) => {
    const target = event.target.closest("[data-id],[data-play],[data-act],[data-a]");
    if (!target) return;
    const entityId = target.dataset.id || target.dataset.play || target.dataset.m || "";
    if (target.dataset.play || target.dataset.id) track("product_view", { entityId, component: target.className });
    if (target.dataset.act === "mentor-send") track("mentor_ai", { entityId: target.dataset.course || "" });
    if (target.dataset.support || target.dataset.scheduleRequest) track("mentor_live", { entityId: target.dataset.support || "" });
    if (target.dataset.act === "srch") track("search", { component: "header" });
  }, { passive: true });
  track("page_view", { context: "initial" });
  attach(window.VantMarketplaceAdapter);
}());
