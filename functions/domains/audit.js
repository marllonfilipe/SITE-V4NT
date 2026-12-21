import crypto from "node:crypto";

const SENSITIVE_KEY = /(password|passcode|token|secret|authorization|cookie|cvv|card|cpf|document|access[_-]?key|private[_-]?key)/i;
const FAILURE_RESULTS = new Set(["failed", "blocked", "manual_review", "unavailable"]);

function safeValue(value, depth = 0) {
  if (depth > 3) return "[TRUNCATED]";
  if (value === null || typeof value === "number" || typeof value === "boolean") return value;
  if (typeof value === "string") return value.slice(0, 300);
  if (Array.isArray(value)) return value.slice(0, 20).map((item) => safeValue(item, depth + 1));
  if (typeof value === "object") {
    return Object.entries(value).slice(0, 30).reduce((output, [key, item]) => {
      output[key] = SENSITIVE_KEY.test(key) ? "[REDACTED]" : safeValue(item, depth + 1);
      return output;
    }, {});
  }
  return String(value).slice(0, 300);
}

export function redactAuditValue(value) {
  return safeValue(value);
}

export function createAuditLogger({ db, FieldValue }) {
  return {
    async record({ actorUid = "system", actorRole = "system", organizationId = "", action, resource, result, metadata = {} }) {
      const safeRecord = {
        actorUid: safeValue(actorUid),
        actorRole: safeValue(actorRole),
        organizationId: safeValue(organizationId),
        action: safeValue(action),
        resource: safeValue(resource),
        result: safeValue(result),
        timestamp: FieldValue.serverTimestamp(),
        metadata: safeValue(metadata),
      };
      try {
        const logRef = db.collection("auditLogs").doc(crypto.randomUUID());
        await logRef.create(safeRecord);
        if (FAILURE_RESULTS.has(String(result))) {
          await db.collection("operationalAlerts").doc(logRef.id).create({
            ...safeRecord,
            alertType: "security-or-operation",
            createdAt: FieldValue.serverTimestamp(),
          });
        }
      } catch (error) {
        // Audit failure must never expose request data or break the business operation.
        console.error("audit_write_failed", { action: safeValue(action), result: safeValue(result), error: safeValue(error?.message) });
      }
    },
  };
}
