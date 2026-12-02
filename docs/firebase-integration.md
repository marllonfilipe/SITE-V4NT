# V4NT Marketplace — Firebase integration handoff

The Marketplace now talks to a small browser data contract instead of reading
or writing one global demonstration record. The default implementation is local
and isolates student state by a hashed account identifier. Production can
replace it without changing the Marketplace screens.

## Adapter contract

Load a script that defines `window.VantMarketplaceFirebase.createAdapter`
before `marketplace-data.js`, then set
`window.__VANT_MARKETPLACE_CONFIG__.provider` to `firebase`. The factory must
return these methods:

- `signUp({ name, email, password })`
- `signIn({ email, password, requestedRole })`
- `signInWithGoogle({ requestedRole })`
- `signOut()`
- `getCurrentUser()`
- `loadUserState()` and `saveUserState(value)`
- `loadSharedState()` and `saveSharedState(value)`

Identity objects must contain `id`, `name`, `email` and `role`. The role must be
derived from a verified Firebase Auth custom claim, never from a browser field,
e-mail comparison or Firestore document writable by the user.

For Google, initialize Firebase Auth's `GoogleAuthProvider` inside the adapter
and use either popup or redirect consistently with the hosting policy. The
button already calls `signInWithGoogle`; the local adapter deliberately returns
an unavailable message instead of simulating a Google identity. Enable the
Google provider and add every deployment domain in Firebase Auth before staging
validation. `google.enabled` and `google.useRedirect` in the example runtime
configuration are deployment hints for that adapter; they are not security
controls.

`public/marketplace-config.example.js` records the runtime shape only. Do not
treat a Firebase web configuration as authorization, and do not put service
account keys or administrator allowlists in public files.

## Recommended model

- `users/{uid}`: profile and notification preferences; readable and writable
  only by that user, with protected role fields excluded.
- `users/{uid}/enrollments/{courseId}`: ownership, progress, completed lessons
  and certificate metadata.
- `users/{uid}/orders/{orderId}`: user-visible order projection written by a
  trusted payment webhook, never by the browser.
- `catalog/{courseId}`: public published catalogue projection.
- `catalogDrafts/{courseId}`: administrator-only drafts and pricing controls.
- `automationEvents/{eventId}`: server-created, append-only event ledger.
- Cloud Storage paths `courses/{courseId}/...`: administrator writes; enrolled
  users read through rules or short-lived signed URLs.

Keep payment facts, entitlement creation, administrator writes and automation
dispatch in Cloud Functions or another trusted backend. The current checkout
must remain labelled as a demonstration until a provider webhook creates a
verified order and enrolment.

## Security checkpoints before production

1. Enable Firebase Auth and configure allowed domains, password policy,
   verified e-mail and recovery flow.
2. Assign the `admin` custom claim only from a trusted server-side process and
   force token refresh after changes.
3. Add Firestore and Storage rules that default-deny, allow each user only their
   own records, expose only published catalogue data and require the verified
   admin claim for management writes.
4. Add App Check, rate limits, audit logs, retention policy and emulator tests
   for every allow and deny path.
5. Move orders, enrolments and automation events to trusted backend writes;
   never accept browser totals, discounts or ownership as authoritative.
6. Configure separate development, staging and production projects and inject
   their public runtime configuration during deployment.

## Honest validation boundary

This repository validates the adapter seam, account isolation and local
fallback. It does not contain a Firebase project, SDK bundle, service account,
custom claim, Firestore/Storage rule set or deployed Cloud Function. Those
items require external configuration and must be tested with the Firebase
Emulator Suite and a staging project before production homologation.
