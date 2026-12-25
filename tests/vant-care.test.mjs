import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const read = (file) => fs.readFileSync(file, "utf8");

test("VANT Care reutiliza integrações e expõe suporte backend", () => {
  const index = read("functions/index.js"), support = read("functions/domains/support.js"), adapter = read("public/marketplace/integrations/firebase-adapter.js");
  assert.match(index, /createSupportService/);
  for (const name of ["createSupportTicket", "listSupportTickets", "addSupportMessage", "requestHumanHandoff", "createRefundRequest", "decideRefundRequest", "executeRefundRequest", "careAgentMessage"]) assert.match(index, new RegExp(`export const ${name}`));
  for (const tool of ["get_customer_orders", "get_customer_subscriptions", "get_payment_status", "get_product_access", "create_support_ticket", "get_support_ticket", "add_support_message", "create_refund_request", "request_human_handoff", "search_support_knowledge"]) assert.match(support, new RegExp(tool));
  assert.match(support, /X-Idempotency-Key/);
  assert.match(adapter, /createSupportTicket/);
});

test("VANT Care mantém isolamento e notas internas backend-only", () => {
  const rules = read("firestore.rules"), storage = read("storage.rules"), ui = read("public/marketplace/features/care.js");
  assert.match(rules, /match \/supportTickets\/{ticketId}/);
  assert.match(rules, /resource\.data\.get\('internal', false\) != true/);
  assert.match(rules, /match \/refundRequests\/{refundId}/);
  assert.match(rules, /match \/supportKnowledge\/{knowledgeId}[\s\S]*allow read: if admin\(\)/);
  assert.match(storage, /quarantine\/support/);
  assert.match(storage, /support\/{ticketId}\/attachments/);
  assert.match(ui, /VANT Care/);
  assert.match(ui, /Não solicite cartão, CVV ou senha|nunca solicita cartão, CVV ou senha/);
});

test("reembolso exige aprovação e execução separadas", () => {
  const support = read("functions/domains/support.js");
  assert.match(support, /data\.status !== "approved"/);
  assert.match(support, /status: "processing"/);
  assert.match(support, /status: "confirmed"/);
  assert.match(support, /status: "failed"/);
});
