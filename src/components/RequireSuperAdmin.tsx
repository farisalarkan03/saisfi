import { Link, Navigate } from 'react-router-dom'
import { ShieldAlert } from 'lucide-react'
import { useProfile } from '@/hooks/useProfile'
import { useSession } from '@/hooks/useSession'
import { appUrl, getAppRoutes, isSplitDomainMode } from '@/lib/domains'
import { isSupabaseConfigured } from '@/lib/supabase'

export default function RequireSuperAdmin({ children }: { children: React.ReactNode }) {
  const { session, loading: sessionLoading } = useSession()
  const { isSuperAdmin, loading: profileLoading } = useProfile()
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

  if (!isSuperAdmin) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-neutral-50 px-6 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600">
          <ShieldAlert size={24} />
        </div>
        <h1 className="mt-4 text-lg font-semibold text-neutral-900">Akses Ditolak</h1>
        <p className="mt-1 max-w-sm text-xs text-neutral-500">
          Halaman ini khusus untuk Super Admin SAISFI.
        </p>
        {isSplitDomainMode() ? (
          <a
            href={appUrl('/invitations')}
            className="mt-6 rounded-lg bg-neutral-900 px-4 py-2 text-xs font-medium text-white hover:bg-neutral-800"
          >
            Kembali ke Dashboard
          </a>
        ) : (
          <Link
            to={routes.invitations}
            className="mt-6 rounded-lg bg-neutral-900 px-4 py-2 text-xs font-medium text-white hover:bg-neutral-800"
          >
            Kembali ke Dashboard
          </Link>
        )}
      </div>
    )
  }

  return <>{children}</>
}
