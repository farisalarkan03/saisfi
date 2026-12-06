import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'

export interface Profile {
  id: string
  email: string | null
  full_name: string | null
  avatar_url: string | null
  role: 'customer' | 'superadmin'
  plan: 'free' | 'pro' | 'unlimited'
  created_at: string
}

import { getAppRoutes, getHostSurface, superAdminUrl } from '@/lib/domains'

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
    return data?.role === 'superadmin' ? superAdminUrl('/') : routes.invitations
  }
  return data?.role === 'superadmin' ? routes.superadmin : routes.invitations
}

export function useProfile() {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true

    async function fetchProfile(userId: string | undefined) {
      if (!userId) {
        if (active) {
          setProfile(null)
          setLoading(false)
        }
        return
      }
      setLoading(true)
      const { data } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle()
      if (active) {
        setProfile((data as Profile | null) ?? null)
        setLoading(false)
      }
    }

    supabase.auth.getSession().then(({ data }) => {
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

  const isSuperAdmin = profile?.role === 'superadmin'

  return { profile, loading, isSuperAdmin }
}
