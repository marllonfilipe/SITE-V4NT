import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { createAdminOps, validateMentorReply, validateMentorRequestPatch, validateTicketPatch } from "../domains/admin-ops.js";

test("valida status de agendamento e identificadores", () => {
  assert.equal(validateMentorRequestPatch({ uid: "u1", requestId: "r1", status: "confirmed" }).value.status, "confirmed");
  assert.ok(validateMentorRequestPatch({ uid: "u1", requestId: "r1", status: "hack" }).error);
  assert.ok(validateMentorRequestPatch({ uid: "../x", requestId: "r1", status: "confirmed" }).error);
});

test("valida resposta do mentor", () => {
  assert.equal(validateMentorReply({ uid: "u1", courseId: "12", text: "  Olá  " }).value.text, "Olá");
  assert.ok(validateMentorReply({ uid: "u1", courseId: "12", text: "   " }).error);
  assert.ok(validateMentorReply({ uid: "u1", courseId: "abc", text: "oi" }).error);
});

test("valida alterações de chamado", () => {
  assert.deepEqual(validateTicketPatch({ ticketId: "t1", status: "closed" }).value, { ticketId: "t1", patch: { status: "closed" } });
  assert.ok(validateTicketPatch({ ticketId: "t1", status: "deleted" }).error);
  assert.ok(validateTicketPatch({ ticketId: "t1" }).error);
});

test("operações exigem administrador antes de tocar no Firestore", async () => {
  let touched = false;
  const db = { doc() { touched = true; }, collectionGroup() { touched = true; }, collection() { touched = true; } };
  class HttpsError extends Error { constructor(code, message) { super(message); this.code = code; } }
  const ops = createAdminOps({ db, FieldValue: {}, HttpsError, requireAdmin: async () => { throw new HttpsError("permission-denied", "negado"); }, audit: { record: async () => {} } });
  for (const fn of [ops.listMentorRequests, ops.updateMentorRequest, ops.listMentorMessages, ops.replyMentorMessage, ops.updateTicket]) {
    await assert.rejects(() => fn({ data: {} }), /negado/);
  }
  assert.equal(touched, false);
});

test("funções administrativas estão exportadas com App Check", async () => {
  const source = await readFile(new URL("../index.js", import.meta.url), "utf8");
  for (const name of ["listMentorRequestsAdmin", "updateMentorRequestAdmin", "listMentorMessagesAdmin", "replyMentorMessageAdmin", "updateSupportTicketAdmin"]) assert.match(source, new RegExp(`export const ${name} = adminCallable`));
  assert.match(source, /enforceAppCheck: true, consumeAppCheckToken: true/);
  assert.match(source, /"couponsList", "bumpsList"/);
});
