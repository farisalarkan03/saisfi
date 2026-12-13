# Plan 002: Harden sanitizeCustomCss against CSS comment and backslash-escape bypasses

> **Executor instructions**: Follow this plan step by step. Run every
> verification command and confirm the expected result before moving to the
> next step. If anything in the "STOP conditions" section occurs, stop and
> report — do not improvise. When done, update the status row for this plan
> in `plans/README.md` — unless a reviewer dispatched you and told you they
> maintain the index.
>
> **Drift check (run first)**: `git diff --stat 00dcc43..HEAD -- src/pageBuilder/tokens.ts src/pageBuilder/pageBuilder.test.ts`
> If any in-scope file changed since this plan was written, compare the
> "Current state" excerpts against the live code before proceeding; on a
> mismatch, treat it as a STOP condition.

## Status

- **Priority**: P1
- **Effort**: S
- **Risk**: LOW
- **Depends on**: none
- **Category**: security
- **Planned at**: commit `00dcc43`, 2026-12-13

## Why this matters

`sanitizeCustomCss` in `src/pageBuilder/tokens.ts` filters `@import`, `url()`, `expression()`, and `position: fixed` before `src/pageBuilder/PageRenderer.tsx:71` injects the CSS into `<style>{safeCss}</style>` on published `/p/:slug` pages. Because it does not strip CSS comments (`/* ... */`) or normalize/reject CSS backslash escapes (`\75 rl(...)`, `@im\port`), authors can bypass the filter to trigger external HTTPS fetches (visitor tracking) or render fixed-position overlays over SAISFI UI.

## Current state

- `src/pageBuilder/tokens.ts` — defines design tokens and `sanitizeCustomCss()` (lines `58–79`).
- Excerpt from `src/pageBuilder/tokens.ts:62-79`:
```ts
export function sanitizeCustomCss(raw?: string | null): string {
  if (!raw) return ''
  let clean = raw
  // Loop sampai tidak ada lagi tag <style> / </style> bersarang (mis. "</sty</style>le>")
  while (/<\/?style/i.test(clean)) {
    clean = clean.replace(/<\/?style[^>]*>/gi, '')
  }
  return clean
    .replace(/@import\b[^;]*;?/gi, '')
    .replace(/expression\s*\([^)]*\)/gi, '')
    .replace(/-moz-binding\s*:[^;]*;?/gi, '')
    .replace(/behavior\s*:[^;]*;?/gi, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/vbscript\s*:/gi, '')
    .replace(/url\s*\([^)]*\)/gi, 'none')
    .replace(/position\s*:\s*fixed\b/gi, 'position: relative')
    .slice(0, 12000)
}
```
- Existing tests live in `src/pageBuilder/pageBuilder.test.ts:18-28`.

## Commands you will need

| Purpose | Command | Expected on success |
|---|---|---|
| Unit tests | `npx vitest run src/pageBuilder/pageBuilder.test.ts` | all pass |
| Build & Typecheck | `npm run build` | exit 0 |

## Scope

**In scope** (the only files you should modify):
- `src/pageBuilder/tokens.ts`
- `src/pageBuilder/pageBuilder.test.ts`

**Out of scope** (do NOT touch, even though they look related):
- `src/pageBuilder/PageRenderer.tsx` — already calls `sanitizeCustomCss(settings?.customCss)`.
- `public/_headers` — CSP headers remain unchanged.

## Git workflow

- Branch: `advisor/002-harden-custom-css-sanitizer`
- Commit style: `fix(security): strip CSS comments and backslash escapes in sanitizeCustomCss`
- Do NOT push or open a PR unless instructed.

## Steps

### Step 1: Strip CSS comments and CSS backslash escapes before blocklist filtering

In `src/pageBuilder/tokens.ts:62-79`:
1. Strip CSS comments (`clean = clean.replace(/\/\*[\s\S]*?\*\//g, '')`) before the `</style>` loop and blocklist replacements.
2. Decode or strip CSS backslash escapes (e.g., `clean = clean.replace(/\\[0-9a-f]{1,6}\s?|\\/gi, '')`) so obfuscated keywords like `@im\port`, `\75 rl(...)`, or `pos\69 tion: fixed` are exposed to the blocklist.
3. Also block `@font-face\b` and `image-set\s*\(` alongside `@import` and `url(`.
4. Keep the `.slice(0, 12000)` length cap at the end.

**Verify**: `npm run build` → exit 0.

### Step 2: Add bypass regression tests to `src/pageBuilder/pageBuilder.test.ts`

In `src/pageBuilder/pageBuilder.test.ts` (around line 28), add test assertions verifying `sanitizeCustomCss` neutralizes:
- Comment-split keywords: `u/*x*/rl(https://evil.test/a)`, `position: /*x*/ fixed`, `@im/*x*/port "https://evil.test";`
- Backslash-escaped keywords: `\75 rl(https://evil.test/b)`, `@im\port "https://evil.test";`, `pos\69 tion: fixed`
- `image-set(url(https://evil.test/c) 1x)`
- Valid CSS like `.hero { color: #111; padding: 16px; }` still passes through intact.

**Verify**: `npx vitest run src/pageBuilder/pageBuilder.test.ts` → all tests pass.

## Test plan

- File: `src/pageBuilder/pageBuilder.test.ts`
- Cases: comment-split `url()`/`@import`/`position: fixed`, hex/backslash escapes, `image-set()`, and valid CSS preservation.
- Verification: `npx vitest run` → all tests pass.

## Done criteria

- [ ] `npm run build` exits 0
- [ ] `npx vitest run src/pageBuilder/pageBuilder.test.ts` exits 0 with new bypass tests passing
- [ ] No files outside `src/pageBuilder/tokens.ts`, `src/pageBuilder/pageBuilder.test.ts`, and `plans/README.md` are modified (`git status`)
- [ ] `plans/README.md` status row updated

## STOP conditions

Stop and report back (do not improvise) if:
- `src/pageBuilder/tokens.ts:62-79` does not match the excerpt above.
- Stripping backslashes breaks legitimate CSS `content: ""` escape sequences in existing templates (check `BUILTIN_PAGE_TEMPLATES` in `src/pageBuilder/presets.ts` if unsure, and report).

## Maintenance notes

- If custom CSS support is ever expanded to allow `@font-face` or external `url()`, move to a full CSS AST parser (e.g. `css-tree`) with an explicit property/at-rule allowlist rather than regex filtering.
