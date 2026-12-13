# Plan 003: Verify media magic bytes, fix audio MIME fallback, and unify image public origin

> **Executor instructions**: Follow this plan step by step. Run every
> verification command and confirm the expected result before moving to the
> next step. If anything in the "STOP conditions" section occurs, stop and
> report — do not improvise. When done, update the status row for this plan
> in `plans/README.md` — unless a reviewer dispatched you and told you they
> maintain the index.
>
> **Drift check (run first)**: `git diff --stat 00dcc43..HEAD -- functions/api/media.ts`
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

`functions/api/media.ts` trusts the client-supplied `Content-Type` header (`rawFile.type`) and filename extension (`rawFile.name`) without inspecting file magic bytes, allowing authenticated users to upload disguised non-media files into their R2 quota. In addition, line 261 falls back to `'audio/mpeg'` for `.ogg` and `.wav` files when `rawFile.type` is missing, and line 321 constructs image URLs with `new URL(request.url).origin` instead of `getMediaPublicOrigin(request.url)` (producing dashboard-origin URLs like `https://app.saisfi.my.id/media/...` instead of `https://saisfi.my.id/media/...`).

## Current state

- `functions/api/media.ts` — Cloudflare Pages Function handling `GET`, `POST`, and `DELETE` for `/api/media`.
- Audio MIME fallback at `functions/api/media.ts:261`:
```ts
    const contentType = ALLOWED_AUDIO_TYPES[lowerMime] ? lowerMime : ext === 'm4a' ? 'audio/mp4' : 'audio/mpeg'
```
- Image validation & URL construction at `functions/api/media.ts:297-327`:
```ts
  const lowerMime = rawFile.type.toLowerCase()
  const ext = ALLOWED_IMAGE_TYPES[lowerMime]
  if (!ext) {
    return Response.json({ error: 'Format gambar harus WebP, JPG, atau PNG.' }, { status: 400 })
  }
...
  const origin = new URL(request.url).origin
  return Response.json({
    ok: true,
    key,
    url: `${origin}/media/${key}`,
    size: putImage.size,
  })
```
- `getMediaPublicOrigin(request.url)` is already defined in `functions/api/media.ts` and used at lines `153` and `280`.

## Commands you will need

| Purpose | Command | Expected on success |
|---|---|---|
| Typecheck Functions | `npm run typecheck:functions` | exit 0, no errors |
| Build & Typecheck App | `npm run build` | exit 0 |
| Tests | `npx vitest run` | all pass |

## Scope

**In scope** (the only files you should modify):
- `functions/api/media.ts`
- `functions/api/media.test.ts` (create)

**Out of scope** (do NOT touch, even though they look related):
- `functions/media/[[key]].ts` — public R2 read handler already sets `nosniff` and `sandbox` CSP.

## Git workflow

- Branch: `advisor/003-media-magic-bytes-and-origin`
- Commit style: `fix(media): validate magic bytes, fix audio mime fallback, and use public origin for images`
- Do NOT push or open a PR unless instructed.

## Steps

### Step 1: Add pure magic-byte inspection helpers in `functions/api/media.ts`

Add and export two pure helpers `detectImageFormat(bytes: Uint8Array): 'webp' | 'jpg' | 'png' | null` and `detectAudioFormat(bytes: Uint8Array): 'mp3' | 'm4a' | 'ogg' | 'wav' | null`:
- **Images**:
  - PNG: `89 50 4E 47 0D 0A 1A 0A`
  - JPEG: `FF D8 FF`
  - WebP: `RIFF` at offset 0–3 (`52 49 46 46`) and `WEBP` at offset 8–11 (`57 45 42 50`)
- **Audio**:
  - OGG: `OggS` (`4F 67 67 53`)
  - WAV: `RIFF` at 0–3 and `WAVE` at 8–11 (`57 41 56 45`)
  - M4A: `ftyp` at offset 4–7 (`66 74 79 70`)
  - MP3: `ID3` (`49 44 33`) or MPEG frame sync `FF FB` / `FF F3` / `FF F2` / `FF E3`

Read `const bytes = new Uint8Array(await rawFile.arrayBuffer())` (safe since max size is already checked: 2 MB for images, 12 MB for audio), verify the leading bytes match the declared extension, and pass `bytes` to `MEDIA_BUCKET.put(key, bytes, ...)` instead of `rawFile.stream()` (avoiding double-reading a consumed stream).

**Verify**: `npm run typecheck:functions` → exit 0.

### Step 2: Fix `.ogg`/`.wav` MIME fallback and image public origin

1. At `functions/api/media.ts:261`, map `ext` cleanly using a lookup map:
   `{ mp3: 'audio/mpeg', m4a: 'audio/mp4', ogg: 'audio/ogg', wav: 'audio/wav' }[ext]` when `ALLOWED_AUDIO_TYPES[lowerMime]` is missing.
2. At `functions/api/media.ts:321`, replace `const origin = new URL(request.url).origin` with `const origin = getMediaPublicOrigin(request.url)`.

**Verify**: `npm run typecheck:functions && npm run build` → exit 0.

### Step 3: Add unit tests in `functions/api/media.test.ts`

Test `detectImageFormat` and `detectAudioFormat` with valid headers for WebP/JPEG/PNG/MP3/M4A/OGG/WAV and spoofed text/HTML headers (`<html>...`), verifying spoofed payloads return `null`.

**Verify**: `npx vitest run functions/api/media.test.ts` → all tests pass.

## Test plan

- File: `functions/api/media.test.ts`
- Cases: valid magic bytes for all 7 allowed formats, plus rejection of HTML/plain-text bytes disguised as PNG/MP3.
- Verification: `npx vitest run` → all tests pass.

## Done criteria

- [ ] `npm run typecheck:functions` exits 0
- [ ] `npm run build` exits 0
- [ ] `npx vitest run` exits 0 with `functions/api/media.test.ts` passing
- [ ] `grep -rn "new URL(request.url).origin" functions/api/media.ts` returns no matches
- [ ] No files outside `functions/api/media.ts`, `functions/api/media.test.ts`, and `plans/README.md` are modified (`git status`)
- [ ] `plans/README.md` status row updated

## STOP conditions

Stop and report back (do not improvise) if:
- `functions/api/media.ts:242-328` does not match the excerpts above.
- `npm run typecheck:functions` fails twice after a reasonable fix attempt.

## Maintenance notes

- If new image or audio formats (e.g. AVIF) are added to `ALLOWED_IMAGE_TYPES` or `ALLOWED_AUDIO_TYPES`, their magic-byte signatures must be added to `detectImageFormat` / `detectAudioFormat` as well.
