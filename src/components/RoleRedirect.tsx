import { Navigate } from 'react-router-dom'
import { useProfile } from '@/hooks/useProfile'
import { useSession } from '@/hooks/useSession'
import { isSupabaseConfigured } from '@/lib/supabase'

/** Mengarahkan user langsung ke dashboard sesuai role (superadmin -> /superadmin, customer -> /admin/invitations) */
export default function RoleRedirect() {
  const { session, loading: sessionLoading } = useSession()
  const { isSuperAdmin, loading: profileLoading } = useProfile()

  if (!isSupabaseConfigured) {
    return <Navigate to="/admin/login" replace />
  }

  if (sessionLoading || (session && profileLoading)) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#F6F8FB] text-sm text-neutral-500">
        Mengarahkan ke dashboard Anda…
      </div>
    )
  }

  if (!session) {
    return <Navigate to="/admin/login" replace />
  }

  return <Navigate to={isSuperAdmin ? '/superadmin' : '/admin/invitations'} replace />
}
