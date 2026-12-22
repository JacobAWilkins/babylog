# BabyLog portfolio audit

## Baseline · 2026-12-22

Branch portfolio/babylog-reliability starts at ed36c9c. Results describe the working tree, including nine pre-existing modified files and untracked additions including src/mobile.css and STORAGE_BUCKET_SETUP.sql. Those edits remain outside the audit commit. Review them separately before relying on a clean checkout to reproduce this baseline.

Ran in a temporary directory with copies of src, public, index.html, package manifests and Vite, Jest and Babel configs, linked installed node_modules and unset both Supabase Vite variables. No .env copied or backend used. macOS arm64, Node 25.5.0 via nvm. Default Node 15.6.0 falls outside installed Vite's engine range.

| Check | Result |
| --- | --- |
| npm test -- --runInBand | 22 of 24 suites passed. All 246 collected tests passed. ActivityForm and BabyProfile failed during import because Jest/Babel cannot evaluate import.meta.env in src/lib/supabaseClient.js. |
| npm run build | Blocked loading vite.config.js. node_modules/@esbuild/darwin-arm64/bin contains only “esbuild 2” and “esbuild 3”. The expected esbuild executable is missing. |
| Lint and CI | package.json has no lint script. No .github/workflows directory. |
| Local integration | Docker CLI present. No supabase or psql on PATH, no project Supabase CLI or versioned migrations. No live policies verified. |

## Findings

- **Data loss** — src/utils/cloudSync.js lines 30–88 trims the oldest ten entries at 50, clears the queue on quota errors and treats unreadable data as empty. Lines 480–515 count resolved failures as successes. A failed upsert can enqueue again and then be erased by the final clear. A concurrent enqueue can also disappear.
- **Account isolation** — The same queue key serves all users. Replay passes the current user ID instead of checking the queued owner. Deletes lack an owner. Upserts conflict on id, which helps duplicate delivery but cannot prevent stale snapshot overwrites. No persisted retry schedule or per-operation failure display was evident in cloudSync.js or src/App.jsx.
- **Demo isolation** — src/App.jsx checks the session, subscribes to auth changes, migrates local data, issues direct database calls and renders Vercel Analytics. src/lib/supabaseClient.js creates the client at import time. A simulated session alone could expose existing browser data or trigger writes.
- **Authorization** — database_schema.sql defines owner policies. caregivers_schema.sql replaces them and references babies from caregivers and caregivers from babies, risking recursive policy evaluation. Activity reads also allow matching user_id independently of active membership. Test former caregivers against rows they authored. The untracked STORAGE_BUCKET_SETUP.sql proposes private user-prefixed objects and optional caregiver reads. src/utils/storageService.js caches signed URLs, so test new requests separately from already issued URLs.

## Prioritized implementation plan

1. Restore dependencies with npm ci in an isolated clean checkout using a supported Node release. Recheck the working tree's Vite terser setting against declared dependencies. Mock the client boundary in Jest, establish lint and add clean-install CI. Resolve the existing working tree separately.
2. Build an explicitly labeled static demo using a build-time adapter, deterministic fictional fixtures and in-memory state. Exclude real auth, browser data migration, storage and analytics. Test with network blocked and prepopulated browser storage. Capture screenshots from that build only.
3. Persist user-scoped operations before acknowledging saves. Reject overflow visibly, quarantine malformed and unattributed legacy records, serialize replay and acknowledge individual successes. Use stable IDs, ordered deletes, bounded exponential backoff and visible pending, failed and retry controls. Test restart, reconnect, duplicates, concurrent writes, quota, overflow, transient failures, invalid input and account switches.
4. Establish a disposable local Supabase stack from reviewed migrations only. Exercise authenticated requests with synthetic users and objects. Verify persisted rows after denied writes. Never target hosted services.

| Actor | Babies and activities | Private storage |
| --- | --- | --- |
| Owner | Own CRUD, manage invitations | Own upload, read, delete |
| Invited caregiver | Deny pending, then enforce active role for reads and mutations | Deny pending, verify explicit sharing scope after acceptance |
| Unrelated user | Deny reads and writes, including forged baby IDs | Deny listing, signing, upload and delete across prefixes |
| Revoked caregiver | Deny former shared access including authored rows and queued replay | Deny new reads and signing, document outstanding URL lifetime |

5. Publish setup and fixture instructions, an architecture diagram, design tradeoffs, limitations and reproducible screenshot steps in the README. Require full tests, lint, build and local policy checks before PR handoff.
