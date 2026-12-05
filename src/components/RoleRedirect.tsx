import { Navigate } from 'react-router-dom'
import { useProfile } from '@/hooks/useProfile'
import { useSession } from '@/hooks/useSession'
import { getAppRoutes, getHostSurface, superAdminUrl } from '@/lib/domains'
import { isSupabaseConfigured } from '@/lib/supabase'

/** Mengarahkan user langsung ke dashboard sesuai role & subdomain aktif */
export default function RoleRedirect() {
  const { session, loading: sessionLoading } = useSession()
  const { isSuperAdmin, loading: profileLoading } = useProfile()
  const surface = getHostSurface()
  const routes = getAppRoutes(surface)

  if (!isSupabaseConfigured || (!sessionLoading && !session)) {
    return <Navigate to={routes.login} replace />
  }

  if (sessionLoading || (session && profileLoading)) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#F6F8FB] text-sm text-neutral-500">
        Mengarahkan ke dashboard Anda…
      </div>
    )
  }

  if (surface === 'app' && isSuperAdmin) {
    window.location.replace(superAdminUrl('/'))
    return null
  }

  return <Navigate to={isSuperAdmin ? routes.superadmin : routes.invitations} replace />
}
