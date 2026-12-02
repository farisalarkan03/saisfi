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

export function useProfile() {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user || !active) {
        setLoading(false)
        return
      }
      const { data } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single()
      if (active) {
        setProfile(data as Profile | null)
        setLoading(false)
      }
    })
    return () => { active = false }
  }, [])

  const isSuperAdmin = profile?.role === 'superadmin'

  return { profile, loading, isSuperAdmin }
}
