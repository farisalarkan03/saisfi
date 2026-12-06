import { useEffect, useState } from 'react'
import { getAppRoutes, getHostSurface, isSplitDomainMode, superAdminUrl } from '@/lib/domains'
import { sessionReady, supabase } from '@/lib/supabase'

export interface Profile {
  id: string
  email: string | null
  full_name: string | null
  avatar_url: string | null
  role: 'customer' | 'superadmin'
  plan: 'free' | 'pro' | 'unlimited'
  created_at: string
}

/** Tentukan rute tujuan setelah login berdasarkan role di tabel profiles */
export async function getRoleRedirectPath(userId: string): Promise<string> {
  const surface = getHostSurface()
  const routes = getAppRoutes(surface)
  const { data } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', userId)
    .maybeSingle()

  if (surface === 'superadmin') return routes.superadmin
  if (surface === 'app') {
    if (data?.role === 'superadmin') {
      const dest = superAdminUrl('/')
      if (isSplitDomainMode()) {
        const { data: sData } = await supabase.auth.getSession()
        const s = sData.session
        if (s?.access_token && s?.refresh_token) {
          const hash = new URLSearchParams({
            handoff_at: s.access_token,
            handoff_rt: s.refresh_token,
          }).toString()
          return `${dest}#${hash}`
        }
      }
      return dest
    }
    return routes.invitations
  }
  return data?.role === 'superadmin' ? routes.superadmin : routes.invitations
}

export function useProfile() {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [initialDone, setInitialDone] = useState(false)
  const [currentUserId, setCurrentUserId] = useState<string | null>(null)
  const [resolvedUserId, setResolvedUserId] = useState<string | null>(null)

  useEffect(() => {
    let active = true

    async function fetchProfile(userId: string | undefined) {
      const uid = userId ?? null
      if (!active) return
      setCurrentUserId(uid)
      if (!uid) {
        setProfile(null)
        setResolvedUserId(null)
        setInitialDone(true)
        return
      }
      const { data } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', uid)
        .maybeSingle()
      if (active) {
        setProfile((data as Profile | null) ?? null)
        setResolvedUserId(uid)
        setInitialDone(true)
      }
    }

    sessionReady
      .then(() => supabase.auth.getSession())
      .then(({ data }) => {
        fetchProfile(data.session?.user.id)
      })

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      fetchProfile(session?.user.id)
    })

    return () => {
      active = false
      sub.subscription.unsubscribe()
    }
  }, [])

  const loading = !initialDone || currentUserId !== resolvedUserId
  const isSuperAdmin = profile?.role === 'superadmin'

  return { profile, loading, isSuperAdmin }
}
