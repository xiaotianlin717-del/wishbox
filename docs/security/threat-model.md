# Prototype security and privacy boundaries

## Protected interests

In the future product, wish contents, relationship membership, invitations, images, account identifiers, and payment entitlements are sensitive. This prototype deliberately has no server-side account or production data store.

## Current data flow

The browser renders static application code and stores guest-demo wishes in `localStorage` under `wishbox:guest-demo:v1`. No wishes, identifiers, images, or analytics are sent to a WishBox backend because none exists. Browser extensions, other scripts with same-origin access, or a person with access to the browser profile can read or alter local state; therefore this storage is not a security boundary.

## Implemented safeguards

- Synthetic, clearly labeled demo content; no real user accounts, invitations, uploads, analytics, or payment flow.
- Bounded local-state parser (100 wishes, bounded identifiers/text), duplicate-ID and invalid-status rejection.
- No remote fonts/images; original local SVG assets.
- Next.js response headers: `nosniff`, frame denial, restrictive referrer policy, disabled unused camera/microphone/geolocation, and same-origin opener policy.
- Noindex metadata for the not-yet-launched prototype.
- FAQ and page copy explain that demo content is local and that the product is not a live multi-user service.
- Reduced-motion support and keyboard focus visibility.

## Important limitations / not assessed as production controls

- No authentication, session, server authorization, RLS, database, API, invitation token, rate limiting, audit log, or shared abuse protection.
- No server-side draw transaction, cryptographic entropy, idempotency, or concurrency guarantee. Browser `Math.random()` only provides an illustrative fair selection among pending demo entries.
- No private object storage or upload/content scanning.
- No CSP nonce policy. A production CSP must be designed and tested with the deployed Next.js rendering mode; do not copy a permissive development CSP.
- No TLS termination, HSTS configuration, deployment isolation, monitoring, backup, or restore test configured in this repository.
- No formal legal review, production privacy notice, operator contact, retention schedule, or regulatory assessment.

## Pre-production security gate

Before real users/data: choose the operator, hosting and data region; create a detailed PII/data-flow inventory; add verified auth and server-side authorization; design and test RLS and private media policies; use cryptographic hashed invitations and transactional member caps; enforce database draw locks/idempotency; add shared rate limits and abuse monitoring; validate image bytes/size/metadata; isolate payment-provider verification; establish deletion/export and backups; run tests with member/non-member identities; review dependencies and legal documents. Do not waive these gates because the visual prototype passes its unit tests.
