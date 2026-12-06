import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getRoleRedirectPath } from '@/hooks/useProfile'
import { useSession } from '@/hooks/useSession'
import { appUrl, isSplitDomainMode, superAdminUrl } from '@/lib/domains'
import { supabase } from '@/lib/supabase'

/**
 * Jika callback OAuth jatuh ke '/', langsung arahkan sesuai role (superadmin / admin).
 * Mengembalikan session untuk dipakai halaman, serta `redirecting` saat pengalihan berjalan.
 */
export function useAuthCallbackRedirect() {
  const { session, loading } = useSession()
  const navigate = useNavigate()
  const [redirecting, setRedirecting] = useState(false)
  const sawAuthCallback = useRef(
    typeof window !== 'undefined' &&
      (window.location.search.includes('code=') || window.location.hash.includes('access_token=')),
  )

  useEffect(() => {
    if (!sawAuthCallback.current) return
    if (loading) {
      setRedirecting(true)
      return
    }
    if (!session?.user) {
      setRedirecting(false)
      return
    }
    setRedirecting(true)
    if (isSplitDomainMode()) {
      supabase
        .from('profiles')
        .select('role')
        .eq('id', session.user.id)
        .maybeSingle()
        .then(
          ({ data }) => {
            window.location.replace(data?.role === 'superadmin' ? superAdminUrl('/') : appUrl('/'))
          },
          () => setRedirecting(false),
        )
      return
    }
    getRoleRedirectPath(session.user.id)
      .then((dest) => {
        navigate(dest, { replace: true })
      })
      .catch(() => setRedirecting(false))
  }, [session, loading, navigate])

  return { session, redirecting }
}
