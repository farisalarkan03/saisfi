# Plan 001: Enforce pending order state and persist gateway_ref errors in create-payment

> **Executor instructions**: Follow this plan step by step. Run every
> verification command and confirm the expected result before moving to the
> next step. If anything in the "STOP conditions" section occurs, stop and
> report — do not improvise. When done, update the status row for this plan
> in `plans/README.md` — unless a reviewer dispatched you and told you they
> maintain the index.
>
> **Drift check (run first)**: `git diff --stat 00dcc43..HEAD -- functions/api/create-payment.ts`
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

In `functions/api/create-payment.ts`, orders with `payment_status` equal to `'expired'`, `'failed'`, or `'cancelled'` currently fall past the `paid` and `pending` checks and call Fintar again using the exact same `Idempotency-Key` (`saisfi-order-${order.id}-${order.plan_code}-${expectedAmount}`). Additionally, if the `PATCH` that writes `gateway_ref` and `checkout_url` to Supabase fails, the handler only logs `console.error` and still returns HTTP `200 { ok: true }`, leaving `orders.gateway_ref` null in the database. Rejecting non-pending orders with HTTP 409 and failing loudly when persistence fails prevents dead checkout sessions and orphaned payment records.

## Current state

- `functions/api/create-payment.ts` — Cloudflare Pages Function (`onRequestPost`) that authenticates the user, validates the `orders` row and referral quota, calls Fintar `/v1/transactions`, and persists `gateway_ref` + `checkout_url`.
- Lines `225–234`:
```ts
    if (order.payment_status === 'paid') {
      return Response.json({ ok: true, alreadyPaid: true })
    }
    if (order.checkout_url && order.payment_status === 'pending' && isAllowedFintarUrl(order.checkout_url)) {
      return Response.json({
        ok: true,
        checkoutUrl: order.checkout_url,
        gatewayRef: order.gateway_ref,
      })
    }
```
- Lines `339–359`:
```ts
    // 4. Simpan gateway_ref & checkout_url ke tabel orders
    const saveRes = await fetch(`${supabaseUrl}/rest/v1/orders?id=eq.${encodeURIComponent(order.id)}`, {
      method: 'PATCH',
      headers: serviceHeaders,
      body: JSON.stringify({
        payment_method: 'fintar_qris',
        gateway_ref: gatewayId,
        checkout_url: checkoutUrl,
      }),
      signal: AbortSignal.timeout(8000),
    })
    if (!saveRes.ok) {
      console.error('[create-payment] Gagal menyimpan gateway_ref:', saveRes.status)
    }

    return Response.json({
      ok: true,
      checkoutUrl,
      qrString,
      gatewayRef: gatewayId,
      livemode: Boolean(inner.livemode ?? fintarData.livemode),
    })
```
- Repo conventions: Errors return `Response.json({ error: '<Indonesian user message>' }, { status: <4xx|5xx> })` — see `functions/api/create-payment.ts:243,250-253`.

## Commands you will need

| Purpose | Command | Expected on success |
|---|---|---|
| Typecheck Functions | `npm run typecheck:functions` | exit 0, no errors |
| Build & Typecheck App | `npm run build` | exit 0 |
| Tests | `npx vitest run` | all pass |

## Scope

**In scope** (the only files you should modify):
- `functions/api/create-payment.ts`
- `functions/api/create-payment.test.ts` (create)

**Out of scope** (do NOT touch, even though they look related):
- `functions/api/payment-webhook.ts` — webhook handler is separate.
- `src/components/UpgradePlanModal.tsx` — client polling is handled separately.
- Database migrations in `supabase/migrations/`.

## Git workflow

- Branch: `advisor/001-create-payment-status-and-persist`
- Commit style: conventional commits, e.g. `fix(payment): reject non-pending orders and fail on gateway_ref persist error`
- Do NOT push or open a PR unless instructed.

## Steps

### Step 1: Reject non-pending orders before calling Fintar

In `functions/api/create-payment.ts`, immediately after `if (order.payment_status === 'paid') { ... }` (line 227), add an explicit guard:
```ts
    if (order.payment_status !== 'pending') {
      return Response.json(
        { error: 'Status pesanan tidak lagi aktif. Silakan buat pesanan baru.' },
        { status: 409 },
      )
    }
```

**Verify**: `npm run typecheck:functions` → exit 0, no errors.

### Step 2: Return HTTP 502 when persisting `gateway_ref` fails

In `functions/api/create-payment.ts`, update `if (!saveRes.ok)` (lines 349–351) so it logs the status and returns a 502 error response instead of falling through to `return Response.json({ ok: true, ... })`:
```ts
    if (!saveRes.ok) {
      console.error('[create-payment] Gagal menyimpan gateway_ref:', saveRes.status)
      return Response.json(
        { error: 'Transaksi berhasil dibuat di gateway, tetapi gagal menyimpan referensi pesanan. Silakan coba lagi.' },
        { status: 502 },
      )
    }
```

**Verify**: `npm run typecheck:functions && npm run build` → exit 0.

### Step 3: Add unit tests for `onRequestPost` status and persistence guards

Create `functions/api/create-payment.test.ts` (modeled after `src/lib/domains.test.ts` using `vitest` `describe`, `it`, `expect`, `vi.stubGlobal('fetch', ...)`):
- Mock `fetch` to return an authenticated user from `/auth/v1/user` and an `orders` row from `/rest/v1/orders`.
- Test case 1: `payment_status: 'expired'` returns HTTP `409` and does NOT call `https://api.fintar.id/v1/transactions`.
- Test case 2: `payment_status: 'pending'` where Fintar succeeds (`200`) and Supabase `PATCH` returns `500` returns HTTP `502` (not `200`).
- Test case 3: `payment_status: 'pending'` where Fintar succeeds and `PATCH` returns `200` returns HTTP `200` with `ok: true` and `gatewayRef`.

**Verify**: `npx vitest run functions/api/create-payment.test.ts` → all 3 tests pass.

## Test plan

- File: `functions/api/create-payment.test.ts`
- Cases: non-pending (`expired`/`failed`) order rejection (409), failed `PATCH` persistence (502), happy path pending order (200).
- Verification: `npx vitest run` → all existing 17 tests + 3 new tests pass.

## Done criteria

- [ ] `npm run typecheck:functions` exits 0
- [ ] `npm run build` exits 0
- [ ] `npx vitest run` exits 0 with 3 new passing tests in `functions/api/create-payment.test.ts`
- [ ] No files outside `functions/api/create-payment.ts`, `functions/api/create-payment.test.ts`, and `plans/README.md` are modified (`git status`)
- [ ] `plans/README.md` status row updated

## STOP conditions

Stop and report back (do not improvise) if:
- `functions/api/create-payment.ts` lines `225–234` or `339–359` do not match the excerpts above.
- `vitest` does not pick up `functions/api/*.test.ts` due to `vite.config.ts` test include/environment configuration (report the config mismatch instead of editing `vite.config.ts`).
- `npm run typecheck:functions` fails twice after a reasonable fix attempt.

## Maintenance notes

- If `create-payment.ts` later supports regenerating a new Fintar session for `expired` orders, it must generate a fresh `Idempotency-Key` (e.g. including an attempt counter) rather than reusing `order.id + plan_code + expectedAmount`.
- Reviewer should verify that `functions/api/create-payment.test.ts` stubs `fetch` cleanly and restores globals in `afterEach`.
