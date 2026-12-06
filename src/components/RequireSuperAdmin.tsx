import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { LogOut, ShieldAlert } from 'lucide-react'
import { useProfile } from '@/hooks/useProfile'
import { useSession } from '@/hooks/useSession'
import { appUrl, getAppRoutes, isSplitDomainMode } from '@/lib/domains'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'

export default function RequireSuperAdmin({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate()
  const { session, loading: sessionLoading } = useSession()
  const { profile, isSuperAdmin, loading: profileLoading } = useProfile()
  const [signingOut, setSigningOut] = useState(false)
  const routes = getAppRoutes()

  if (!isSupabaseConfigured) {
    return <Navigate to={routes.login} replace />
  }

  if (sessionLoading || profileLoading) {
    return <div className="p-8 text-center text-sm text-neutral-500">Memeriksa akses super admin…</div>
  }

  if (!session) {
    return <Navigate to={routes.login} replace />
  }

  async function handleSwitchAccount() {
    setSigningOut(true)
    await supabase.auth.signOut()
    navigate(routes.login, { replace: true })
  }

  if (!isSuperAdmin) {
    const activeEmail = session.user.email || profile?.email || 'Akun tidak dikenal'
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-neutral-50 px-6 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600">
          <ShieldAlert size={24} />
        </div>
        <h1 className="mt-4 text-lg font-semibold text-neutral-900">Akses Ditolak</h1>
        <p className="mt-1 max-w-md text-xs leading-relaxed text-neutral-500">
          Halaman ini khusus untuk Super Admin SAISFI. Saat ini browser di subdomain ini sedang login sebagai{' '}
          <strong className="text-neutral-800">{activeEmail}</strong>{' '}
          (role: <code className="rounded bg-neutral-200/70 px-1 py-0.5 text-[11px]">{profile?.role ?? 'belum terdaftar'}</code>).
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            disabled={signingOut}
            onClick={handleSwitchAccount}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#111315] px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-neutral-800 disabled:opacity-60"
          >
            <LogOut size={14} />
            {signingOut ? 'Mengeluarkan akun…' : 'Ganti Akun / Login Super Admin'}
          </button>

          {isSplitDomainMode() ? (
            <a
              href={appUrl('/invitations')}
              className="rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
            >
              Buka Dashboard Customer
            </a>
          ) : (
            <Link
              to={routes.invitations}
              className="rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
            >
              Buka Dashboard Customer
            </Link>
          )}
        </div>
      </div>
    )
  }

  return <>{children}</>
}
