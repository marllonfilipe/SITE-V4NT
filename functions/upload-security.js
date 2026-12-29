import crypto from "node:crypto";
import { fileTypeFromBuffer } from "file-type";

const MATERIAL_MIMES = new Set([
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "text/plain",
  "text/csv",
  "image/png",
  "image/jpeg",
  "image/webp",
]);
const COURSE_MIMES = new Set([
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "video/mp4",
  "video/webm",
  "video/quicktime",
  "video/x-matroska",
]);

const validId = (value) => /^[A-Za-z0-9_-]{1,80}$/.test(String(value || ""));
const validUid = (value) => typeof value === "string" && value.length > 0 && value.length <= 128 && !value.includes("/");
const validUploadId = (value) => /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(value || ""));

function safeFileName(value) {
  return String(value || "file").replace(/[^A-Za-z0-9._-]/g, "_").slice(0, 120) || "file";
}

export function quarantineContract(path, metadata = {}) {
  const parts = String(path || "").split("/");
  let targetType, resourceId, uploadedBy, fileName;
  if (parts.length === 5 && parts[0] === "quarantine" && parts[1] === "courses") {
    [, , resourceId, uploadedBy, fileName] = parts;
    targetType = "course";
  } else if (parts.length === 5 && parts[0] === "quarantine" && parts[1] === "mini-experts") {
    [, , resourceId, uploadedBy, fileName] = parts;
    targetType = "mini-expert";
  } else if (parts.length === 5 && parts[0] === "quarantine" && parts[1] === "submissions") {
    [, , uploadedBy, resourceId, fileName] = parts;
    targetType = "submission";
  } else if (parts.length === 5 && parts[0] === "quarantine" && parts[1] === "support") {
    [, , resourceId, uploadedBy, fileName] = parts;
    targetType = "support";
  } else if (parts.length === 5 && parts[0] === "quarantine" && parts[1] === "mentor") {
    [, , resourceId, uploadedBy, fileName] = parts;
    targetType = "mentor";
  } else {
    throw new Error("Unsupported quarantine path");
  }
  const uploadId = String(metadata.uploadId || ""), originalName = safeFileName(metadata.originalName);
  if (!validUid(uploadedBy) || !validId(resourceId) || !validUploadId(uploadId) || !fileName.startsWith(`${uploadId}_`)) throw new Error("Invalid quarantine identity");
  if (metadata.uploadedBy !== uploadedBy || metadata.resourceId !== resourceId || metadata.targetType !== targetType || metadata.scanStatus !== "pending") throw new Error("Quarantine metadata mismatch");
  const targetScope = String(metadata.targetScope || "");
  if (targetType === "course" && !["public", "protected"].includes(targetScope)) throw new Error("Invalid course scope");
  if (targetType !== "course" && targetScope !== "private") throw new Error("Invalid private scope");
  const targetPath = targetType === "course"
    ? `courses/${resourceId}/${targetScope}/${uploadId}_${originalName}`
    : targetType === "mini-expert"
      ? `mini-experts/${resourceId}/materials/${uploadId}_${originalName}`
      : targetType === "submission"
        ? `users/${uploadedBy}/mini-expert-submissions/${resourceId}/${uploadId}_${originalName}`
        : targetType === "mentor"
          ? `mentor/${resourceId}/attachments/${uploadId}_${originalName}`
          : `support/${resourceId}/attachments/${uploadId}_${originalName}`;
  return { uploadId, targetType, targetScope, resourceId, uploadedBy, originalName, targetPath };
}

function safeUtf8(buffer, csv) {
  let text;
  try { text = new TextDecoder("utf-8", { fatal: true }).decode(buffer); } catch { return false; }
  if (text.includes("\0") || /<script\b|javascript:|data:text\/html/i.test(text)) return false;
  if (csv && /(^|[\r\n,;])\s*[=+@]/m.test(text)) return false;
  return true;
}

export async function inspectUpload(buffer, declaredMime, targetType) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) return { accepted: false, reason: "empty_file" };
  const allowed = targetType === "course" ? COURSE_MIMES : MATERIAL_MIMES;
  if (!allowed.has(declaredMime)) return { accepted: false, reason: "declared_type_not_allowed" };
  if (["text/plain", "text/csv"].includes(declaredMime)) {
    if (!safeUtf8(buffer, declaredMime === "text/csv")) return { accepted: false, reason: "unsafe_text_content" };
    return { accepted: true, detectedMime: declaredMime, sha256: crypto.createHash("sha256").update(buffer).digest("hex") };
  }
  const detected = await fileTypeFromBuffer(buffer);
  if (!detected || detected.mime !== declaredMime || !allowed.has(detected.mime)) return { accepted: false, reason: "file_signature_mismatch", detectedMime: detected?.mime || "unknown" };
  return { accepted: true, detectedMime: detected.mime, sha256: crypto.createHash("sha256").update(buffer).digest("hex") };
}
