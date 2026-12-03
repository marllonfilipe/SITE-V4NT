import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const source = await readFile(new URL("../index.js", import.meta.url), "utf8");

test("payment backend recalculates prices and never trusts browser totals", () => {
  assert.match(source, /course\.priceCents/);
  assert.match(source, /transaction_amount: price\.totalCents \/ 100/);
  assert.doesNotMatch(source, /transaction_amount:\s*raw\.transaction_amount/);
});

test("payment backend enforces App Check, rate limits, idempotency and signed webhooks", () => {
  assert.match(source, /enforceAppCheck: true/);
  assert.match(source, /consumeAppCheckToken: true/);
  assert.match(source, /enforceCheckoutRate/);
  assert.match(source, /X-Idempotency-Key/);
  assert.match(source, /timingSafeEqual/);
  assert.match(source, /amount_or_currency_mismatch/);
});

test("payment backend does not store card token or payer document", () => {
  const createOrder = source.match(/await db\.doc\(`orders\/\$\{orderId\}`\)\.create\(\{([\s\S]*?)\}\);/)?.[1] || "";
  assert.doesNotMatch(createOrder, /token|payer|identification|card/i);
});
