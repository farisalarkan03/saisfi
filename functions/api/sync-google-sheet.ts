interface Env {
  SUPABASE_URL?: string
  VITE_SUPABASE_URL?: string
  SUPABASE_ANON_KEY?: string
  VITE_SUPABASE_ANON_KEY?: string
  SUPABASE_SERVICE_ROLE_KEY?: string
}

interface CustomFormRow {
  id: string
  owner_id: string
  title: string
  slug: string
  fields: { id: string; label: string }[]
  settings: {
    googleSheetWebhookUrl?: string
    autoSyncSheet?: boolean
  } | null
}

interface CustomSubmissionRow {
  id: string
  form_id: string
  status_tag: string
  data: Record<string, unknown>
  notes: string
  created_at: string
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function cleanEnv(val?: string): string {
  return (val ?? '').replace(/[\r\n]/g, '').trim().replace(/^["']|["']$/g, '').trim()
}

/**
 * Validasi SSRF: hanya izinkan endpoint Google Apps Script Web App resmi.
 */
export function isAllowedGoogleScriptUrl(rawUrl?: string | null): boolean {
  if (!rawUrl) return false
  try {
    const parsed = new URL(rawUrl.trim())
    const host = parsed.hostname.toLowerCase()
    return (
      parsed.protocol === 'https:' &&
      (host === 'script.google.com' || host === 'script.googleusercontent.com')
    )
  } catch {
    return false
  }
}

async function postToGoogleScript(webhookUrl: string, payload: unknown): Promise<{ ok: boolean; status: number }> {
  const res = await fetch(webhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(8000),
  })
  return { ok: res.ok, status: res.status }
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  try {
    const supabaseUrl = cleanEnv(env.SUPABASE_URL || env.VITE_SUPABASE_URL).replace(/\/+$/, '')
    const supabaseAnonKey = cleanEnv(env.SUPABASE_ANON_KEY || env.VITE_SUPABASE_ANON_KEY)
    const supabaseServiceKey = cleanEnv(env.SUPABASE_SERVICE_ROLE_KEY)

    if (!supabaseUrl || !supabaseAnonKey || !supabaseServiceKey) {
      return Response.json(
        { error: 'Konfigurasi server Supabase belum lengkap.' },
        { status: 501 },
      )
    }

    const serviceHeaders: Record<string, string> = {
      apikey: supabaseServiceKey,
      'Content-Type': 'application/json',
    }
    if (supabaseServiceKey.startsWith('eyJ')) {
      serviceHeaders.Authorization = `Bearer ${supabaseServiceKey}`
    }

    const body = await request
      .json<{
        mode?: 'submission' | 'test' | 'sync_all'
        formId?: string
        submissionId?: string
      }>()
      .catch(() => ({ mode: undefined, formId: undefined, submissionId: undefined }))

    // 1. Auto-sync 1 baris setelah kiriman form publik
    if (body.mode === 'submission') {
      if (!body.formId || !UUID_RE.test(body.formId) || !body.submissionId || !UUID_RE.test(body.submissionId)) {
        return Response.json({ error: 'Parameter formId atau submissionId tidak valid.' }, { status: 400 })
      }

      const [formRes, subRes] = await Promise.all([
        fetch(
          `${supabaseUrl}/rest/v1/custom_forms?id=eq.${encodeURIComponent(body.formId)}&select=id,owner_id,title,slug,fields,settings`,
          { headers: serviceHeaders, signal: AbortSignal.timeout(6000) },
        ),
        fetch(
          `${supabaseUrl}/rest/v1/custom_form_submissions?id=eq.${encodeURIComponent(body.submissionId)}&form_id=eq.${encodeURIComponent(body.formId)}&select=id,form_id,status_tag,data,notes,created_at`,
          { headers: serviceHeaders, signal: AbortSignal.timeout(6000) },
        ),
      ])

      if (!formRes.ok || !subRes.ok) {
        return Response.json({ error: 'Gagal memuat data formulir.' }, { status: 500 })
      }

      const forms = await formRes.json<CustomFormRow[]>()
      const subs = await subRes.json<CustomSubmissionRow[]>()
      const form = forms[0]
      const sub = subs[0]

      if (!form || !sub) {
        return Response.json({ error: 'Data kiriman tidak ditemukan.' }, { status: 404 })
      }

      const webhookUrl = form.settings?.googleSheetWebhookUrl
      if (!form.settings?.autoSyncSheet || !isAllowedGoogleScriptUrl(webhookUrl)) {
        return Response.json({ ok: true, skipped: true })
      }

      const result = await postToGoogleScript(webhookUrl!, {
        event: 'form_submission',
        formTitle: form.title,
        formSlug: form.slug,
        fields: (form.fields ?? []).map((f) => f.label),
        rows: [
          {
            id: sub.id,
            created_at: sub.created_at,
            status_tag: sub.status_tag,
            notes: sub.notes,
            data: sub.data,
          },
        ],
      })

      return Response.json({ ok: result.ok, status: result.status })
    }

    // 2. Manual test / sync_all dari dashboard (wajib login & pemilik form)
    const authHeader = request.headers.get('Authorization')
    if (!authHeader?.startsWith('Bearer ')) {
      return Response.json({ error: 'Token login tidak ditemukan.' }, { status: 401 })
    }

    const userRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: { apikey: supabaseAnonKey, Authorization: authHeader },
      signal: AbortSignal.timeout(8000),
    })
    if (!userRes.ok) {
      return Response.json({ error: 'Sesi login tidak valid.' }, { status: 401 })
    }
    const authUser = await userRes.json<{ id?: string }>()
    if (!authUser?.id || !UUID_RE.test(authUser.id)) {
      return Response.json({ error: 'Akun tidak valid.' }, { status: 401 })
    }

    if (!body.formId || !UUID_RE.test(body.formId)) {
      return Response.json({ error: 'formId tidak valid.' }, { status: 400 })
    }

    const formRes = await fetch(
      `${supabaseUrl}/rest/v1/custom_forms?id=eq.${encodeURIComponent(body.formId)}&select=id,owner_id,title,slug,fields,settings`,
      { headers: serviceHeaders, signal: AbortSignal.timeout(6000) },
    )
    if (!formRes.ok) {
      return Response.json({ error: 'Gagal memuat form.' }, { status: 500 })
    }
    const forms = await formRes.json<CustomFormRow[]>()
    const form = forms[0]
    if (!form) {
      return Response.json({ error: 'Form tidak ditemukan.' }, { status: 404 })
    }
    if (form.owner_id.toLowerCase() !== authUser.id.toLowerCase()) {
      return Response.json({ error: 'Akses ditolak untuk formulir ini.' }, { status: 403 })
    }

    const webhookUrl = form.settings?.googleSheetWebhookUrl
    if (!isAllowedGoogleScriptUrl(webhookUrl)) {
      return Response.json(
        {
          error:
            'URL Google Apps Script tidak valid. Harus diawali https://script.google.com/macros/...',
        },
        { status: 400 },
      )
    }

    if (body.mode === 'test') {
      const sampleData: Record<string, string> = {}
      for (const f of form.fields ?? []) {
        sampleData[f.label] = `Contoh ${f.label}`
      }
      const result = await postToGoogleScript(webhookUrl!, {
        event: 'test_connection',
        formTitle: form.title,
        formSlug: form.slug,
        fields: (form.fields ?? []).map((f) => f.label),
        rows: [
          {
            id: 'test-row',
            created_at: new Date().toISOString(),
            status_tag: 'Baru',
            notes: 'Tes koneksi dari SAISFI Form Builder',
            data: sampleData,
          },
        ],
      })
      if (!result.ok) {
        return Response.json(
          { error: `Google Apps Script merespons HTTP ${result.status}. Pastikan akses Web App diset ke "Anyone".` },
          { status: 502 },
        )
      }
      return Response.json({ ok: true, synced: 1 })
    }

    // sync_all (maksimal 200 baris terbaru)
    const subsRes = await fetch(
      `${supabaseUrl}/rest/v1/custom_form_submissions?form_id=eq.${encodeURIComponent(form.id)}&order=created_at.asc&limit=200&select=id,form_id,status_tag,data,notes,created_at`,
      { headers: serviceHeaders, signal: AbortSignal.timeout(8000) },
    )
    if (!subsRes.ok) {
      return Response.json({ error: 'Gagal memuat baris respons.' }, { status: 500 })
    }
    const rows = await subsRes.json<CustomSubmissionRow[]>()
    const result = await postToGoogleScript(webhookUrl!, {
      event: 'sync_all',
      formTitle: form.title,
      formSlug: form.slug,
      fields: (form.fields ?? []).map((f) => f.label),
      rows: rows.map((r) => ({
        id: r.id,
        created_at: r.created_at,
        status_tag: r.status_tag,
        notes: r.notes,
        data: r.data,
      })),
    })

    if (!result.ok) {
      return Response.json(
        { error: `Gagal mengirim ke Google Sheets (HTTP ${result.status}).` },
        { status: 502 },
      )
    }

    return Response.json({ ok: true, synced: rows.length })
  } catch (err) {
    console.error('[sync-google-sheet] Error:', err)
    return Response.json(
      { error: 'Terjadi kesalahan saat menyinkronkan ke Google Sheets.' },
      { status: 500 },
    )
  }
}
