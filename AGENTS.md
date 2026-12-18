<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Project: Medical Chemist Record Management Portal (multi-tenant SaaS)

Implements SRS v2.0: one Next.js app + shared MySQL, strict per-store tenant isolation.
Stack: Next.js 16 (App Router), TypeScript, Drizzle ORM (MySQL), Zod, Argon2id, AES-256-GCM, TOTP MFA, Cloudinary authenticated assets.

### Commands
- `npm run dev` — dev server
- `npm run typecheck` — `tsc --noEmit`
- `npm run lint` — eslint
- `npm run build` — production build
- `npm test` — unit tests (`tsx --test tests/unit/*.test.ts`)
- `npm run db:generate` / `npm run db:migrate` — Drizzle migrations (needs DATABASE_URL)
- `npm run db:seed` — create Platform Super Admin (needs SUPER_ADMIN_EMAIL + SUPER_ADMIN_PASSWORD)
- `docker compose up -d` — local MySQL 8.4 on :3306

### Required env (.env)
DATABASE_URL, ENCRYPTION_KEY (64-hex, outside MySQL — encrypts Cloudinary secrets), ENCRYPTION_KEY_VERSION, APP_ISSUER.

### Security invariants (do not break)
- Tenant context comes ONLY from session → membership → active store; never trust client store_id/role/created_by.
- Cross-tenant resource access must return 404 (non-disclosing), never 403-with-existence.
- Cloudinary API secrets encrypted at rest, never returned/logged; bill images are `type: "authenticated"` and served only via `/api/uploads/[recordId]` after record+tenant+ownership check.
- Platform routes require `isPlatformAdmin` AND `mfaEnabled`; privileged record view requires `reason` and is audited.
- Cloudinary SDK config is process-global — all provider calls go through the mutex in `src/lib/cloudinary/provider.ts`.

### Known feature gaps (deferred — user wants these later)
- Forgot-password: active users who lose their password are locked out; setup links only work for `invited` users. Plan: admin-assisted reset link first (reuses setup-token infra), self-service email reset later once SMTP exists.
- No email delivery — invites/setup links are copy-paste manual; needs SMTP integration.
- Store switcher UI: `POST /api/auth/context` exists but no UI for users with multiple memberships.
- Session management UI (view/revoke active sessions).
- Per-record audit/history view (audit_logs are global only).
- Chemist records list capped at 100, no pagination.
- Duplicate-submission warning (same customer + Aadhaar).
- CSV export, print-friendly record view, doctor/prescription fields (domain-dependent), soft-delete retention policy.
