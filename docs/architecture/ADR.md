# Architecture decisions

## ADR-001: Deliver a local-only experience before provisioning services

- **Status:** Accepted for prototype `0.1.0`.
- **Context:** The workspace had no existing implementation, service configuration, credentials, or deployment authorization.
- **Decision:** Use Next.js App Router with server-rendered marketing/policy pages and one isolated client component for the demo. Persist synthetic demo state in a versioned browser-local key. Do not introduce auth, database, storage, realtime, payments, or analytics SDKs without configuration and authorization.
- **Consequences:** The experience is immediately runnable and has no external data transfer or service cost. It is not a multi-user product; local browser state is not secret and can be cleared or modified by the user. Cross-device state, enforceable permissions, server-side randomness, transactional guarantees, and cloud backups are absent.
- **Revisit when:** Product scope and operator are confirmed, service region and data processing are assessed, credentials are supplied, and a backend threat model and migration plan are approved.

## ADR-002: Use system fonts and original local SVG artwork

- **Status:** Accepted.
- **Context:** Remote font/image hosts add network dependencies and unclear data transfer for an otherwise standalone prototype.
- **Decision:** Use system font stacks and repository-authored SVGs.
- **Consequences:** No font download or third-party image request; exact typography varies by OS.

## ADR-003: Native Node test runner for pure demo rules

- **Status:** Accepted.
- **Context:** The starter project had no test framework. Adding a framework solely for a small, pure module would increase dependency and maintenance cost.
- **Decision:** Use Node's built-in test runner with Node 24 type stripping to test TypeScript demo-domain functions.
- **Consequences:** Unit tests require a Node runtime supporting `--experimental-strip-types`; browser, integration, concurrency, and database/RLS tests are not provided.
