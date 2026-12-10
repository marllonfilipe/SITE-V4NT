import { readFile } from "node:fs/promises";
import { initializeApp, applicationDefault } from "firebase-admin/app";
import { FieldValue, getFirestore } from "firebase-admin/firestore";

const projectId = process.env.FIREBASE_PROJECT_ID;
const production = /(^|[-_])prod(uction)?($|[-_])/i.test(projectId || "");
const confirmed = process.argv.includes("--confirm-production");

if (!projectId) throw new Error("Defina FIREBASE_PROJECT_ID antes de carregar o catálogo.");
if (production && !confirmed) throw new Error("Projeto de produção detectado. Revise os dados e repita com --confirm-production.");

const seed = JSON.parse(await readFile(new URL("../firebase/seed/marketplace.json", import.meta.url), "utf8"));
initializeApp({ credential: applicationDefault(), projectId });
const db = getFirestore();
const batch = db.batch();

for (const item of seed.catalog) {
  const { id, ...data } = item;
  batch.set(db.doc(`catalog/${id}`), { ...data, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
}
for (const item of seed.coupons) {
  const { id, ...data } = item;
  batch.set(db.doc(`coupons/${id}`), { ...data, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
}
for (const item of seed.products) {
  const { id, ...data } = item;
  batch.set(db.doc(`products/${id}`), { ...data, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
}
for (const item of seed.subscriptionPlans || []) {
  const { id, ...data } = item;
  batch.set(db.doc(`subscriptionPlans/${id}`), { ...data, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
}

await batch.commit();
console.log(`Marketplace VANT carregado em ${projectId}: ${seed.catalog.length} mentorias e ${(seed.subscriptionPlans || []).length} planos.`);
