import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey)

export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder-anon-key',
)

/**
 * Menangkap handoff sesi lintas subdomain (app.saisfi.my.id -> admin.saisfi.my.id)
 * sebelum hook useSession / useProfile membaca getSession(), sehingga sesi lama
 * milik akun non-superadmin di localStorage admin.saisfi.my.id langsung tergantikan.
 */
export const sessionReady: Promise<void> = (async () => {
  if (typeof window === 'undefined' || !isSupabaseConfigured) return
  const rawHash = window.location.hash
  if (!rawHash || !rawHash.includes('handoff_at=')) return
  const params = new URLSearchParams(rawHash.slice(1))
  const access_token = params.get('handoff_at')
  const refresh_token = params.get('handoff_rt')
  window.history.replaceState(null, '', window.location.pathname + window.location.search)
  if (access_token && refresh_token) {
    try {
      await supabase.auth.setSession({ access_token, refresh_token })
    } catch {
      // Abaikan jika token kedaluwarsa; user akan diarahkan ke halaman login normal
    }
  }
})()
