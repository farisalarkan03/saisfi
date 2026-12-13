const vitestPkg = 'vitest'
const { afterEach, describe, expect, it, vi } = (await import(vitestPkg)) as {
  afterEach: (fn: () => void) => void
  describe: (name: string, fn: () => void) => void
  expect: (actual: unknown) => {
    toBe: (expected: unknown) => void
    toHaveLength: (expected: number) => void
  }
  it: (name: string, fn: () => Promise<void> | void) => void
  vi: {
    spyOn: (obj: typeof globalThis, method: 'fetch') => {
      mockImplementation: (fn: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>) => {
        mock: { calls: [RequestInfo | URL, RequestInit?][] }
      }
    }
    restoreAllMocks: () => void
  }
}
import { onRequestPost } from './create-payment'

const ORDER_ID = '11111111-1111-4111-8111-111111111111'

const TEST_ENV = {
  SUPABASE_URL: 'https://example.supabase.co',
  SUPABASE_ANON_KEY: 'test-anon-key',
  SUPABASE_SERVICE_ROLE_KEY: 'eyJtest-service-key',
  FINTAR_API_KEY: 'test-fintar-key',
}

function makeOrder(paymentStatus: string) {
  return {
    id: ORDER_ID,
    user_id: 'user-1',
    invitation_id: null,
    plan_code: 'silver',
    service_mode: 'self_service',
    amount_idr: 50000,
    base_amount_idr: 50000,
    discount_idr: 0,
    referral_code: null,
    payment_status: paymentStatus,
    checkout_url: null,
    gateway_ref: null,
  }
}

function makeRequest(ip: string) {
  return new Request('https://app.saisfi.my.id/api/create-payment', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer header.payload.signature',
      'Content-Type': 'application/json',
      'CF-Connecting-IP': ip,
    },
    body: JSON.stringify({ orderId: ORDER_ID }),
  })
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

describe('create-payment', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('returns 409 for expired orders without calling Fintar', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
      if (url.endsWith('/auth/v1/user')) {
        return jsonResponse({ id: 'user-1', email: 'user@example.com' }) as unknown as Awaited<ReturnType<typeof fetch>>
      }
      if (url.includes('/rest/v1/orders')) {
        return jsonResponse([makeOrder('expired')]) as unknown as Awaited<ReturnType<typeof fetch>>
      }
      throw new Error(`Unexpected fetch URL: ${url}`)
    })

    const res = await onRequestPost({
      request: makeRequest('10.0.0.1'),
      env: TEST_ENV,
    } as unknown as Parameters<typeof onRequestPost>[0])

    expect(res.status).toBe(409)
    const fintarCalls = fetchMock.mock.calls.filter(([input]) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
      return url.includes('fintar.id')
    })
    expect(fintarCalls).toHaveLength(0)
  })

  it('returns 502 when Fintar succeeds but Supabase PATCH fails', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
      const method = init?.method ?? 'GET'
      if (url.endsWith('/auth/v1/user')) {
        return jsonResponse({ id: 'user-1', email: 'user@example.com' }) as unknown as Awaited<ReturnType<typeof fetch>>
      }
      if (url.includes('/rest/v1/orders') && method === 'GET') {
        return jsonResponse([makeOrder('pending')]) as unknown as Awaited<ReturnType<typeof fetch>>
      }
      if (url === 'https://api.fintar.id/v1/transactions') {
        return jsonResponse({
          id: 'gw-123',
          checkout_url: 'https://checkout.fintar.id/pay/gw-123',
        }) as unknown as Awaited<ReturnType<typeof fetch>>
      }
      if (url.includes('/rest/v1/orders') && method === 'PATCH') {
        return jsonResponse({ error: 'db error' }, 500) as unknown as Awaited<ReturnType<typeof fetch>>
      }
      throw new Error(`Unexpected fetch: ${method} ${url}`)
    })

    const res = await onRequestPost({
      request: makeRequest('10.0.0.2'),
      env: TEST_ENV,
    } as unknown as Parameters<typeof onRequestPost>[0])

    expect(res.status).toBe(502)
  })

  it('returns 200 with ok and gatewayRef when Fintar and Supabase PATCH succeed', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
      const method = init?.method ?? 'GET'
      if (url.endsWith('/auth/v1/user')) {
        return jsonResponse({ id: 'user-1', email: 'user@example.com' }) as unknown as Awaited<ReturnType<typeof fetch>>
      }
      if (url.includes('/rest/v1/orders') && method === 'GET') {
        return jsonResponse([makeOrder('pending')]) as unknown as Awaited<ReturnType<typeof fetch>>
      }
      if (url === 'https://api.fintar.id/v1/transactions') {
        return jsonResponse({
          id: 'gw-456',
          checkout_url: 'https://checkout.fintar.id/pay/gw-456',
        }) as unknown as Awaited<ReturnType<typeof fetch>>
      }
      if (url.includes('/rest/v1/orders') && method === 'PATCH') {
        return jsonResponse({}, 200) as unknown as Awaited<ReturnType<typeof fetch>>
      }
      throw new Error(`Unexpected fetch: ${method} ${url}`)
    })

    const res = await onRequestPost({
      request: makeRequest('10.0.0.3'),
      env: TEST_ENV,
    } as unknown as Parameters<typeof onRequestPost>[0])

    expect(res.status).toBe(200)
    const data = await res.json<{ ok: boolean; gatewayRef: string }>()
    expect(data.ok).toBe(true)
    expect(data.gatewayRef).toBe('gw-456')
  })
})
