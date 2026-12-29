/**
 * Shared identity, authorization and abuse policies.
 *
 * Domain handlers receive this service instead of duplicating session and
 * rate-limit rules. The service is dependency-injected so the policy remains
 * testable without creating a second Firebase client or database.
 */
export function createSecurityService({ db, auth, HttpsError, Timestamp, adminReauthSeconds }) {
  function requireAuth(request) {
    if (!request.auth?.uid || !request.auth.token.email || request.auth.token.email_verified !== true) {
      throw new HttpsError("unauthenticated", "Confirme seu e-mail e entre novamente.");
    }
    return { uid: request.auth.uid, email: String(request.auth.token.email) };
  }

  function requestIdToken(request) {
    const authorization = String(request.rawRequest?.headers?.authorization || "");
    const match = authorization.match(/^Bearer\s+(.+)$/i);
    if (!match) throw new HttpsError("unauthenticated", "Sessão inválida. Entre novamente.");
    return match[1];
  }

  async function verifyRequestSession(request, { admin = false, recent = false } = {}) {
    const identity = requireAuth(request);
    let decoded;
    try {
      decoded = await auth.verifyIdToken(requestIdToken(request), true);
    } catch {
      throw new HttpsError("unauthenticated", "A sessão expirou ou foi revogada. Entre novamente.");
    }
    if (decoded.uid !== identity.uid || decoded.email !== identity.email || decoded.email_verified !== true) {
      throw new HttpsError("unauthenticated", "A identidade da sessão não confere.");
    }
    if (admin) {
      if (decoded.admin !== true) throw new HttpsError("permission-denied", "Permissão administrativa necessária.");
      if (!decoded.firebase?.sign_in_second_factor) {
        throw new HttpsError("permission-denied", "Confirme o segundo fator para acessar a administração.");
      }
      if (recent && (!Number.isFinite(decoded.auth_time) || Date.now() / 1000 - decoded.auth_time > adminReauthSeconds)) {
        throw new HttpsError("unauthenticated", "Reautentique sua conta para concluir esta operação.");
      }
    }
    return { ...identity, decoded };
  }

  async function enforceOperationRate(uid, operation, limit, windowMs) {
    const safeOperation = String(operation || "operation").replace(/[^A-Za-z0-9_-]/g, "").slice(0, 40);
    const ref = db.doc(`rateLimits/${safeOperation}_${uid}`);
    const now = Date.now();
    await db.runTransaction(async (transaction) => {
      const snapshot = await transaction.get(ref);
      const data = snapshot.data() || {};
      const start = Number(data.windowStart || now);
      const count = now - start < windowMs ? Number(data.count || 0) : 0;
      if (count >= limit) throw new HttpsError("resource-exhausted", "Muitas solicitações. Aguarde antes de tentar novamente.");
      transaction.set(ref, { windowStart: count ? start : now, count: count + 1, updatedAt: Timestamp.now() }, { merge: true });
    });
  }

  async function requireAdmin(request) {
    const identity = await verifyRequestSession(request, { admin: true, recent: true });
    await enforceOperationRate(identity.uid, "admin", 30, 60 * 1000);
    return identity;
  }

  async function hasCourseAccess(uid, courseId) {
    const [enrollment, subscription] = await Promise.all([
      db.doc(`users/${uid}/enrollments/${courseId}`).get(),
      db.doc(`users/${uid}/subscriptions/current`).get(),
    ]);
    if (enrollment.exists && enrollment.data()?.active !== false) return true;
    const plan = subscription.data();
    const expiry = plan?.expiresAt?.toMillis?.() || 0;
    if (!subscription.exists || plan.status !== "active" || expiry <= Date.now()) return false;
    if (plan.courseScope === "all") return true;
    return Array.isArray(plan.courseIds) && plan.courseIds.map(String).includes(String(courseId));
  }

  return { requireAuth, requestIdToken, verifyRequestSession, requireAdmin, enforceOperationRate, hasCourseAccess };
}
