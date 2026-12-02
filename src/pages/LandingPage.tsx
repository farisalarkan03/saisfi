import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Heart, FileSpreadsheet, MessageCircle, Timer, Images, Layers,
  ChevronRight, ChevronDown, ChevronUp, Menu, X, Sparkles,
  CalendarDays, ArrowRight, Check, XCircle
} from 'lucide-react'
import { getRoleRedirectPath } from '@/hooks/useProfile'
import { useSession } from '@/hooks/useSession'
import { PAID_PLAN_LIST } from '@/lib/plans'

// ─── Navbar ──────────────────────────────────────────────────────────────────
function Navbar() {
  const [scrolled, setScrolled] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled ? 'bg-white/95 shadow-sm backdrop-blur-md' : 'bg-transparent'
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-700">
            <Heart size={16} className="fill-white text-white" />
          </div>
          <span
            className="text-2xl font-bold tracking-tight text-neutral-900"
            style={{ fontFamily: "'Playfair Display', serif" }}
          >
            SAISFI
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-7 md:flex">
          {[
            { label: 'Fitur', href: '#fitur' },
            { label: 'Harga', href: '#harga' },
            { label: 'Template', href: '#template' },
          ].map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-sm font-medium text-neutral-600 transition hover:text-neutral-900"
            >
              {item.label}
            </a>
          ))}
          <Link to="/contoh" className="text-sm font-medium text-neutral-600 transition hover:text-neutral-900">
            Contoh
          </Link>
        </nav>

        {/* Desktop CTA */}
        <div className="hidden items-center gap-3 md:flex">
          <Link
            to="/admin/login"
            className="text-sm font-medium text-neutral-700 hover:text-neutral-900"
          >
            Masuk
          </Link>
          <Link
            to="/admin/login"
            className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-neutral-800"
          >
            Mulai Gratis
          </Link>
        </div>

        {/* Mobile hamburger */}
        <button
          type="button"
          className="rounded-lg p-2 md:hidden"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Menu"
        >
          {mobileOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="border-t border-neutral-100 bg-white px-5 pb-5 md:hidden">
          {[
            { label: 'Fitur', href: '#fitur' },
            { label: 'Harga', href: '#harga' },
            { label: 'Template', href: '#template' },
          ].map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className="block py-3 text-sm font-medium text-neutral-700"
            >
              {item.label}
            </a>
          ))}
          <Link
            to="/contoh"
            onClick={() => setMobileOpen(false)}
            className="block py-3 text-sm font-medium text-neutral-700"
          >
            Contoh Undangan
          </Link>
          <div className="mt-3 flex flex-col gap-2">
            <Link
              to="/admin/login"
              className="rounded-lg border border-neutral-300 py-2.5 text-center text-sm font-medium text-neutral-700"
            >
              Masuk
            </Link>
            <Link
              to="/admin/login"
              className="rounded-lg bg-neutral-900 py-2.5 text-center text-sm font-semibold text-white"
            >
              Mulai Gratis
            </Link>
          </div>
        </div>
      )}
    </header>
  )
}

// ─── Hero ─────────────────────────────────────────────────────────────────────
function HeroSection() {
  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-amber-50/60 via-white to-white pt-24 pb-20">
      {/* Background decoration */}
      <div
        className="pointer-events-none absolute inset-0 opacity-30"
        style={{
          backgroundImage:
            'radial-gradient(circle at 20% 20%, #f59e0b22 0%, transparent 50%), radial-gradient(circle at 80% 80%, #b8975a22 0%, transparent 50%)',
        }}
      />

      <div className="relative mx-auto max-w-7xl px-5">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          {/* Left: Copy */}
          <div className="text-center lg:text-left">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-4 py-1.5 text-xs font-semibold text-amber-800">
              <Sparkles size={13} />
              Platform Undangan Digital #1 Indonesia
            </div>

            <h1
              className="text-4xl font-bold leading-tight text-neutral-900 sm:text-5xl lg:text-6xl"
              style={{ fontFamily: "'Playfair Display', serif" }}
            >
              Undangan Pernikahan{' '}
              <span style={{ color: '#B8975A' }}>Digital</span> yang Memesona
            </h1>

            <p className="mt-5 max-w-lg text-base leading-relaxed text-neutral-600 lg:text-lg mx-auto lg:mx-0">
              Buat undangan cantik, import ratusan tamu dari Excel, dan kirim link
              personal via WhatsApp — semua dalam satu platform, dalam hitungan menit.
            </p>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-neutral-500 lg:justify-start">
              {['✓ Gratis untuk memulai', '✓ Tanpa keahlian coding', '✓ Template siap pakai'].map((t) => (
                <span key={t}>{t}</span>
              ))}
            </div>

            <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row lg:justify-start">
              <Link
                to="/admin/login"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-neutral-900 px-7 py-3.5 text-sm font-semibold text-white shadow-md transition hover:bg-neutral-800 sm:w-auto"
              >
                Mulai Buat Undangan <ArrowRight size={16} />
              </Link>
              <a
                href="#cara-kerja"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-neutral-300 bg-white px-6 py-3.5 text-sm font-semibold text-neutral-700 transition hover:bg-neutral-50 sm:w-auto"
              >
                Lihat Cara Kerja
              </a>
            </div>
          </div>

          {/* Right: Phone mockup */}
          <div className="flex justify-center lg:justify-end">
            <InvitationPhoneMockup />
          </div>
        </div>
      </div>
    </section>
  )
}

function InvitationPhoneMockup() {
  return (
    <div className="relative">
      {/* Glow effect */}
      <div
        className="absolute inset-0 scale-110 rounded-[3rem] opacity-30 blur-2xl"
        style={{ background: 'radial-gradient(circle, #B8975A, transparent)' }}
      />

      {/* Phone frame */}
      <div className="relative mx-auto h-[580px] w-[280px] rounded-[2.8rem] border-8 border-neutral-900 bg-neutral-900 shadow-2xl">
        {/* Notch */}
        <div className="mx-auto mt-1 h-5 w-20 rounded-full bg-neutral-800" />

        {/* Screen */}
        <div
          className="relative h-full overflow-hidden rounded-[2.2rem]"
          style={{ background: '#FBF7F0' }}
        >
          {/* Cover section */}
          <div
            className="relative flex h-full flex-col items-center justify-center gap-3 px-6 py-10 text-center"
            style={{ color: '#3B3226', fontFamily: "'Lora', serif" }}
          >
            {/* Floral decoration top */}
            <div className="absolute top-6 left-0 right-0 flex justify-center opacity-25">
              <svg width="200" height="40" viewBox="0 0 200 40">
                <path
                  d="M20 20 Q50 5 80 20 Q110 35 140 20 Q170 5 200 20"
                  fill="none"
                  stroke="#B8975A"
                  strokeWidth="1.5"
                />
              </svg>
            </div>

            <p className="text-[9px] tracking-[0.35em] uppercase" style={{ color: '#B8975A' }}>
              The Wedding of
            </p>
            <h2
              className="text-3xl font-bold leading-tight"
              style={{ fontFamily: "'Playfair Display', serif", color: '#3B3226' }}
            >
              Rani &amp;
              <br />
              Budi
            </h2>
            <div className="mx-auto h-px w-20" style={{ backgroundColor: '#B8975A', opacity: 0.5 }} />
            <div className="flex items-center gap-1.5 text-[10px]" style={{ color: '#8A6D3B' }}>
              <CalendarDays size={11} />
              Sabtu, 1 Januari 2027
            </div>

            {/* Guest name */}
            <div
              className="mt-2 w-full rounded-xl px-4 py-3"
              style={{ backgroundColor: '#FFFFFF', border: '1px solid #e9d9c0' }}
            >
              <p className="text-[8px] tracking-widest uppercase" style={{ color: '#B8975A' }}>
                Kepada Yth.
              </p>
              <p
                className="mt-0.5 text-sm font-semibold"
                style={{ fontFamily: "'Playfair Display', serif", color: '#3B3226' }}
              >
                Budi Santoso
              </p>
            </div>

            {/* CTA button */}
            <button
              type="button"
              className="mt-1 w-full rounded-xl py-2.5 text-[11px] font-semibold text-white shadow"
              style={{ backgroundColor: '#B8975A' }}
            >
              💌 Buka Undangan
            </button>

            {/* Floral decoration bottom */}
            <div className="absolute bottom-6 left-0 right-0 flex justify-center opacity-25">
              <svg width="200" height="40" viewBox="0 0 200 40">
                <path
                  d="M0 20 Q30 5 60 20 Q90 35 120 20 Q150 5 180 20"
                  fill="none"
                  stroke="#B8975A"
                  strokeWidth="1.5"
                />
              </svg>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Stats ────────────────────────────────────────────────────────────────────
function StatsSection() {
  const stats = [
    { label: 'Undangan Dibuat', value: '500+' },
    { label: 'Tamu Terkelola', value: '50.000+' },
    { label: 'Template Tersedia', value: '3' },
    { label: 'Siap Digunakan', value: '100%' },
  ]
  return (
    <section className="border-y border-neutral-100 bg-white py-10">
      <div className="mx-auto max-w-5xl px-5">
        <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="text-center">
              <p
                className="text-3xl font-bold text-neutral-900"
                style={{ fontFamily: "'Playfair Display', serif" }}
              >
                {s.value}
              </p>
              <p className="mt-1 text-xs text-neutral-500">{s.label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

// ─── Features ─────────────────────────────────────────────────────────────────
function FeaturesSection() {
  const features = [
    {
      icon: <Layers size={22} />,
      title: 'Template Elegan',
      desc: 'Pilih dari koleksi template wedding yang cantik — Elegant Gold, Rustic Green, Minimal White. Langsung pakai, tinggal isi data.',
    },
    {
      icon: <Sparkles size={22} />,
      title: 'Page Builder Visual',
      desc: 'Edit semua section dengan drag & drop. Preview tampilan di layar HP secara realtime. Autosave — tidak perlu klik tombol simpan.',
    },
    {
      icon: <FileSpreadsheet size={22} />,
      title: 'Import Tamu dari Excel',
      desc: 'Upload file Excel berisi ratusan nama tamu sekaligus. Validasi otomatis, koreksi nomor WA, preview sebelum simpan.',
    },
    {
      icon: <MessageCircle size={22} />,
      title: 'Kirim via WhatsApp',
      desc: 'Setiap tamu mendapat link undangan personal. Tombol "Kirim Berikutnya" untuk mengirim satu per satu tanpa ribet.',
    },
    {
      icon: <Timer size={22} />,
      title: 'Hitung Mundur & Lokasi',
      desc: 'Countdown live ke hari H, tombol simpan ke kalender (.ics), dan embed Google Maps langsung di undangan.',
    },
    {
      icon: <Images size={22} />,
      title: 'Galeri, Musik & Lebih',
      desc: 'Tampilkan foto dalam grid/masonry/carousel dengan lightbox. Putar musik latar otomatis. Section amplop digital & kisah cinta.',
    },
  ]

  return (
    <section id="fitur" className="bg-white py-20">
      <div className="mx-auto max-w-6xl px-5">
        <div className="text-center">
          <span
            className="text-xs font-semibold tracking-[0.3em] uppercase"
            style={{ color: '#B8975A' }}
          >
            Fitur Lengkap
          </span>
          <h2
            className="mt-3 text-3xl font-bold text-neutral-900 sm:text-4xl"
            style={{ fontFamily: "'Playfair Display', serif" }}
          >
            Semua yang Anda Butuhkan
          </h2>
          <p className="mt-3 text-sm text-neutral-500">
            Dari template hingga pengiriman WhatsApp — satu platform, semua tersedia.
          </p>
        </div>

        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <div
              key={f.title}
              className="rounded-2xl border border-neutral-100 bg-neutral-50 p-6 transition hover:border-amber-200 hover:bg-amber-50/30 hover:shadow-sm"
            >
              <div
                className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl"
                style={{ backgroundColor: '#B8975A1A', color: '#8A6D3B' }}
              >
                {f.icon}
              </div>
              <h3 className="text-base font-semibold text-neutral-900">{f.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-neutral-600">{f.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

// ─── How It Works ─────────────────────────────────────────────────────────────
function HowItWorksSection() {
  const steps = [
    {
      num: '01',
      icon: <Layers size={28} />,
      title: 'Daftar & Pilih Template',
      desc: 'Buat akun gratis dengan Google atau email. Pilih template yang sesuai karakter pernikahan Anda, lalu mulai edit konten.',
    },
    {
      num: '02',
      icon: <FileSpreadsheet size={28} />,
      title: 'Isi Data & Import Tamu',
      desc: 'Gunakan page builder untuk mengisi nama, foto, lokasi, dan detail acara. Import daftar tamu dari Excel sekaligus.',
    },
    {
      num: '03',
      icon: <MessageCircle size={28} />,
      title: 'Publikasikan & Kirim WA',
      desc: 'Klik Publikasikan, lalu kirim link personal ke setiap tamu via WhatsApp. Pantau siapa yang sudah membuka undangan.',
    },
  ]

  return (
    <section id="cara-kerja" className="bg-gradient-to-b from-neutral-50 to-white py-20">
      <div className="mx-auto max-w-5xl px-5">
        <div className="text-center">
          <span
            className="text-xs font-semibold tracking-[0.3em] uppercase"
            style={{ color: '#B8975A' }}
          >
            Cara Kerja
          </span>
          <h2
            className="mt-3 text-3xl font-bold text-neutral-900 sm:text-4xl"
            style={{ fontFamily: "'Playfair Display', serif" }}
          >
            Mudah dalam 3 Langkah
          </h2>
        </div>

        <div className="mt-14 grid gap-8 md:grid-cols-3">
          {steps.map((step, idx) => (
            <div key={step.num} className="relative text-center">
              {/* Connector line */}
              {idx < steps.length - 1 && (
                <div className="absolute top-8 left-1/2 hidden h-0.5 w-full md:block"
                  style={{ background: 'linear-gradient(to right, #B8975A40, #B8975A40)' }}
                />
              )}

              <div className="relative mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl shadow-sm"
                style={{ background: '#FBF7F0', border: '2px solid #B8975A33', color: '#8A6D3B' }}
              >
                {step.icon}
                <span
                  className="absolute -top-2 -right-2 flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold text-white"
                  style={{ backgroundColor: '#B8975A' }}
                >
                  {idx + 1}
                </span>
              </div>

              <h3 className="text-base font-semibold text-neutral-900">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-neutral-600">{step.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

// ─── Templates Preview ────────────────────────────────────────────────────────
function TemplatesSection() {
  const templates = [
    {
      id: 'dusty-blue',
      name: 'Dusty Blue Floral',
      desc: 'Klasik botani biru lembut & krem dengan ilustrasi peony',
      bg: '#F4EFE4',
      primary: '#4A6580',
      text: '#34506B',
      font: "'Parisienne', cursive",
    },
    {
      id: 'elegant-gold',
      name: 'Elegant Gold',
      desc: 'Klasik dan hangat dengan aksen emas',
      bg: '#FBF7F0',
      primary: '#B8975A',
      text: '#3B3226',
      font: "'Parisienne', cursive",
    },
    {
      id: 'rustic-green',
      name: 'Rustic Green',
      desc: 'Natural dan tenang dengan nuansa hijau sage',
      bg: '#F4F1EA',
      primary: '#6B7F5E',
      text: '#2F3A2A',
      font: "'Cormorant Garamond', serif",
    },
    {
      id: 'minimal-white',
      name: 'Minimal White',
      desc: 'Modern dan bersih dengan bingkai arsitektural',
      bg: '#FFFFFF',
      primary: '#222222',
      text: '#1A1A1A',
      font: "'Cormorant Garamond', serif",
    },
  ]

  return (
    <section id="template" className="bg-white py-20">
      <div className="mx-auto max-w-6xl px-5">
        <div className="text-center">
          <span
            className="text-xs font-semibold tracking-[0.3em] uppercase"
            style={{ color: '#B8975A' }}
          >
            Pilihan Template
          </span>
          <h2
            className="mt-3 text-3xl font-bold text-neutral-900 sm:text-4xl"
            style={{ fontFamily: "'Playfair Display', serif" }}
          >
            Template yang Anda Impikan
          </h2>
          <p className="mt-3 text-sm text-neutral-500">
            Semua template dilengkapi ilustrasi unik &amp; dapat dikustomisasi penuh warna, font, dan layout-nya.
          </p>
        </div>

        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {templates.map((tpl) => (
            <div key={tpl.id} className="group overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-xs transition hover:shadow-md">
              {/* Mini preview */}
              <div
                className="flex h-52 flex-col items-center justify-center gap-3 p-6 text-center"
                style={{ backgroundColor: tpl.bg, color: tpl.text }}
              >
                <p className="text-[10px] tracking-[0.3em] uppercase" style={{ color: tpl.primary }}>
                  The Wedding of
                </p>
                <p className="text-3xl font-semibold leading-tight" style={{ fontFamily: tpl.font }}>
                  Rani &amp; Budi
                </p>
                <div className="h-px w-16" style={{ backgroundColor: tpl.primary, opacity: 0.5 }} />
                <div className="flex gap-2">
                  {[tpl.primary, tpl.bg === '#FFFFFF' ? '#F6F6F6' : '#FFFFFF', tpl.text].map((c, i) => (
                    <span key={i} className="h-4 w-4 rounded-full border border-black/10" style={{ backgroundColor: c }} />
                  ))}
                </div>
              </div>

              <div className="p-5">
                <h3 className="text-sm font-semibold text-neutral-900">{tpl.name}</h3>
                <p className="mt-1 text-xs text-neutral-500">{tpl.desc}</p>
                <Link
                  to="/admin/login"
                  className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium hover:underline"
                  style={{ color: tpl.primary }}
                >
                  Gunakan Template Ini <ChevronRight size={13} />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

// ─── Pricing Section (Silver, Gold, Platinum) ────────────────────────────────
function PricingSection() {
  const [expanded, setExpanded] = useState(false)
  const waAdminUrl = `https://wa.me/6281234567890?text=${encodeURIComponent(
    'Halo Admin SAISFI, saya ingin pesan undangan Terima Beres Dibuatin Admin.',
  )}`

  return (
    <section id="harga" className="bg-neutral-50/70 py-20">
      <div className="mx-auto max-w-6xl px-5">
        <div className="text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3.5 py-1 text-xs font-medium text-amber-800">
            <Sparkles size={13} /> Harga Terjangkau
          </span>
          <h2
            className="mt-3 text-3xl font-bold text-neutral-900 sm:text-4xl"
            style={{ fontFamily: "'Playfair Display', serif" }}
          >
            Pilih Paket Sesuai Kebutuhan
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-neutral-600">
            Coba susun undangan gratis di Builder terlebih dahulu. Bayar sekali saja saat siap disebar ke tamu, aktif selamanya.
          </p>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {PAID_PLAN_LIST.map((plan) => {
            const visibleFeatures = expanded ? plan.features : plan.features.slice(0, 8)
            return (
              <div
                key={plan.code}
                className={`relative flex flex-col overflow-hidden rounded-2xl border bg-white shadow-xs transition hover:shadow-md ${
                  plan.popular ? 'border-amber-600 ring-2 ring-amber-600/15' : 'border-neutral-200'
                }`}
              >
                {plan.popular && (
                  <div className="bg-amber-600 py-1 text-center text-[11px] font-semibold uppercase tracking-wider text-white">
                    Paling Laris
                  </div>
                )}

                <div className="p-6 pb-4 text-center">
                  <h3 className="text-xl font-bold text-neutral-900">{plan.name}</h3>
                  <p className="mt-1 min-h-[32px] text-xs text-neutral-500">{plan.tagline}</p>
                  <div className="mt-4 rounded-xl bg-neutral-900 py-3 text-white">
                    <span className="text-2xl font-extrabold">{plan.priceLabel}</span>
                    <span className="ml-1 text-xs text-neutral-300">/ selamanya</span>
                  </div>
                </div>

                <div className="flex-1 px-6 pb-4">
                  <ul className="space-y-2 text-xs">
                    {visibleFeatures.map((f) => (
                      <li key={f.label} className="flex items-start gap-2">
                        {f.included ? (
                          <Check size={14} className="mt-0.5 shrink-0 text-emerald-600" />
                        ) : (
                          <XCircle size={14} className="mt-0.5 shrink-0 text-rose-400" />
                        )}
                        <span className={f.included ? 'text-neutral-800' : 'text-neutral-400 line-through'}>
                          {f.label}
                        </span>
                      </li>
                    ))}
                  </ul>

                  {plan.features.length > 8 && (
                    <button
                      type="button"
                      onClick={() => setExpanded((v) => !v)}
                      className="mt-4 flex w-full items-center justify-center gap-1 border-t border-neutral-100 pt-3 text-xs font-medium text-neutral-600 hover:text-neutral-900"
                    >
                      {expanded ? (
                        <>
                          Tampilkan Lebih Sedikit <ChevronUp size={14} />
                        </>
                      ) : (
                        <>
                          Tampilkan Lebih Banyak <ChevronDown size={14} />
                        </>
                      )}
                    </button>
                  )}
                </div>

                <div className="border-t border-neutral-100 p-6 pt-4">
                  <Link
                    to="/admin/login"
                    className={`block w-full rounded-xl py-2.5 text-center text-xs font-semibold transition ${
                      plan.popular
                        ? 'bg-amber-700 text-white hover:bg-amber-800'
                        : 'bg-neutral-900 text-white hover:bg-neutral-800'
                    }`}
                  >
                    Pilih Paket {plan.name}
                  </Link>
                </div>
              </div>
            )
          })}
        </div>

        <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            to="/admin/login"
            className="inline-flex items-center gap-2 rounded-xl bg-neutral-900 px-6 py-3 text-xs font-semibold text-white hover:bg-neutral-800"
          >
            Buat Undangan Gratis <ChevronRight size={14} />
          </Link>
          <a
            href={waAdminUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-xl border border-emerald-600 bg-white px-6 py-3 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
          >
            <MessageCircle size={15} /> Terima Beres Dibuatin Admin
          </a>
        </div>
      </div>
    </section>
  )
}

// ─── CTA Section ──────────────────────────────────────────────────────────────
function CTASection() {
  return (
    <section className="relative overflow-hidden py-24">
      <div className="absolute inset-0 bg-gradient-to-br from-neutral-900 to-neutral-800" />
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'radial-gradient(circle at 30% 50%, #B8975A 0%, transparent 60%), radial-gradient(circle at 70% 50%, #8A6D3B 0%, transparent 60%)',
        }}
      />

      <div className="relative mx-auto max-w-2xl px-5 text-center">
        <div className="mb-5 inline-flex items-center justify-center gap-2">
          <div className="h-px w-10 bg-amber-500/50" />
          <Heart size={16} className="fill-amber-400 text-amber-400" />
          <div className="h-px w-10 bg-amber-500/50" />
        </div>

        <h2
          className="text-3xl font-bold text-white sm:text-4xl"
          style={{ fontFamily: "'Playfair Display', serif" }}
        >
          Siap Membuat Undangan Impian?
        </h2>
        <p className="mt-4 text-sm leading-relaxed text-neutral-400">
          Bergabung dengan ratusan pasangan yang sudah mempercayakan undangan digital
          pernikahan mereka kepada SAISFI.
        </p>

        <div className="mt-8 flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
          <Link
            to="/admin/login"
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white px-7 py-3.5 text-sm font-semibold text-neutral-900 shadow transition hover:bg-neutral-100 sm:w-auto"
          >
            Daftar & Mulai Gratis <ArrowRight size={16} />
          </Link>
        </div>

        <p className="mt-5 text-xs text-neutral-500">
          Daftar gratis · Tidak perlu kartu kredit · Langsung pakai
        </p>
      </div>
    </section>
  )
}

// ─── Footer ───────────────────────────────────────────────────────────────────
function Footer() {
  return (
    <footer className="border-t border-neutral-100 bg-white">
      <div className="mx-auto max-w-6xl px-5 py-10">
        <div className="flex flex-col items-center justify-between gap-6 md:flex-row">
          <div className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-700">
              <Heart size={13} className="fill-white text-white" />
            </div>
            <span
              className="text-xl font-bold text-neutral-900"
              style={{ fontFamily: "'Playfair Display', serif" }}
            >
              SAISFI
            </span>
          </div>

          <p className="text-xs text-neutral-500 text-center">
            Platform undangan pernikahan digital yang elegan dan mudah digunakan.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-5 text-xs text-neutral-500">
            <Link to="/contoh" className="hover:text-neutral-800">Contoh</Link>
            <a href="#harga" className="hover:text-neutral-800">Harga</a>
            <Link to="/syarat-ketentuan" className="hover:text-neutral-800">Syarat &amp; Ketentuan</Link>
            <Link to="/kebijakan-privasi" className="hover:text-neutral-800">Kebijakan Privasi</Link>
            <Link to="/admin/login" className="hover:text-neutral-800">Masuk</Link>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-2 text-[11px] text-neutral-500">
          <span className="font-medium text-neutral-600">Support Pembayaran:</span>
          {['QRIS', 'BCA', 'BRI', 'BNI', 'Mandiri', 'GoPay', 'OVO', 'DANA'].map((m) => (
            <span key={m} className="rounded border border-neutral-200 bg-neutral-50 px-2 py-0.5 font-medium">
              {m}
            </span>
          ))}
        </div>

        <div className="mt-6 border-t border-neutral-100 pt-6 text-center text-xs text-neutral-400">
          © {new Date().getFullYear()} SAISFI · Undangan Pernikahan Digital
        </div>
      </div>
    </footer>
  )
}

// ─── Main Export ──────────────────────────────────────────────────────────────
export default function LandingPage() {
  const { session, loading } = useSession()
  const navigate = useNavigate()
  const [redirecting, setRedirecting] = useState(false)

  // Jika callback OAuth jatuh ke '/', langsung arahkan sesuai role (superadmin / admin)
  useEffect(() => {
    const hasAuthCallback =
      window.location.search.includes('code=') ||
      window.location.hash.includes('access_token=')
    if (!hasAuthCallback) return
    if (loading) {
      setRedirecting(true)
      return
    }
    if (session?.user) {
      setRedirecting(true)
      getRoleRedirectPath(session.user.id).then((dest) => {
        navigate(dest, { replace: true })
      })
    }
  }, [session, loading, navigate])

  if (redirecting) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#F4F5F7] text-sm text-neutral-500">
        Mengarahkan ke dashboard Anda…
      </div>
    )
  }

  return (
    <div className="min-h-dvh bg-white text-neutral-900">
      <Navbar />
      <main>
        <HeroSection />
        <StatsSection />
        <FeaturesSection />
        <HowItWorksSection />
        <TemplatesSection />
        <PricingSection />
        <CTASection />
      </main>
      <Footer />
    </div>
  )
}
