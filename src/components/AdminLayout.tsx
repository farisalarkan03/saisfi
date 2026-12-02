import type { ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { LogOut, Heart, ShieldCheck } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useProfile } from '@/hooks/useProfile'

export default function AdminLayout({
  title,
  actions,
  children,
}: {
  title?: string
  actions?: ReactNode
  children: ReactNode
}) {
  const navigate = useNavigate()
  const { isSuperAdmin } = useProfile()

  async function handleLogout() {
    await supabase.auth.signOut()
    navigate('/admin/login')
  }

  return (
    <div className="min-h-dvh bg-neutral-50 text-neutral-900">
      <header className="sticky top-0 z-20 border-b border-neutral-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Link to="/admin/invitations" className="inline-flex items-center gap-2 font-semibold text-neutral-900">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
                <Heart size={16} className="fill-current" />
              </span>
              <span className="text-sm sm:text-base">SAISFI Admin</span>
            </Link>
            {title && (
              <>
                <span className="text-neutral-300">/</span>
                <span className="truncate text-sm font-medium text-neutral-600">{title}</span>
              </>
            )}
          </div>

          <div className="flex items-center gap-2">
            {isSuperAdmin && (
              <Link
                to="/superadmin"
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-100"
              >
                <ShieldCheck size={14} /> Super Admin
              </Link>
            )}
            {actions}
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-medium text-neutral-600 hover:bg-neutral-100"
            >
              <LogOut size={14} />
              Keluar
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">{children}</main>
    </div>
  )
}
