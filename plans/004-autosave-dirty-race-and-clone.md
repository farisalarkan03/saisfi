# Plan 004: Fix autosave dirty race condition and replace double JSON clone in pageBuilder store

> **Executor instructions**: Follow this plan step by step. Run every
> verification command and confirm the expected result before moving to the
> next step. If anything in the "STOP conditions" section occurs, stop and
> report — do not improvise. When done, update the status row for this plan
> in `plans/README.md` — unless a reviewer dispatched you and told you they
> maintain the index.
>
> **Drift check (run first)**: `git diff --stat 00dcc43..HEAD -- src/stores/builderStore.ts src/pages/admin/BuilderPage.tsx src/pageBuilder/store.ts`
> If any in-scope file changed since this plan was written, compare the
> "Current state" excerpts against the live code before proceeding; on a
> mismatch, treat it as a STOP condition.

## Status

- **Priority**: P1
- **Effort**: S
- **Risk**: LOW
- **Depends on**: none
- **Category**: bug
- **Planned at**: commit `00dcc43`, 2026-12-13

## Why this matters

Both `useBuilder` (`src/stores/builderStore.ts:201`) and `usePageBuilderStore` (`src/pageBuilder/store.ts:193`) have `markSaved()` / `markClean()` methods that unconditionally set `dirty: false`. When a user edits a field while the debounced autosave `update` request is in-flight, the resolving request calls `markSaved()`, clearing `dirty` and silently dropping the newer edit. Additionally, `usePageBuilderStore.commitDoc` (`src/pageBuilder/store.ts:195-205`) calls `JSON.parse(JSON.stringify(...))` twice on every keystroke without coalescing, causing input lag on large pages.

## Current state

- `src/stores/builderStore.ts:200-201`:
```ts
    setSaving: (saving) => set({ saving }),
    markSaved: () => set({ dirty: false, saving: false }),
```
- `src/pages/admin/BuilderPage.tsx:324-354`:
```ts
    const t = setTimeout(async () => {
      setSaving(true)
      const { error } = await supabase
        .from('invitations')
        ...
        .eq('id', draft.id)

      if (error) {
        setSaving(false)
        ...
      } else {
        setSaveError(null)
        markSaved()
      }
    }, 1500)
```
- `src/pageBuilder/store.ts:21-23,193-205`:
```ts
function cloneDoc(doc: PageDocument): PageDocument {
  return JSON.parse(JSON.stringify(doc)) as PageDocument
}
...
  markClean: () => set({ dirty: false, saving: false }),

  commitDoc: (updater) => {
    const prev = cloneDoc(get().doc)
    const next = cloneDoc(prev)
    updater(next)
    set((s) => ({
      doc: next,
      past: [...s.past.slice(-(MAX_HISTORY - 1)), prev],
      future: [],
      dirty: true,
    }))
  },
```

## Commands you will need

| Purpose | Command | Expected on success |
|---|---|---|
| Build & Typecheck | `npm run build` | exit 0 |
| Tests | `npx vitest run` | all pass |

## Scope

**In scope** (the only files you should modify):
- `src/stores/builderStore.ts`
- `src/pages/admin/BuilderPage.tsx`
- `src/pageBuilder/store.ts`
- `src/pageBuilder/pageBuilder.test.ts`
- `src/stores/builderStore.test.ts` (create)

**Out of scope** (do NOT touch, even though they look related):
- `src/pages/admin/PageEditorPage.tsx` — keep `markClean(savedVersion?: number)` optional so `PageEditorPage.tsx` remains untouched in this plan.

## Git workflow

- Branch: `advisor/004-autosave-dirty-race-and-clone`
- Commit style: `fix(editor): guard markSaved against mid-flight edits and optimize pageBuilder cloneDoc`
- Do NOT push or open a PR unless instructed.

## Steps

### Step 1: Add monotonic `version` counter to `useBuilder` and guard `markSaved`

In `src/stores/builderStore.ts`:
1. Add `version: number` (initialized to `0`) to the `BuilderState` interface and store state.
2. Increment `version: s.version + 1` in `mutate()` and `patchDraft()` whenever `dirty: true` is set (and reset `version: 0` in `load()`).
3. Update `markSaved: (savedVersion?: number) => set((s) => ({ saving: false, dirty: savedVersion === undefined || s.version === savedVersion ? false : s.dirty }))`.
4. In `src/pages/admin/BuilderPage.tsx:325`, capture `const saveVersion = useBuilder.getState().version` right before `await supabase.from('invitations').update(...)` and pass `markSaved(saveVersion)` at line 352.

**Verify**: `npm run build` → exit 0.

### Step 2: Optimize `cloneDoc` and guard `markClean` in `src/pageBuilder/store.ts`

In `src/pageBuilder/store.ts`:
1. Replace `JSON.parse(JSON.stringify(doc))` in `cloneDoc` with `structuredClone(doc)` (with `JSON.parse(JSON.stringify(doc))` fallback if `typeof structuredClone !== 'function'`).
2. In `commitDoc`, avoid cloning twice when `prev` is already a snapshot: `const prev = get().doc; const next = cloneDoc(prev); updater(next);` (since `updater` only mutates `next`, `prev` remains untouched in `past`).
3. Add `version: number` incremented on every `dirty: true` mutation (`commitDoc`, `replaceDoc`, `setMetaInfo`, `patchSeo`, `patchSettings`, `undo`, `redo`) and update `markClean: (savedVersion?: number) => set((s) => ({ saving: false, dirty: savedVersion === undefined || s.version === savedVersion ? false : s.dirty }))`.

**Verify**: `npm run build && npx vitest run src/pageBuilder/pageBuilder.test.ts` → exit 0, all tests pass.

### Step 3: Add concurrency regression tests

1. Create `src/stores/builderStore.test.ts` testing:
   - `load()` sets `dirty: false`, `version: 0`.
   - `patchMeta()` increments `version` and sets `dirty: true`.
   - Calling `markSaved(oldVersion)` after another `patchMeta()` keeps `dirty: true`, while `markSaved(currentVersion)` sets `dirty: false`.
2. In `src/pageBuilder/pageBuilder.test.ts`, add a test verifying `markClean(oldVersion)` preserves `dirty: true` when `commitDoc` ran after `oldVersion` was captured.

**Verify**: `npx vitest run` → all tests pass.

## Test plan

- Files: `src/stores/builderStore.test.ts` (new), `src/pageBuilder/pageBuilder.test.ts`.
- Cases: `markSaved(staleVersion)` vs `markSaved(currentVersion)`, `markClean(staleVersion)` vs `markClean(currentVersion)`, and `commitDoc` undo/redo integrity with single `structuredClone`.
- Verification: `npx vitest run` → all pass.

## Done criteria

- [ ] `npm run build` exits 0
- [ ] `npx vitest run` exits 0 with new tests in `src/stores/builderStore.test.ts` and `src/pageBuilder/pageBuilder.test.ts`
- [ ] No files outside the in-scope list and `plans/README.md` are modified (`git status`)
- [ ] `plans/README.md` status row updated

## STOP conditions

Stop and report back (do not improvise) if:
- `src/stores/builderStore.ts`, `src/pages/admin/BuilderPage.tsx`, or `src/pageBuilder/store.ts` does not match the excerpts above.
- `structuredClone` throws on non-cloneable properties inside `PageDocument` during tests (if so, stop and report which field is non-cloneable).

## Maintenance notes

- A follow-up in `PageEditorPage.tsx` can pass `usePageBuilderStore.getState().version` to `markClean(saveVersion)` to get the same protection on SAISFI Page autosave.
