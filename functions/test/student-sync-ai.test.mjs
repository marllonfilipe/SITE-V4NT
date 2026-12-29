import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { callExternalAiProvider, extractExternalAiText } from "../domains/ai-provider.js";
import { couponAppliesToCourse, normalizeCouponCode, syncAdminStateToCollections } from "../domains/catalog-sync.js";
import { validateConsultancyInput, validateCreatorSubmission, validateExpertReview } from "../domains/creator-consultancy.js";
import { validateMentorReply } from "../domains/admin-ops.js";

test("catalog-sync normaliza cupons e valida regras de aplicabilidade", () => {
  assert.equal(normalizeCouponCode("  vant-20! "), "VANT-20");
  assert.equal(couponAppliesToCourse({ active: true, mentoriaId: "all", productName: "Todos os produtos" }, "1", "Motor de Receita"), true);
  assert.equal(couponAppliesToCourse({ active: false, mentoriaId: "all" }, "1", "Motor de Receita"), false);
  assert.equal(couponAppliesToCourse({ active: true, mentoriaId: "2", productName: "Todos os produtos" }, "1", "Motor de Receita"), false);
  assert.equal(couponAppliesToCourse({ active: true, mentoriaId: "1", productName: "Motor de Receita" }, "1", "Motor de Receita"), true);
  assert.equal(couponAppliesToCourse({ active: true, expiresAt: { toMillis: () => Date.now() - 1000 } }, "1", "Motor de Receita"), false);
});

test("catalog-sync espelha catálogo, planos, cupons e adicionais em coleções públicas", async () => {
  const writes = [];
  const db = {
    doc: (path) => ({ path }),
    batch: () => ({
      set: (ref, data) => writes.push({ path: ref.path, data }),
      commit: async () => {},
    }),
  };
  const ops = await syncAdminStateToCollections({
    db,
    FieldValue: { serverTimestamp: () => "TS" },
    actorUid: "admin-1",
    state: {
      catalog: [{ id: 1, t: "Motor de Receita", cat: "Vendas", price: 997, pub: true }],
      subscriptionPlans: [{ id: "professional", name: "Professional", price: 199, active: true, courseIds: [1] }],
      couponsList: [{ code: "VANT20", pct: 20, active: true, mentoriaId: "1", productName: "Motor de Receita" }],
      bumpsList: [{ n: "Templates B2B", d: "Scripts", p: 97, productName: "Todos os produtos", active: true }],
    },
  });
  assert.equal(ops, 4);
  assert.deepEqual(writes.map((w) => w.path), ["catalog/1", "subscriptionPlans/professional", "coupons/VANT20", "products/order-bump"]);
  assert.equal(writes[0].data.priceCents, 99700);
  assert.equal(writes[2].data.discountPct, 20);
  assert.equal(writes[3].data.items.length, 1);
});

test("ai-provider extrai formatos comuns e aciona provedor HTTPS externo", async () => {
  assert.equal(extractExternalAiText({ text: "Resposta direta" }), "Resposta direta");
  assert.equal(extractExternalAiText({ choices: [{ message: { content: "Via OpenAI" } }] }), "Via OpenAI");

  const skipped = await callExternalAiProvider({ endpoint: "", channel: "mentor_ia" });
  assert.equal(skipped.usedExternal, false);

  const nonHttps = await callExternalAiProvider({ endpoint: "http://insecure.local/ai", channel: "mentor_ia" });
  assert.equal(nonHttps.usedExternal, false);

  let captured = null;
  const result = await callExternalAiProvider({
    endpoint: "https://ai.vant.example/v1/chat",
    token: "secret-token",
    channel: "mentor_ia",
    system: "Você é o Mentor IA.",
    messages: [{ role: "user", content: "Como melhorar conversão?" }],
    context: { courseId: "1" },
    fetchImpl: async (url, init) => {
      captured = { url, headers: init.headers, body: JSON.parse(init.body) };
      return { ok: true, json: async () => ({ text: "Resposta externa VANT.", sources: ["Aula 1"], model: "vant-pro" }) };
    },
  });
  assert.equal(result.usedExternal, true);
  assert.equal(result.text, "Resposta externa VANT.");
  assert.deepEqual(result.sources, ["Aula 1"]);
  assert.equal(captured.url, "https://ai.vant.example/v1/chat");
  assert.equal(captured.headers.Authorization, "Bearer secret-token");
  assert.equal(captured.body.channel, "mentor_ia");
});

test("creator-consultancy valida payloads de consultoria e portal do criador", () => {
  assert.ok(validateConsultancyInput({ expertId: "exp_1", scenario: "Preciso estruturar outbound." }).value);
  assert.ok(validateConsultancyInput({ expertId: "../bad", scenario: "Teste" }).error);
  assert.ok(validateCreatorSubmission({ name: "Mini SDR", category: "Outbound" }).value);
  assert.ok(validateCreatorSubmission({ name: "" }).error);
});

test("functions/index.js exporta os novos callables e segredos de IA externa", async () => {
  const source = await readFile(new URL("../index.js", import.meta.url), "utf8");
  for (const name of [
    "validateCheckoutCoupon",
    "chatAiTutor",
    "grantCourseAccessAdmin",
    "createConsultancyRequest",
    "listConsultancyRequests",
    "updateConsultancyRequest",
    "submitCreatorExpert",
    "listCreatorExperts",
    "reviewCreatorExpert",
    "authorizeMentorUpload",
    "authorizeCourseVideoUpload",
    "getCourseVideoUrl",
    "createExpertReview",
    "listExpertReviews",
    "processMiniExpertSubscription",
    "cancelMiniExpertSubscription",
  ]) {
    assert.match(source, new RegExp(`export const ${name} =`));
  }
  assert.match(source, /defineSecret\("VANT_AI_PROVIDER_URL"\)/);
  assert.match(source, /defineSecret\("VANT_AI_PROVIDER_TOKEN"\)/);
});

test("valida avaliações de Mini Experts, vídeo de aulas e anexos/quarentena do Mentor ao vivo", async () => {
  assert.equal(validateExpertReview({ expertId: "exp_1", rating: 5, comment: "Excelente!" }).value.rating, 5);
  assert.ok(validateExpertReview({ expertId: "exp_1", rating: 6, comment: "Fora" }).error);
  assert.ok(validateExpertReview({ expertId: "exp_1", rating: 4, comment: "" }).error);

  const reply = validateMentorReply({ uid: "u1", courseId: "1", text: "", attachments: [{ uploadId: "11111111-1111-4111-8111-111111111111", name: "roteiro.pdf", size: 2048, type: "application/pdf" }] });
  assert.equal(reply.value.attachments.length, 1);
  assert.match(reply.value.text, /roteiro\.pdf/);

  const writes = [];
  await syncAdminStateToCollections({
    db: { doc: (path) => ({ path }), batch: () => ({ set: (ref, data) => writes.push({ path: ref.path, data }), commit: async () => {} }) },
    FieldValue: { serverTimestamp: () => "TS" },
    actorUid: "admin-1",
    state: { catalog: [{ id: 7, t: "Aula Vídeo", price: 197, pub: true, L: [["Aula 1", "12 min", "https://vimeo.com/12345678", "Streaming externo"]] }] },
  });
  assert.equal(writes[0].data.lessons[0].videoUrl, "https://vimeo.com/12345678");
  assert.equal(writes[0].data.lessons[0].videoName, "Streaming externo");

  const uploadSecurity = await readFile(new URL("../upload-security.js", import.meta.url), "utf8");
  const storageRules = await readFile(new URL("../../storage.rules", import.meta.url), "utf8");
  assert.match(uploadSecurity, /parts\[1\] === "mentor"/);
  assert.match(uploadSecurity, /mentor\/\$\{resourceId\}\/attachments\//);
  assert.match(storageRules, /match \/quarantine\/mentor\/\{courseId\}\/\{uid\}\/\{fileName\}/);
  assert.match(storageRules, /match \/mentor\/\{courseId\}\/attachments\/\{fileName\}/);
});

test("catalog-sync espelha miniExpertPlans com expertIds vinculados e kind=mini_expert", async () => {
  const writes = [];
  await syncAdminStateToCollections({
    db: { doc: (path) => ({ path }), batch: () => ({ set: (ref, data) => writes.push({ path: ref.path, data }), commit: async () => {} }) },
    FieldValue: { serverTimestamp: () => "TS" },
    actorUid: "admin-1",
    state: {
      miniExpertPlans: [
        { id: "mini-pro", name: "Profissional", price: 497, limit: "Até 3 Mini Experts", expertIds: ["pipeline-strategist", "outbound-copilot"], active: true },
      ],
    },
  });
  assert.equal(writes.length, 1);
  assert.equal(writes[0].path, "subscriptionPlans/mini-pro");
  assert.equal(writes[0].data.kind, "mini_expert");
  assert.deepEqual(writes[0].data.expertIds, ["pipeline-strategist", "outbound-copilot"]);
});

test("planos suportam courseScope all/some/none no sync e reembolso retorna reviewNote", async () => {
  const writes = [];
  await syncAdminStateToCollections({
    db: { doc: (path) => ({ path }), batch: () => ({ set: (ref, data) => writes.push({ path: ref.path, data }), commit: async () => {} }) },
    FieldValue: { serverTimestamp: () => "TS" },
    actorUid: "admin-1",
    state: {
      subscriptionPlans: [
        { id: "sem-mentoria", name: "Só Comunidade", price: 99, courseScope: "none", courseIds: [1, 2], active: true },
        { id: "todas", name: "Full", price: 599, courseScope: "all", courseIds: [1, 2, 3], active: true },
        { id: "parcial", name: "Seleção", price: 299, courseScope: "some", courseIds: [1, 3], active: true },
      ],
    },
  });
  assert.equal(writes[0].data.courseScope, "none");
  assert.deepEqual(writes[0].data.courseIds, []);
  assert.equal(writes[1].data.courseScope, "all");
  assert.equal(writes[2].data.courseScope, "some");
  assert.deepEqual(writes[2].data.courseIds, [1, 3]);

  const supportSrc = await readFile(new URL("../domains/support.js", import.meta.url), "utf8");
  assert.match(supportSrc, /reviewNote: note/);
  assert.match(supportSrc, /history: FieldValue\.arrayUnion/);
});
