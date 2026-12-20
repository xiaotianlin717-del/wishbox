# Production deployment status

## Status: BLOCKED — not deployed

No hosting account, project authorization, verified operator domain, database, authentication project, storage service, production secrets, GitHub remote, or budget approval was available in the workspace. No deployment has been attempted, and there is no verified live URL.

The current app is a local-only prototype. Publishing it does not make it a multi-user product and must not be presented as one.

## Required decisions and inputs

1. Confirm legal operator, audience/age policy, intended region and service/data residency.
2. Select a hosting provider and authorize project creation; provide a verified domain if needed.
3. Select and provision a supported PostgreSQL/Auth/Storage provider and separate development, preview and production projects.
4. Configure auth callback/redirect URLs, private storage, environment secrets, backup/restore and monitoring.
5. Implement and independently test backend schema, RLS, RPC transactions, invites, deletion/export and abuse controls.
6. Prepare operator-specific privacy/terms, support and incident response; complete required legal/regulatory review.
7. Obtain explicit authorization before any paid resource, domain purchase, external account connection, or production data operation.

## Before enabling production traffic

- Add only server-side secrets to the host's secret manager; never expose service-role keys as `NEXT_PUBLIC_*`.
- Run migrations against a disposable test project first; take and verify a restorable backup before production changes.
- Add deployment-specific CSP/nonces, HTTPS/HSTS, shared rate limiting, telemetry minimization, alerting and rollback procedures.
- Complete the security, privacy, integration, concurrency and two-user end-to-end gates in the product plan.
- Deploy from a protected branch after CI passes, then verify the actual HTTPS URL, headers, auth, database policies and core user flows.

No setup command in this document creates cloud resources or incurs charges.
