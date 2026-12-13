import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  Blocks,
  ChevronDown,
  Globe,
  HelpCircle,
  LayoutGrid,
  LogOut,
  Moon,
  Mail,
  ShieldCheck,
  Sun,
} from 'lucide-react'
import Logo from '@/components/Logo'
import { useDashboardTheme } from '@/hooks/useDashboardTheme'
import { useProfile } from '@/hooks/useProfile'
import { getAppRoutes, isSplitDomainMode, publicUrl, superAdminUrl } from '@/lib/domains'
import { supabase } from '@/lib/supabase'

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
  const location = useLocation()
  const { profile, isSuperAdmin } = useProfile()
  const { dark, setDark } = useDashboardTheme()
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const routes = getAppRoutes()
  const splitMode = isSplitDomainMode()

  useEffect(() => {
    if (!menuOpen) return
    function onPointerDown(e: PointerEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false)
      }
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setMenuOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [menuOpen])

  async function handleLogout() {
    await supabase.auth.signOut()
    navigate(routes.login, { replace: true })
  }

  const firstName = (profile?.full_name || profile?.email || 'Member').split(' ')[0]

  const navLinks: { to: string; label: string; icon: typeof LayoutGrid; match: boolean; external?: boolean }[] = [
    { to: routes.invitations, label: 'Undangan', icon: LayoutGrid, match: location.pathname === routes.invitations },
    { to: routes.newInvitation, label: 'Buat Baru', icon: Mail, match: location.pathname === routes.newInvitation },
    { to: routes.pages, label: 'Page Builder', icon: Blocks, match: location.pathname.startsWith(routes.pages) },
    ...(isSuperAdmin
      ? [
        {
          to: splitMode ? superAdminUrl('/') : routes.superadmin,
          label: 'Super Admin',
          icon: ShieldCheck,
          match: !splitMode && location.pathname === routes.superadmin,
          external: splitMode,
        },
      ]
      : []),
  ]

  const shellBg = dark ? 'bg-[#0F1014] text-zinc-100' : 'bg-[#F6F8FB] text-[#111315]'
  const pillBg = dark
    ? 'bg-[#181A20] border border-white/[0.07]'
    : 'bg-white border border-black/[0.04] shadow-[0_2px_10px_rgba(0,0,0,0.03)]'
  const cardBg = dark
    ? 'bg-[#181A20] border border-white/[0.07]'
    : 'bg-white border border-black/[0.04] shadow-[0_2px_14px_rgba(0,0,0,0.03)]'
  const mutedText = dark ? 'text-zinc-400' : 'text-neutral-500'

  return (
    <div className={`min-h-dvh overflow-x-hidden transition-colors duration-200 ${dark ? 'dash-dark' : ''} ${shellBg}`}>
      <div className="mx-auto max-w-[1440px] px-3 pt-3 pb-24 sm:px-6 sm:py-5 lg:pb-6">
        {/* TOP FLOATING FINEXY BAR */}
        <header className="flex items-center justify-between gap-2 sm:gap-3">
          {/* Brand */}
          <Link to={routes.invitations} className="flex min-w-0 items-center gap-2 sm:gap-2.5">
            <div className="flex min-w-0 items-center gap-1.5">
              <Logo variant={dark ? 'light' : 'dark'} className="h-7 sm:h-8" />
            </div>
          </Link>

          {/* Center Floating Pill Nav */}
          <nav className={`hidden items-center gap-1 rounded-full p-1.5 lg:flex ${pillBg}`}>
            {navLinks.map((item) =>
              item.external ? (
                <a
                  key={item.to}
                  href={item.to}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E7AD2] ${mutedText} hover:text-emerald-700`}
                >
                  <item.icon size={13} />
                  {item.label}
                </a>
              ) : (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium transition ${item.match
                    ? dark
                      ? 'bg-[#D9F95F] text-[#111315] shadow-xs'
                      : 'bg-[#111315] text-white shadow-xs'
                    : `${mutedText} hover:text-emerald-700`
                    } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E7AD2]`}
                >
                  <item.icon size={13} />
                  {item.label}
                </Link>
              ),
            )}
          </nav>

          {/* Right Actions + Profile Pill */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            {actions && <div className="flex items-center gap-1.5">{actions}</div>}

            <div className="relative" ref={menuRef}>
              <button
                type="button"
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                aria-label="Menu akun"
                onClick={() => setMenuOpen((v) => !v)}
                className={`flex items-center gap-2 rounded-full py-1.5 pr-3 pl-1.5 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E7AD2] ${pillBg}`}
              >
                {profile?.avatar_url ? (
                  <img
                    src={profile.avatar_url}
                    alt={profile.full_name ?? 'User'}
                    className="h-8 w-8 rounded-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#111315] text-xs font-bold text-white">
                    {firstName.slice(0, 1).toUpperCase()}
                  </div>
                )}
                <div className="hidden sm:block">
                  <p className="text-xs font-semibold leading-tight">{profile?.full_name || 'Member SAISFI'}</p>
                  <p className={`max-w-[130px] truncate text-[10px] ${mutedText}`}>{profile?.email || ''}</p>
                </div>
                <ChevronDown size={14} className={mutedText} />
              </button>

              {menuOpen && (
                <div className={`absolute right-0 z-30 mt-2 w-52 rounded-2xl p-2 shadow-xl ${cardBg}`}>
                  {isSuperAdmin &&
                    (splitMode ? (
                      <a
                        href={superAdminUrl('/')}
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-emerald-600 hover:bg-emerald-500/10"
                      >
                        <ShieldCheck size={14} /> Panel Super Admin
                      </a>
                    ) : (
                      <Link
                        to={routes.superadmin}
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-emerald-600 hover:bg-emerald-500/10"
                      >
                        <ShieldCheck size={14} /> Panel Super Admin
                      </Link>
                    ))}
                  {splitMode ? (
                    <a
                      href={publicUrl('/')}
                      onClick={() => setMenuOpen(false)}
                      className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium ${dark ? 'hover:bg-white/10' : 'hover:bg-neutral-100'}`}
                    >
                      <Globe size={14} /> Landing Page
                    </a>
                  ) : (
                    <Link
                      to="/"
                      onClick={() => setMenuOpen(false)}
                      className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium ${dark ? 'hover:bg-white/10' : 'hover:bg-neutral-100'}`}
                    >
                      <Globe size={14} /> Landing Page
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setDark(!dark)
                      setMenuOpen(false)
                    }}
                    className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium lg:hidden ${dark ? 'hover:bg-white/10' : 'hover:bg-neutral-100'}`}
                  >
                    {dark ? <Sun size={14} className="text-[#D9F95F]" /> : <Moon size={14} />}
                    {dark ? 'Mode Terang' : 'Mode Gelap'}
                  </button>
                  <hr className={`my-1.5 ${dark ? 'border-white/10' : 'border-neutral-100'}`} />
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50/80"
                  >
                    <LogOut size={14} /> Keluar
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* BODY: LEFT FLOATING RAIL + MAIN CONTENT */}
        <div className="mt-4 flex gap-5 sm:mt-6">
          {/* Left Floating Icon Rail */}
          <aside className="hidden w-14 shrink-0 flex-col items-center justify-between lg:flex">
            <div className="flex flex-col items-center gap-4">
              {/* Theme toggle pill */}
              <div className={`flex flex-col items-center gap-1 rounded-full p-1.5 ${pillBg}`}>
                <button
                  type="button"
                  onClick={() => setDark(false)}
                  title="Mode Terang"
                  aria-label="Mode Terang"
                  className={`rounded-full p-2 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E7AD2] ${!dark ? 'bg-[#D9F95F] text-[#111315]' : 'text-zinc-400 hover:text-white'}`}
                >
                  <Sun size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => setDark(true)}
                  title="Mode Gelap"
                  aria-label="Mode Gelap"
                  className={`rounded-full p-2 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E7AD2] ${dark ? 'bg-[#D9F95F]/20 text-[#D9F95F]' : 'text-neutral-400 hover:text-neutral-700'}`}
                >
                  <Moon size={15} />
                </button>
              </div>

              {/* Icon nav pill */}
              <div className={`flex flex-col items-center gap-1.5 rounded-full p-1.5 ${pillBg}`}>
                {navLinks.map((item) => {
                  const Icon = item.icon
                  const cls = `flex h-10 w-10 items-center justify-center rounded-full transition ${item.match
                    ? dark
                      ? 'bg-[#D9F95F] text-[#111315] shadow-sm'
                      : 'bg-[#111315] text-white shadow-sm'
                    : `${mutedText} hover:bg-black/5`
                    }`
                  return item.external ? (
                    <a key={item.to} href={item.to} title={item.label} aria-label={item.label} className={`${cls} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E7AD2]`}>
                      <Icon size={17} />
                    </a>
                  ) : (
                    <Link key={item.to} to={item.to} title={item.label} aria-label={item.label} className={`${cls} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E7AD2]`}>
                      <Icon size={17} />
                    </Link>
                  )
                })}
              </div>
            </div>

            {/* Bottom pill */}
            <div className={`mt-6 flex flex-col items-center gap-1.5 rounded-full p-1.5 ${pillBg}`}>
              {splitMode ? (
                <a
                  href={publicUrl('/contoh')}
                  title="Contoh Desain"
                  aria-label="Contoh Desain"
                  className={`flex h-10 w-10 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E7AD2] ${mutedText} hover:text-emerald-700`}
                >
                  <HelpCircle size={17} />
                </a>
              ) : (
                <Link
                  to="/contoh"
                  title="Contoh Desain"
                  aria-label="Contoh Desain"
                  className={`flex h-10 w-10 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E7AD2] ${mutedText} hover:text-emerald-700`}
                >
                  <HelpCircle size={17} />
                </Link>
              )}
              <button
                type="button"
                onClick={handleLogout}
                title="Keluar"
                aria-label="Keluar"
                className={`flex h-10 w-10 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E7AD2] ${mutedText} hover:text-rose-500`}
              >
                <LogOut size={17} />
              </button>
            </div>
          </aside>

          {/* Main Area */}
          <main className="min-w-0 flex-1">
            {title && (
              <div className="mb-5">
                <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
              </div>
            )}
            <div>{children}</div>
          </main>
        </div>
      </div>

      {/* FLOATING PILL BOTTOM NAVIGATION KHUSUS MOBILE (< lg) */}
      <nav
        className={`fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-1/2 z-40 -translate-x-1/2 rounded-full p-1.5 shadow-[0_8px_30px_rgba(0,0,0,0.12)] backdrop-blur-md lg:hidden ${pillBg}`}
      >
        <div className="flex items-center gap-1.5">
          {navLinks.map((item) => {
            const Icon = item.icon
            const cls = `flex h-11 w-11 items-center justify-center rounded-full transition ${item.match
              ? dark
                ? 'bg-[#D9F95F] text-[#111315] shadow-sm'
                : 'bg-[#111315] text-white shadow-sm'
              : `${mutedText} hover:bg-black/5`
              }`
            return item.external ? (
              <a key={item.to} href={item.to} title={item.label} aria-label={item.label} className={cls}>
                <Icon size={18} />
              </a>
            ) : (
              <Link key={item.to} to={item.to} title={item.label} aria-label={item.label} className={cls}>
                <Icon size={18} />
              </Link>
            )
          })}
        </div>
      </nav>
    </div>
  )
}
