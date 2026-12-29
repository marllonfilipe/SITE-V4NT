// Espelha alterações do admin (marketplaceAdmin/shared) nas coleções públicas usadas pelo aluno e pelo checkout.
const clean = (value, max) => String(value ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max);
const safeId = (value) => /^[A-Za-z0-9_-]{1,80}$/.test(String(value || ""));
const cents = (value) => Math.max(0, Math.round((Number(value) || 0) * 100));

export function normalizeCouponCode(code) {
  return clean(code, 40).toUpperCase().replace(/[^A-Z0-9_-]/g, "");
}

export function couponAppliesToCourse(coupon, courseId, courseTitle = "") {
  if (!coupon || coupon.active !== true) return false;
  if (coupon.expiresAt?.toMillis && coupon.expiresAt.toMillis() <= Date.now()) return false;
  const mentoriaId = String(coupon.mentoriaId || "all");
  if (mentoriaId && mentoriaId !== "all" && String(courseId || "") && mentoriaId !== String(courseId)) return false;
  const productName = clean(coupon.productName, 140);
  if (productName && productName !== "Todos os produtos" && courseTitle && productName.toLowerCase() !== courseTitle.toLowerCase()) {
    // Permite cupom vinculado a um adicional ou à mentoria pelo título
    if (!coupon.allowAnyProduct && mentoriaId === "all") return false;
  }
  return true;
}

export async function syncAdminStateToCollections({ db, FieldValue, state, actorUid }) {
  const batch = db.batch();
  let ops = 0;
  const stamp = { updatedAt: FieldValue.serverTimestamp(), updatedBy: actorUid };

  if (Array.isArray(state.catalog)) {
    for (const item of state.catalog.slice(0, 100)) {
      const id = String(item?.id ?? "");
      if (!safeId(id)) continue;
      batch.set(db.doc(`catalog/${id}`), {
        id: Number.isFinite(Number(id)) ? Number(id) : id,
        title: clean(item.t || item.title, 160),
        category: clean(item.cat || item.category, 80),
        priceCents: cents(item.price),
        price: Number(item.price) || 0,
        published: item.pub !== false,
        description: clean(item.d || item.description, 1000),
        level: clean(item.lv || item.level || "Iniciante", 40),
        mentor: item.mentor && typeof item.mentor === "object" ? { n: clean(item.mentor.n, 80), r: clean(item.mentor.r, 120), b: clean(item.mentor.b, 300) } : null,
        lessons: Array.isArray(item.L) ? item.L.slice(0, 100).map((l) => ({
          title: clean(Array.isArray(l) ? l[0] : l?.title, 160),
          duration: clean(Array.isArray(l) ? l[1] : l?.duration, 24),
          videoUrl: clean(Array.isArray(l) ? l[2] : l?.videoUrl, 600),
          videoName: clean(Array.isArray(l) ? l[3] : l?.videoName, 160),
        })).filter((l) => l.title) : [],
        materials: Array.isArray(item.F) ? item.F.slice(0, 60).map((f) => ({ id: clean(f?.id, 60), t: clean(f?.t, 12), n: clean(f?.n, 140), u: clean(f?.u, 400), fn: clean(f?.fn, 140), sz: clean(f?.sz, 40) })) : [],
        linkedMentoriaId: item.linkedMentoriaId || Number(id) || id,
        linkedMentoriaName: clean(item.linkedMentoriaName || item.t || item.title, 160),
        ...stamp,
      }, { merge: true });
      ops++;
    }
  }

  if (Array.isArray(state.subscriptionPlans)) {
    for (const plan of state.subscriptionPlans.slice(0, 40)) {
      const id = clean(plan?.id, 60);
      if (!safeId(id)) continue;
      const courseIds = Array.isArray(plan.courseIds) ? plan.courseIds.map(Number).filter(Number.isFinite).slice(0, 50) : [];
      const courseScope = ["all", "some", "none"].includes(plan.courseScope) ? plan.courseScope : (courseIds.length ? "some" : "none");
      batch.set(db.doc(`subscriptionPlans/${id}`), {
        id,
        kind: "academy",
        name: clean(plan.name, 60),
        price: Number(plan.price) || 0,
        priceCents: cents(plan.price),
        courseScope,
        courseIds: courseScope === "none" ? [] : courseIds,
        liveCredits: Math.max(0, Math.min(20, Math.round(Number(plan.liveCredits) || 0))),
        description: clean(plan.description, 240),
        features: Array.isArray(plan.features) ? plan.features.map((f) => clean(f, 160)).filter(Boolean).slice(0, 20) : [],
        featured: plan.featured === true,
        premium: plan.premium === true,
        active: plan.active !== false,
        ...stamp,
      }, { merge: true });
      ops++;
    }
  }

  if (Array.isArray(state.miniExpertPlans)) {
    for (const plan of state.miniExpertPlans.slice(0, 20)) {
      const id = clean(plan?.id, 60);
      if (!safeId(id)) continue;
      batch.set(db.doc(`subscriptionPlans/${id}`), {
        id,
        kind: "mini_expert",
        name: clean(plan.name, 60),
        price: Number(plan.price) || 0,
        priceCents: cents(plan.price),
        limit: clean(plan.limit, 80),
        expertIds: Array.isArray(plan.expertIds) ? [...new Set(plan.expertIds.map((x) => clean(x, 80)).filter(safeId))].slice(0, 30) : [],
        description: clean(plan.description, 320),
        features: Array.isArray(plan.features) ? plan.features.map((f) => clean(f, 180)).filter(Boolean).slice(0, 20) : [],
        featured: plan.featured === true,
        active: plan.active !== false,
        ...stamp,
      }, { merge: true });
      ops++;
    }
  }

  const coupons = Array.isArray(state.couponsList) && state.couponsList.length
    ? state.couponsList
    : (state.coupon?.code ? [{ code: state.coupon.code, pct: state.coupon.pct, active: true, mentoriaId: "all", productName: "Todos os produtos" }] : []);
  for (const coupon of coupons.slice(0, 100)) {
    const code = normalizeCouponCode(coupon?.code);
    if (!code) continue;
    batch.set(db.doc(`coupons/${code}`), {
      code,
      discountPct: Math.max(0, Math.min(90, Number(coupon.pct ?? coupon.discountPct) || 0)),
      active: coupon.active !== false,
      mentoriaId: clean(coupon.mentoriaId || "all", 40),
      mentoriaName: clean(coupon.mentoriaName || "Todas as mentorias", 160),
      productName: clean(coupon.productName || "Todos os produtos", 160),
      limit: Math.max(0, Number(coupon.limit) || 0),
      ...stamp,
    }, { merge: true });
    ops++;
  }

  const bumps = Array.isArray(state.bumpsList) && state.bumpsList.length
    ? state.bumpsList
    : (state.bump?.n ? [{ n: state.bump.n, d: state.bump.d, p: state.bump.p, productName: "Todos os produtos", active: true }] : []);
  if (bumps.length) {
    const activeItems = bumps.slice(0, 50).map((b) => ({
      name: clean(b.n || b.name, 140),
      description: clean(b.d || b.description, 280),
      price: Number(b.p ?? b.price) || 0,
      priceCents: cents(b.p ?? b.price),
      productName: clean(b.productName || "Todos os produtos", 160),
      active: b.active !== false,
    })).filter((b) => b.name);
    const primary = activeItems.find((b) => b.active) || activeItems[0];
    if (primary) {
      batch.set(db.doc("products/order-bump"), {
        name: primary.name,
        description: primary.description,
        price: primary.price,
        priceCents: primary.priceCents,
        productName: primary.productName,
        active: activeItems.some((b) => b.active),
        items: activeItems.filter((b) => b.active),
        ...stamp,
      }, { merge: true });
      ops++;
    }
  }

  if (ops > 0) await batch.commit();
  return ops;
}
