import { useEffect, useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { Heart, Loader2 } from 'lucide-react'
import { getAppRoutes, getHostSurface, publicUrl, redirectToSuperAdminWithSession } from '@/lib/domains'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import { getRoleRedirectPath, useProfile } from '@/hooks/useProfile'
import { useSession } from '@/hooks/useSession'

export default function LoginPage() {
  const { session, loading } = useSession()
  const { isSuperAdmin, loading: profileLoading } = useProfile()
  const navigate = useNavigate()
  const surface = getHostSurface()
  const routes = getAppRoutes(surface)
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)

  const shouldHandoffToSuperAdmin =
    !loading && !profileLoading && Boolean(session) && surface === 'app' && isSuperAdmin

  useEffect(() => {
    if (shouldHandoffToSuperAdmin) {
      redirectToSuperAdminWithSession(session, '/')
    }
  }, [shouldHandoffToSuperAdmin, session])

  if (!loading && session) {
    if (profileLoading || shouldHandoffToSuperAdmin) {
      return (
        <div className="flex min-h-dvh items-center justify-center bg-neutral-50 text-sm text-neutral-500">
          Mengarahkan ke dashboard…
        </div>
      )
    }
    const dest =
      surface === 'superadmin'
        ? routes.superadmin
        : surface === 'app'
          ? routes.invitations
          : isSuperAdmin
            ? routes.superadmin
            : routes.invitations
    return <Navigate to={dest} replace />
  }

  async function handleGoogleLogin() {
    if (!isSupabaseConfigured) {
      setError('Konfigurasi Supabase belum disetel saat build (.env / Environment Variables)')
      return
    }
    setGoogleLoading(true)
    setError(null)
    const { error: err } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}${routes.adminHome}`,
        queryParams: {
          prompt: 'select_account',
        },
      },
    })
    if (err) {
      setGoogleLoading(false)
      setError(err.message)
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!isSupabaseConfigured) {
      setError('Konfigurasi Supabase belum disetel saat build (.env / Environment Variables)')
      return
    }
    setSubmitting(true)
    setError(null)
    setInfo(null)

    if (mode === 'login') {
      const { data, error: err } = await supabase.auth.signInWithPassword({ email, password })
      if (err) {
        setSubmitting(false)
        setError(err.message)
      } else {
        const dest = data.user ? await getRoleRedirectPath(data.user.id) : routes.invitations
        setSubmitting(false)
        if (dest.startsWith('http')) window.location.replace(dest)
        else navigate(dest, { replace: true })
      }
    } else {
      const { data, error: err } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName.trim() || email.split('@')[0] },
          emailRedirectTo: `${window.location.origin}${routes.adminHome}`,
        },
      })
      if (err) {
        setSubmitting(false)
        setError(err.message)
      } else if (data.session && data.user) {
        const dest = await getRoleRedirectPath(data.user.id)
        setSubmitting(false)
        if (dest.startsWith('http')) window.location.replace(dest)
        else navigate(dest, { replace: true })
      } else {
        setSubmitting(false)
        setInfo('Pendaftaran berhasil! Silakan cek email Anda untuk konfirmasi akun.')
      }
    }
  }

  return (
    <div className="flex min-h-dvh items-center justify-center bg-[#F6F8FB] px-4 py-10">
      <div className="w-full max-w-sm rounded-[24px] border border-black/[0.04] bg-white p-7 shadow-[0_2px_14px_rgba(0,0,0,0.04)]">
        <div className="mb-6 flex flex-col items-center text-center">
          <a href={publicUrl('/')} className="flex h-11 w-11 items-center justify-center rounded-full bg-[#D9F95F] text-[#111315] shadow-sm">
            <Heart size={20} className="fill-[#111315]" />
          </a>
          <h1 className="mt-3 text-xl font-semibold text-neutral-900">
            {mode === 'login' ? 'Masuk ke SAISFI' : 'Daftar Akun SAISFI'}
          </h1>
          <p className="mt-1 text-xs text-neutral-500">Kelola undangan dan daftar tamu pernikahan</p>
        </div>

        {!isSupabaseConfigured && (
          <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
            Variabel <code className="font-mono">VITE_SUPABASE_URL</code> dan{' '}
            <code className="font-mono">VITE_SUPABASE_ANON_KEY</code> belum terbaca saat build
            (cek <code className="font-mono">.env</code> lokal atau Environment Variables di
            Cloudflare lalu deploy ulang).
          </div>
        )}

        {/* Google OAuth */}
        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={googleLoading}
          className="flex w-full items-center justify-center gap-2.5 rounded-lg border border-neutral-300 bg-white px-4 py-2.5 text-sm font-medium text-neutral-800 transition hover:bg-neutral-50 disabled:opacity-50"
        >
          {googleLoading ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
          )}
          Lanjutkan dengan Google
        </button>

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-neutral-200" />
          <span className="text-[11px] text-neutral-400 uppercase">atau</span>
          <div className="h-px flex-1 bg-neutral-200" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <label className="block space-y-1">
              <span className="text-xs font-medium text-neutral-700">Nama Lengkap</span>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Nama Anda"
                className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
              />
            </label>
          )}

          <label className="block space-y-1">
            <span className="text-xs font-medium text-neutral-700">Email</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="email@contoh.com"
              className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-medium text-neutral-700">Password</span>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
            />
          </label>

          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}
          {info && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-700">{info}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#D9F95F] px-4 py-2.5 text-sm font-bold text-[#111315] hover:brightness-95 disabled:opacity-50"
          >
            {submitting && <Loader2 size={15} className="animate-spin" />}
            {submitting ? 'Memproses…' : mode === 'login' ? 'Masuk' : 'Daftar'}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-neutral-500">
          {mode === 'login' ? 'Belum punya akun?' : 'Sudah punya akun?'}{' '}
          <button
            type="button"
            onClick={() => {
              setMode(mode === 'login' ? 'register' : 'login')
              setError(null)
              setInfo(null)
            }}
            className="font-semibold text-neutral-900 hover:underline"
          >
            {mode === 'login' ? 'Daftar sekarang' : 'Masuk'}
          </button>
        </p>
      </div>
    </div>
  )
}
