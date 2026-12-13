# Plan 005: Lazy-load route components and dynamically import xlsx

> **Executor instructions**: Follow this plan step by step. Run every
> verification command and confirm the expected result before moving to the
> next step. If anything in the "STOP conditions" section occurs, stop and
> report — do not improvise. When done, update the status row for this plan
> in `plans/README.md` — unless a reviewer dispatched you and told you they
> maintain the index.
>
> **Drift check (run first)**: `git diff --stat 00dcc43..HEAD -- src/App.tsx src/lib/excel.ts src/pages/admin/GuestsPage.tsx`
> If any in-scope file changed since this plan was written, compare the
> "Current state" excerpts against the live code before proceeding; on a
> mismatch, treat it as a STOP condition.

## Status

- **Priority**: P2
- **Effort**: S
- **Risk**: LOW
- **Depends on**: none
- **Category**: perf
- **Planned at**: commit `00dcc43`, 2026-12-13

## Why this matters

`src/App.tsx:8-27` statically imports 18 of 19 route components (including `BuilderPage`, `SuperAdminPage`, `GuestsPage`, `CheckInPage`, `PagesListPage`, and `ExamplesPage`), and `src/lib/excel.ts:1` statically imports `xlsx` (~492 KB gzipped ~160 KB). As a result, every public visitor loading `/` or a wedding invitation `/:invSlug` downloads and parses >1.3 MB of admin-only JavaScript. Lazy-loading route components and dynamically importing `xlsx` on user action cuts initial bundle size for public visitors without changing any runtime behavior.

## Current state

- `src/App.tsx:8-27`:
```ts
import InvitationLanding from '@/pages/InvitationLanding'
import LandingShell from '@/components/helpchat/LandingShell'
import LandingPage from '@/pages/LandingPage'
import PageLanding from '@/pages/PageLanding'
import BuilderPage from '@/pages/admin/BuilderPage'
import CheckInPage from '@/pages/admin/CheckInPage'
import GuestsPage from '@/pages/admin/GuestsPage'
import InvitationsPage from '@/pages/admin/InvitationsPage'
import LoginPage from '@/pages/admin/LoginPage'
import NewInvitationPage from '@/pages/admin/NewInvitationPage'
import PagesListPage from '@/pages/admin/PagesListPage'
import SuperAdminPage from '@/pages/superadmin/SuperAdminPage'
import NotFound from '@/pages/NotFound'
import CustomPageView from '@/pages/public/CustomPageView'
import ExamplesPage from '@/pages/public/ExamplesPage'
import InvitationPage from '@/pages/public/InvitationPage'
import LegalPage from '@/pages/public/LegalPage'
import SharedGuestsPage from '@/pages/public/SharedGuestsPage'

const PageEditorPage = lazy(() => import('@/pages/admin/PageEditorPage'))
```
- `src/lib/excel.ts:1,35,76-92`:
  - `import * as XLSX from 'xlsx'` at line 1.
  - `parseGuestsBuffer(buf: ArrayBuffer)` at line 35 (called by `parseGuestsFile` at line 77).
  - `downloadGuestTemplate()` at line 80 (called at `src/pages/admin/GuestsPage.tsx:477`).
  - `exportGuestsToExcel(guests: GuestRow[], invSlug: string)` at line 92 (called at `src/pages/admin/GuestsPage.tsx:502`).

## Commands you will need

| Purpose | Command | Expected on success |
|---|---|---|
| Build & Bundle check | `npm run build` | exit 0; `dist/assets/index-*.js` substantially smaller than 1,305 kB |
| Typecheck Functions | `npm run typecheck:functions` | exit 0 |
| Tests | `npx vitest run` | all pass |

## Scope

**In scope** (the only files you should modify):
- `src/App.tsx`
- `src/lib/excel.ts`
- `src/pages/admin/GuestsPage.tsx` (only if awaiting `downloadGuestTemplate` / `exportGuestsToExcel` requires `async` or error handling)

**Out of scope** (do NOT touch, even though they look related):
- `src/sections/registry.ts` — splitting section renderers from editors is a separate plan.
- `src/pageBuilder/presets.ts` — template catalog structure stays unchanged.

## Git workflow

- Branch: `advisor/005-lazy-routes-and-dynamic-xlsx`
- Commit style: `perf(bundle): lazy-load route pages and dynamic-import xlsx`
- Do NOT push or open a PR unless instructed.

## Steps

### Step 1: Lazy-load route page components in `src/App.tsx`

Convert the static page imports in `src/App.tsx:8-25` (keeping `LandingShell` or wrapping `<Routes>` in a top-level `<Suspense fallback={...}>` with the existing centered `Loader2` spinner) to `lazy(() => import(...))`:
- Admin/SuperAdmin routes: `BuilderPage`, `CheckInPage`, `GuestsPage`, `InvitationsPage`, `LoginPage`, `NewInvitationPage`, `PagesListPage`, `SuperAdminPage`.
- Public routes: `InvitationLanding`, `PageLanding`, `ExamplesPage`, `LegalPage`, `SharedGuestsPage`, `CustomPageView`, `InvitationPage`, `NotFound` (keep `LandingPage` either static or lazy — if static, `/` renders with zero extra chunk waterfall; lazy-loading all non-`/` routes is ideal).
- Wrap the `<Routes>` tree in `<Suspense fallback={...}>` on all 3 surfaces (`app`, `superadmin`, `public/unified`).

**Verify**: `npm run build` → exit 0; verify multiple route chunks are emitted under `dist/assets/`.

### Step 2: Dynamically import `xlsx` in `src/lib/excel.ts`

1. Remove the top-level `import * as XLSX from 'xlsx'` from `src/lib/excel.ts:1`.
2. Make `parseGuestsBuffer`, `downloadGuestTemplate`, and `exportGuestsToExcel` `async` and load `const XLSX = await import('xlsx')` inside each function.
3. Update `src/pages/admin/GuestsPage.tsx:477,502` if needed so `onClick={() => void downloadGuestTemplate()}` / `onClick={() => void exportGuestsToExcel(guests, inv.slug)}` typechecks cleanly.

**Verify**: `npm run build && npx vitest run` → exit 0, all tests pass, and `xlsx-*.js` is no longer a static dependency of the main entry chunk.

## Test plan

- Verify `npx vitest run` passes all existing tests.
- Verify `npm run build` emits separate chunks for `BuilderPage`, `SuperAdminPage`, `GuestsPage`, `CheckInPage`, `PagesListPage`, and `xlsx` (without `index-*.js` exceeding 1 MB).

## Done criteria

- [ ] `npm run build` exits 0 with split route chunks and smaller main `index-*.js`
- [ ] `npx vitest run` exits 0
- [ ] `grep -rn "from 'xlsx'" src/` returns no static top-level imports
- [ ] No files outside `src/App.tsx`, `src/lib/excel.ts`, `src/pages/admin/GuestsPage.tsx`, and `plans/README.md` are modified (`git status`)
- [ ] `plans/README.md` status row updated

## STOP conditions

Stop and report back (do not improvise) if:
- `src/App.tsx` or `src/lib/excel.ts` does not match the excerpts above.
- Any test in `npx vitest run` imports `parseGuestsBuffer` synchronously without `await` (check and report instead of rewriting unrelated test suites).

## Maintenance notes

- Keep `LandingPage` static (or preload it) if you want zero extra round-trip on `/` first paint; keep all admin/editor routes lazy so public invitation visitors never download editor code.
