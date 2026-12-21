import assert from "node:assert/strict";
import test from "node:test";
import { inspectUpload, quarantineContract } from "../upload-security.js";

const uploadId = "123e4567-e89b-42d3-a456-426614174000";
const metadata = {
  uploadedBy: "admin-a",
  uploadId,
  targetType: "mini-expert",
  targetScope: "private",
  resourceId: "expert-1",
  originalName: "manual.pdf",
  scanStatus: "pending",
};

test("quarantine path is bound to metadata and derives a final private path", () => {
  const contract = quarantineContract(`quarantine/mini-experts/expert-1/admin-a/${uploadId}_manual.pdf`, metadata);
  assert.equal(contract.targetPath, `mini-experts/expert-1/materials/${uploadId}_manual.pdf`);
  assert.throws(() => quarantineContract(`quarantine/mini-experts/expert-2/admin-a/${uploadId}_manual.pdf`, metadata), /mismatch/i);
  assert.throws(() => quarantineContract(`mini-experts/expert-1/materials/${uploadId}_manual.pdf`, metadata), /unsupported/i);
});

test("content inspection rejects MIME spoofing and active CSV formulas", async () => {
  const fakePdf = await inspectUpload(Buffer.from("plain text"), "application/pdf", "mini-expert");
  assert.equal(fakePdf.accepted, false);
  assert.equal(fakePdf.reason, "file_signature_mismatch");

  const unsafeCsv = await inspectUpload(Buffer.from("name,value\nuser,=HYPERLINK(\"https://evil.test\")"), "text/csv", "submission");
  assert.equal(unsafeCsv.accepted, false);
  assert.equal(unsafeCsv.reason, "unsafe_text_content");

  const safeText = await inspectUpload(Buffer.from("Conteúdo comercial aprovado."), "text/plain", "mini-expert");
  assert.equal(safeText.accepted, true);
  assert.equal(safeText.sha256.length, 64);
});

test("course uploads reject material-only MIME types", async () => {
  const result = await inspectUpload(Buffer.from("Conteúdo"), "text/plain", "course");
  assert.equal(result.accepted, false);
  assert.equal(result.reason, "declared_type_not_allowed");
});
