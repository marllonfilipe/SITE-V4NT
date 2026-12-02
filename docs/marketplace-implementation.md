# V4NT Marketplace — implementation and production boundary

Validated on 2 December 2026 against the `master` branch of
`marllonfilipe/SITE-V4NT`.

## Current delivery

The Marketplace is a functional browser-based demonstration that preserves the
existing visual identity and approved Academy copy. It intentionally labels
every local-only capability so that a demonstration cannot be mistaken for a
production homologation.

### Mission 01 — Storefront and sales

- searchable catalogue, product detail, preview and pricing;
- checkout for Pix, card and boleto scenarios;
- coupon, order bump, installment summary, CPF validation and Luhn card
  validation;
- immediate local enrolment and downloadable demonstration receipt;
- explicit `CHECKOUT DEMO` boundary: no charge, bank request, antifraud request
  or transactional email is made.

### Mission 02 — Student area

- local account creation/sign-in with PBKDF2-derived password records, library
  and profile;
- lesson player, locked content, progress and completion tracking;
- owned materials, preferences, orders and downloadable receipts;
- downloadable demonstration certificate after every lesson is completed;
- persisted state isolated by account in the current browser through a
  versioned data adapter;
- session identity is kept only for the current browser tab.

### Mission 03 — Administration

- dashboard with sales, revenue, students and watch-time examples;
- create, edit, draft, publish and delete mentorships;
- publish lessons, local video previews, PDF/DOCX materials and links;
- configure prices, order bump and coupon;
- automation rule screen and local event ledger;
- administrator access requires a provisioned account; no fixture credential
  or automatic fill shortcut is shipped in the interface.

### Mission 04 — Intelligence and automation

- dynamic Revenue Score derived from owned content and real local progress;
- deterministic Mentor IA that relates a written challenge to catalogue copy,
  lessons and progress without transmitting the prompt externally;
- personalised next-course recommendation;
- local automation triggers for enrolment and completion, with persisted event
  evidence;
- external delivery rules remain paused and labelled until providers are
  configured.

## Production dependencies not homologated

These items require product or infrastructure decisions and cannot be honestly
validated from this repository alone:

1. Production Firebase project, Auth providers, password reset, server-side
   role enforcement through custom claims and administrator provisioning.
2. Payment provider and merchant account for Pix, card, boleto, webhooks,
   refunds, chargebacks, antifraud and reconciliation.
3. Database binding and migrations for users, catalogue, orders, enrolments,
   progress, permissions and audit history.
4. Object/video storage, transcoding, signed URLs, upload limits, malware
   scanning and content retention.
5. Transactional email/WhatsApp providers, consent records, unsubscribe rules,
   templates, queues and delivery observability.
6. AI provider, approved system prompt, privacy policy, moderation, rate limits,
   evaluation set, cost controls and human escalation.
7. Legal approval for terms, privacy, LGPD, refund policy, certificates, prices,
   mentors, testimonials and course content.

No item above is represented as homologated by the current interface.

## Validation

Run from the repository root:

```bash
npm ci
npm test
npm run lint
npm run build:static
```

The automated suite checks the server-rendered site, the approved Platform
copy, Marketplace script syntax, all four mission contracts, the Academy route
into Marketplace details and the absence of false external-delivery claims.

Evidence recorded on 2 December 2026:

- `npm test`: 9/9 tests passed after a full vinext build;
- `npm run build:static`: static export completed and prerendered the public
  routes;
- `npm run lint`: zero errors; 15 existing `no-img-element` warnings remain
  outside the Marketplace implementation;
- `npm audit --omit=dev`: zero production dependency vulnerabilities;
- browser: account A retained its local enrolment after reload and re-login;
  account B opened with an empty library; account B was denied administrator
  access; account A recovered its original library;
- browser: “Continuar com Google” invoked the adapter boundary and, without a
  Firebase project, reported the provider as unavailable without simulating an
  identity or opening an external flow.

Manual browser checkpoints:

1. Create a new local student account with a synthetic e-mail and a password of
   at least six characters, then sign out and sign in again.
2. Open a product, start a preview, and verify locked lessons.
3. Complete checkout with test CPF `529.982.247-25`; for the card scenario use
   `4242 4242 4242 4242`, a future `MM/AA`, any name and a 3-digit CVV.
4. Reload and confirm that the library, order and progress persist locally.
5. Open Mentor IA, submit a challenge and inspect the catalogue-backed answer.
6. Create a second local student account and confirm that its library, orders,
   progress and Mentor history start empty; return to the first account and
   confirm that its state was preserved.
7. To exercise the local administrator screen, inject an environment-specific
   `localAdminEmails` value before loading `marketplace-data.js`, create that
   account and sign in through “Sou administrador”. Never use that browser-side
   allowlist as production authorization.
8. Create a draft, publish content, alter a value, and inspect the Automations
   event ledger.

The Firebase adapter contract, recommended collections and security boundary
are documented in `docs/firebase-integration.md`. No real project, credential,
claim, rule or remote database is homologated by this delivery.
