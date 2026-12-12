# MistakeDNA v1.9.1 — Billing, Premium Zone and Admin Control Center

## Included

- Free, Premium, Pro and Elite plans (UZS, 30-day periods).
- Public plan comparison at `/plans` and authenticated subscription center at `/app/billing`.
- Premium Zone at `/app/premium`; backend denies access to Free accounts.
- Manual receipt checkout: PNG, JPEG or PDF, maximum 5 MB, SHA-256 duplicate detection.
- Demo settlement available only when `NODE_ENV` is not `production`; it never charges money.
- A no-renewal flag at period end and lazy expiry/activation on entitlement checks (no automatic recurring charge is integrated).
- 30-day answer and AI-analysis quotas, enforced by the backend.
- Admin Control Center at `/app/admin`, with payment review, plan price management, account moderation, moderation queue and audit log.
- Seven additive collections plus `billingUsage`; legacy collections are retained.

## Default prices (editable, not final commercial approval)

| Plan | Monthly price |
|---|---:|
| Free | 0 UZS |
| Premium | 29,000 UZS |
| Pro | 59,000 UZS |
| Elite | 99,000 UZS |

## Important deployment notes

1. `.env` was not edited. No production environment variables or credentials are required by this patch.
2. No production database, Render service, Vercel project, or live deployment was changed.
3. MongoDB creates the new collections when first written. Existing documents are not migrated or rewritten.
4. PostgreSQL users must review and apply `backend/migrations/postgres/002_billing_admin_additive.sql` to a staging database first. The server now expects the new tables when PostgreSQL mode is selected. Do not apply it to production without a separate approval and backup.
5. Admin accounts cannot be created through public registration. After the owner separately approves the exact account, run from the backend working directory: `node scripts/promote-admin.js existing-user@example.com` against the intended environment. This command was not run.
6. Payment processing is manual receipt review only. No payment gateway or real card charge is integrated. Demo settlement is disabled in production.
7. Receipt file bytes are stored in the database as base64. For a larger commercial deployment, move receipt objects to private object storage with signed, short-lived admin access URLs and a retention policy.
8. Run the full test suite and production build after installing dependencies on the project computer. In this build environment, `mongoose` and `next` dependencies were unavailable; a complete production build could not be verified.

## Local verification

- `node --check backend/src/billing.js`
- `node --check backend/src/server.js`
- `npm run check:structure`
- Backend tests excluding `test/postgres-storage.test.js`: 102 passed, 0 failed, 1 skipped.
- Frontend source tests: 29 passed, 0 failed.
- Full backend suite is blocked here by missing `mongoose`; do not interpret the skipped/blocked storage integration as a pass.

## Safety and data preservation

- No legacy collection is dropped, truncated or renamed.
- Existing attempts and results remain unchanged.
- Existing users default to Free until a subscription exists.
- Admin promotion is a separate manual operation and requires owner approval.
- Production migrations and deployments remain pending separate approval.

## Security hardening follow-up (prepared in this patch)

- New receipt uploads are encrypted with AES-256-GCM. Configure `MISTAKEDNA_RECEIPT_ENCRYPTION_KEY` as a 32-byte key encoded as 64 hex characters or Base64. Do not commit this value. If it is absent or invalid, new receipt uploads fail closed with HTTP 503. Existing legacy `dataBase64` receipts remain readable for backward compatibility and should be migrated in a separately backed-up maintenance window.
- Staging demo checkout is disabled by default. To enable it only on a staging deployment, set `MISTAKEDNA_DEPLOYMENT_ENV=staging` and `MISTAKEDNA_MEMBERSHIP_TEST_MODE=true`. Production must use `MISTAKEDNA_DEPLOYMENT_ENV=production` and must never receive the staging marker.
- Admin bootstrap is guarded by `MISTAKEDNA_DEPLOYMENT_ENV=staging` and `MISTAKEDNA_ALLOW_ADMIN_BOOTSTRAP=staging-only`, then requires an exact interactive confirmation. Register the target account normally before promotion. This script was not run as part of this patch.
- Admin accounts cannot be suspended by another Admin through the moderation endpoint.
- Telegram photo-only support messages are accepted as issue tickets.

No `.env` file, live database, deployed service, or Production environment was modified by this patch. Existing legacy receipts are not automatically rewritten. Cross-process atomic quota enforcement and payment-review transactions still require storage-layer transaction/unique-constraint support and are not claimed as resolved here.
