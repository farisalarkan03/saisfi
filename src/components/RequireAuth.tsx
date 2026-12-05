import { Navigate } from 'react-router-dom'
import { useSession } from '@/hooks/useSession'
import { getAppRoutes } from '@/lib/domains'
import { isSupabaseConfigured } from '@/lib/supabase'

export default function RequireAuth({ children }: { children: React.ReactNode }) {
  const { session, loading } = useSession()

  if (!isSupabaseConfigured) {
    return (
      <div className="mx-auto max-w-md p-8 text-center">
        <h1 className="text-lg font-semibold text-neutral-900">Supabase Belum Dikonfigurasi</h1>
        <p className="mt-2 text-sm text-neutral-600">
          Salin <code className="rounded bg-neutral-100 px-1.5 py-0.5">.env.example</code> ke{' '}
          <code className="rounded bg-neutral-100 px-1.5 py-0.5">.env</code> dan isi{' '}
          <code className="rounded bg-neutral-100 px-1.5 py-0.5">VITE_SUPABASE_URL</code> serta{' '}
          <code className="rounded bg-neutral-100 px-1.5 py-0.5">VITE_SUPABASE_ANON_KEY</code>.
        </p>
      </div>
    )
  }

  if (loading) return <div className="p-8 text-sm text-neutral-500">Memuat…</div>
  if (!session) return <Navigate to={getAppRoutes().login} replace />
  return <>{children}</>
}
