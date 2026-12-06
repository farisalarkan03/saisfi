import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, Menu, Sparkles } from 'lucide-react'
import AppLink from '@/components/AppLink'

export const SERIF = { fontFamily: "'Instrument Serif', 'Playfair Display', serif" }
export const SANS = { fontFamily: "'Plus Jakarta Sans', sans-serif" }

export const HERO_SKY_STYLE = {
  background:
    'radial-gradient(ellipse 52% 30% at 15% 76%, rgba(255,255,255,.78) 0%, rgba(255,255,255,.22) 48%, transparent 74%), radial-gradient(ellipse 46% 28% at 85% 80%, rgba(255,255,255,.78) 0%, rgba(255,255,255,.2) 50%, transparent 75%), radial-gradient(ellipse 65% 28% at 50% 98%, rgba(255,255,255,.72) 0%, rgba(255,255,255,.18) 54%, transparent 80%), linear-gradient(180deg,#0A74DA 0%,#2492EA 42%,#38A3F1 70%,#B9E5FF 100%)',
} as const

export const DARK_CTA_STYLE = {
  backgroundColor: '#0B1115',
  backgroundImage:
    'radial-gradient(circle at 88% 12%, rgba(210,248,101,.22) 0%, transparent 42%), radial-gradient(circle at 12% 88%, rgba(56,189,248,.14) 0%, transparent 40%)',
} as const

const NAV = [
  { label: 'Beranda', to: '/', kind: 'route' },
  { label: 'Invitation', to: '/invitation', kind: 'route' },
  { label: 'Page', to: '/page', kind: 'route' },
  { label: 'Cara Kerja', to: '/#cara-kerja', kind: 'hash' },
  { label: 'FAQ', to: '/#faq', kind: 'hash' },
] as const

function NavItem({ item, className, onClick }: { item: (typeof NAV)[number]; className: string; onClick?: () => void }) {
  return item.kind === 'route' ? (
    <Link to={item.to} className={className} onClick={onClick}>
      {item.label}
    </Link>
  ) : (
    <a href={item.to} className={className} onClick={onClick}>
      {item.label}
    </a>
  )
}

/** Navbar transparan di atas hero langit biru. */
export function SiteNav({ loggedIn }: { loggedIn: boolean }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="relative z-30 px-4 pt-4 sm:px-8 sm:pt-6 lg:px-12">
      <nav className="mx-auto flex max-w-6xl items-center justify-between gap-4">
        <Link to="/" className="group flex shrink-0 items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#D2F865] shadow-sm transition-transform group-hover:scale-105">
            <Sparkles className="h-4 w-4 text-[#0B1115]" strokeWidth={2.5} />
          </span>
          <span className="text-lg font-extrabold tracking-tight text-white sm:text-xl">SAISFI</span>
        </Link>

        <div className="hidden items-center gap-7 text-[13px] font-semibold tracking-wide text-white/90 md:flex">
          {NAV.map((n) => (
            <NavItem key={n.label} item={n} className="transition-colors hover:text-white" />
          ))}
        </div>

        <div className="flex items-center gap-2.5">
          <AppLink
            to={loggedIn ? '/' : '/login'}
            className="inline-flex items-center gap-2 rounded-full bg-[#D2F865] py-1.5 pr-1.5 pl-4 text-xs font-bold text-[#0B1115] shadow-md transition-all hover:-translate-y-0.5 hover:bg-[#C4EE4E] sm:pl-5 sm:text-sm"
          >
            <span>{loggedIn ? 'Dashboard' : 'Mulai Gratis'}</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0B1115] text-[#D2F865]">
              <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2.5} />
            </span>
          </AppLink>
          <button
            type="button"
            aria-label="Buka menu navigasi"
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            className="rounded-full bg-white/15 p-2.5 text-white backdrop-blur-md transition-colors hover:bg-white/25 md:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </nav>

      {open && (
        <div className="mx-auto mt-3 max-w-6xl rounded-2xl border border-white/80 bg-white/95 p-4 shadow-xl backdrop-blur-md md:hidden">
          <div className="flex flex-col gap-1 text-sm font-semibold text-slate-900">
            {NAV.map((n) => (
              <NavItem key={n.label} item={n} onClick={() => setOpen(false)} className="rounded-xl px-3 py-2.5 hover:bg-slate-50" />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export function SiteFooter() {
  return (
    <footer className="border-t border-slate-200/80 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center justify-between gap-6 md:flex-row">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#D2F865]">
              <Sparkles className="h-4 w-4 text-[#0B1115]" strokeWidth={2.4} />
            </span>
            <span className="text-lg font-extrabold tracking-tight text-slate-900">SAISFI</span>
          </Link>
          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm font-medium text-slate-500">
            {NAV.map((n) => (
              <NavItem key={n.label} item={n} className="transition-colors hover:text-slate-900" />
            ))}
            <Link to="/syarat-ketentuan" className="transition-colors hover:text-slate-900">Syarat &amp; Ketentuan</Link>
            <Link to="/kebijakan-privasi" className="transition-colors hover:text-slate-900">Kebijakan Privasi</Link>
          </div>
          <p className="text-xs text-slate-500 sm:text-sm">&copy; 2026 SAISFI (saisfi.my.id). All rights reserved.</p>
        </div>
      </div>
    </footer>
  )
}
