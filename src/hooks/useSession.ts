import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { sessionReady, supabase } from '@/lib/supabase'

export function useSession() {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    sessionReady
      .then(() => supabase.auth.getSession())
      .then(({ data }) => {
        if (!active) return
        setSession(data.session)
        setLoading(false)
      })
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      if (!active) return
      setSession(s)
      setLoading(false)
    })
    return () => {
      active = false
      sub.subscription.unsubscribe()
    }
  }, [])

  return { session, loading }
}
