import { useEffect } from 'react'
import { Navigate } from 'react-router-dom'
import { useProfile } from '@/hooks/useProfile'
import { useSession } from '@/hooks/useSession'
import { getAppRoutes, getHostSurface, redirectToSuperAdminWithSession } from '@/lib/domains'
import { isSupabaseConfigured } from '@/lib/supabase'

/** Mengarahkan user langsung ke dashboard sesuai role & subdomain aktif */
export default function RoleRedirect() {
  const { session, loading: sessionLoading } = useSession()
  const { isSuperAdmin, loading: profileLoading } = useProfile()
  const surface = getHostSurface()
  const routes = getAppRoutes(surface)
  const shouldRedirectToAdminDomain =
    !sessionLoading && !profileLoading && Boolean(session) && surface === 'app' && isSuperAdmin

  useEffect(() => {
    if (shouldRedirectToAdminDomain) {
      redirectToSuperAdminWithSession(session, '/')
    }
  }, [shouldRedirectToAdminDomain, session])

  if (!isSupabaseConfigured || (!sessionLoading && !session)) {
    return <Navigate to={routes.login} replace />
  }

  if (sessionLoading || (session && profileLoading) || shouldRedirectToAdminDomain) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#F6F8FB] text-sm text-neutral-500">
        Mengarahkan ke dashboard Anda…
      </div>
    )
  }

  return <Navigate to={isSuperAdmin ? routes.superadmin : routes.invitations} replace />
}
