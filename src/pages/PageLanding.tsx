import { ArrowRight, ArrowUpRight, BarChart3, LayoutTemplate, MessageCircle, ShoppingBag, Sparkles } from 'lucide-react'
import AppLink from '@/components/AppLink'
import { useSession } from '@/hooks/useSession'
import { DARK_CTA_STYLE, HERO_SKY_STYLE, SANS, SERIF, SiteFooter, SiteNav } from '@/pages/landing/SiteChrome'

const FEATURES = [
  { icon: LayoutTemplate, title: 'Template Siap Pakai', desc: 'Desain modern untuk promosi produk, jasa, kelas, dan bio link — tinggal ganti teks dan foto.' },
  { icon: MessageCircle, title: 'Integrasi Tombol WhatsApp', desc: 'Arahkan calon pembeli langsung chat WA dengan pesan otomatis.' },
  { icon: ShoppingBag, title: 'Katalog Produk & Event', desc: 'Tampilkan daftar produk, harga, hingga form pendaftaran peserta.' },
  { icon: BarChart3, title: 'Analitik Klik & Pengunjung', desc: 'Pantau performa halaman dan jumlah klik tombol CTA secara langsung.' },
]

const STEPS = [
  ['01', 'Pilih Template', 'Mulai dari kanvas kosong atau template siap pakai yang paling cocok.'],
  ['02', 'Susun di Page Builder', 'Atur section, teks, foto, tombol WhatsApp, dan form tanpa coding.'],
  ['03', 'Publikasikan', 'Tautan saisfi.my.id/p/namamu langsung aktif dan siap dibagikan.'],
]

export default function PageLanding() {
  const { session } = useSession()
  const to = session ? '/pages' : '/login'

  return (
    <div className="min-h-dvh overflow-x-hidden bg-white text-slate-900 antialiased selection:bg-[#D2F865]" style={SANS}>
      <div className="mx-auto max-w-[1440px] p-2.5 sm:p-4 lg:p-5">
        <header className="relative overflow-hidden rounded-[28px] pb-14 shadow-[0_12px_32px_-10px_rgba(15,23,42,0.08)] sm:rounded-[34px] sm:pb-20" style={HERO_SKY_STYLE}>
          <div className="pointer-events-none absolute -bottom-16 -left-20 h-56 w-96 rounded-full bg-white/45 blur-3xl" />
          <div className="pointer-events-none absolute -right-20 -bottom-12 h-56 w-96 rounded-full bg-white/45 blur-3xl" />
          <SiteNav loggedIn={!!session} />
          <div className="relative z-20 mx-auto max-w-3xl px-4 pt-12 text-center sm:px-6 sm:pt-16">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/60 bg-white/90 px-3.5 py-1 text-[11px] font-semibold text-slate-900 shadow-xs">
              <Sparkles className="h-3 w-3 text-sky-600" /> SAISFI Page
            </span>
            <h1 className="mt-5 text-3xl leading-[1.08] font-extrabold tracking-tight text-white drop-shadow-[0_2px_14px_rgba(10,116,218,0.35)] sm:text-5xl lg:text-[56px]">
              Landing Page &amp; Link-in-Bio{' '}
              <span className="font-normal italic" style={SERIF}>Tanpa Coding</span>
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed font-medium text-white/95 sm:text-base">
              Bangun halaman web profesional untuk bisnis, UMKM, kelas online, pendaftaran event, dan portofolio dengan Visual Page Builder drag &amp; drop.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <AppLink
                to={to}
                className="inline-flex items-center justify-center gap-2.5 rounded-full bg-[#D2F865] py-2 pr-2 pl-6 text-xs font-extrabold tracking-wider text-[#0B1115] uppercase shadow-[0_20px_44px_-12px_rgba(11,17,21,0.24)] transition-all hover:-translate-y-0.5 hover:bg-[#C4EE4E] sm:text-sm"
              >
                <span>Buka Page Builder</span>
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#0B1115] text-[#D2F865]">
                  <ArrowUpRight className="h-4 w-4" strokeWidth={2.5} />
                </span>
              </AppLink>
            </div>
          </div>
        </header>
      </div>

      <main>
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="mx-auto mb-12 max-w-2xl text-center">
            <h2 className="text-3xl leading-tight font-extrabold tracking-tight sm:text-4xl">
              Semua yang Dibutuhkan untuk <span className="text-[1.12em] font-normal italic" style={SERIF}>Tampil Online</span>
            </h2>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            {FEATURES.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="rounded-3xl border border-slate-200/80 bg-[#F8FAFC] p-6 sm:p-7">
                <span className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-[#D2F865] text-[#0B1115]">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="text-lg font-bold">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-500">{desc}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="border-y border-slate-200/70 bg-[#F8FAFC] py-16 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <h2 className="mb-12 text-center text-3xl font-extrabold tracking-tight sm:text-4xl">
              Tiga Langkah <span className="text-[1.12em] font-normal italic" style={SERIF}>Langsung Tayang</span>
            </h2>
            <div className="grid gap-6 md:grid-cols-3">
              {STEPS.map(([n, t, d]) => (
                <div key={n} className="rounded-3xl border border-slate-200/80 bg-white p-6 sm:p-7">
                  <span className="mb-5 flex h-10 w-10 items-center justify-center rounded-full bg-[#D2F865] text-sm font-extrabold text-[#0B1115]">{n}</span>
                  <h3 className="text-lg font-bold">{t}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-500">{d}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <div className="rounded-3xl border border-slate-800 p-7 text-center shadow-2xl sm:p-12" style={DARK_CTA_STYLE}>
            <h2 className="mx-auto max-w-3xl text-3xl leading-[1.15] font-extrabold tracking-tight text-white sm:text-4xl">
              Siap Membuat <span className="font-normal italic text-[#D2F865]" style={SERIF}>Landing Page</span> Pertamamu?
            </h2>
            <div className="mt-8 flex justify-center">
              <AppLink to={to} className="inline-flex items-center justify-center gap-2 rounded-full bg-[#D2F865] px-7 py-3.5 text-sm font-extrabold text-[#0B1115] transition-all hover:bg-[#C4EE4E] sm:text-base">
                <span>Mulai di Page</span>
                <ArrowRight className="h-4 w-4" />
              </AppLink>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}
