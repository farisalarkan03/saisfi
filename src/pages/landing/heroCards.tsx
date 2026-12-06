import { Gift, Heart, Link2, Plus, QrCode, ShoppingBag, Zap } from 'lucide-react'
import type { ReactNode } from 'react'

const base = 'flex h-full w-full flex-col justify-between border shadow-[0_20px_44px_-12px_rgba(11,17,21,0.24)]'

export const HERO_CARDS: ReactNode[] = [
  // 1. RSVP
  <div key="rsvp" className={`${base} border-white/95 bg-white p-3.5 sm:p-4`}>
    <div className="flex items-center justify-between">
      <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[9px] font-bold tracking-wider text-sky-700 uppercase">Invitation</span>
      <span className="text-[9px] font-bold text-emerald-600">92% Hadir</span>
    </div>
    <div>
      <p className="text-[10px] font-semibold text-slate-500">RSVP &amp; Kehadiran</p>
      <p className="mt-0.5 text-xl leading-tight font-extrabold tracking-tight text-slate-900 sm:text-2xl">248 Tamu</p>
    </div>
    <div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
        <div className="h-full w-[84%] rounded-full bg-[#D2F865]" />
      </div>
      <p className="mt-1.5 text-[9px] text-slate-500">Konfirmasi tamu real-time</p>
    </div>
  </div>,

  // 2. Undangan hangat
  <div key="warm" className={`${base} border-white/85 bg-gradient-to-br from-amber-500 via-orange-400 to-rose-500 p-3.5`}>
    <div className="flex items-center justify-between">
      <span className="rounded-full bg-black/25 px-2 py-0.5 text-[9px] font-bold text-white backdrop-blur-sm">Siap Sebar WA</span>
      <Heart className="h-3.5 w-3.5 fill-white/85 text-white" />
    </div>
    <div className="rounded-xl bg-white/95 p-2.5 text-slate-900 shadow-sm">
      <p className="text-lg leading-none italic" style={{ fontFamily: "'Instrument Serif', serif" }}>Alya &amp; Dimas</p>
      <p className="mt-1 text-[9px] font-semibold text-slate-500">Sabtu, 18 Okt 2026</p>
    </div>
  </div>,

  // 3. Grafik konversi
  <div key="chart" className={`${base} border-white/95 bg-white p-3.5 sm:p-4`}>
    <div className="flex items-center justify-between">
      <span className="rounded-full bg-[#D2F865]/80 px-2 py-0.5 text-[9px] font-bold tracking-wider text-[#0B1115] uppercase">Page</span>
      <span className="text-[9px] font-bold text-emerald-600">+142% Klik WA</span>
    </div>
    <div className="flex h-16 items-end gap-1.5 pt-2">
      <div className="h-[35%] flex-1 rounded-t-md bg-sky-100" />
      <div className="h-[55%] flex-1 rounded-t-md bg-sky-300" />
      <div className="h-[72%] flex-1 rounded-t-md bg-sky-500" />
      <div className="h-full flex-1 rounded-t-md bg-[#D2F865]" />
    </div>
    <p className="text-[10px] font-bold text-slate-900">Grafik Konversi Page</p>
  </div>,

  // 4. Gelap
  <div key="dark" className={`${base} border-slate-700/80 bg-[#0B1115] p-4 text-white`}>
    <div className="flex items-center justify-between">
      <span className="text-[9px] font-bold tracking-wider text-[#D2F865] uppercase">Satu Ekosistem</span>
      <span className="h-2.5 w-2.5 rounded-full bg-[#D2F865] shadow-[0_0_10px_#D2F865]" />
    </div>
    <p className="text-[13px] leading-snug font-bold tracking-tight sm:text-[14px]">
      Undangan <span className="mx-0.5 inline-block h-2.5 w-2.5 rounded-full bg-[#D2F865] align-middle" /> &amp; Landing Page dalam Hitungan Menit
    </p>
    <span className="text-[9px] font-medium text-slate-400">saisfi.my.id</span>
  </div>,

  // 5. Builder
  <div key="builder" className={`${base} items-center justify-center border-white/50 bg-gradient-to-br from-sky-300/70 to-blue-600/80 p-4 text-center text-white`}>
    <div className="mb-2.5 flex h-11 w-11 items-center justify-center rounded-full bg-white text-sky-600 shadow-md">
      <Plus className="h-5 w-5" strokeWidth={2.8} />
    </div>
    <p className="text-xs leading-tight font-extrabold sm:text-sm">Pilih Tema &amp; Edit</p>
    <p className="mt-1 text-[10px] text-white/90">Tanpa coding</p>
  </div>,

  // 6. Metrik
  <div key="metric" className={`${base} border-white/95 bg-white p-3.5 sm:p-4`}>
    <div>
      <p className="text-[9px] font-semibold text-slate-500">Metrik Pengunjung</p>
      <p className="mt-1 text-xl leading-none font-extrabold tracking-tight text-slate-900 sm:text-2xl">4.820+</p>
      <p className="mt-0.5 text-[9px] font-bold text-sky-600">Views Aktif</p>
    </div>
    <div className="flex flex-wrap gap-1">
      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[8px] font-bold text-slate-900">RSVP</span>
      <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[8px] font-bold text-sky-700">QR Check-in</span>
      <span className="rounded-full bg-[#D2F865]/70 px-2 py-0.5 text-[8px] font-bold text-[#0B1115]">Bio Link</span>
      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[8px] font-bold text-slate-900">Katalog</span>
    </div>
  </div>,

  // 7. QR
  <div key="qr" className={`${base} border-white/95 bg-white p-3.5 sm:p-4`}>
    <div className="flex items-center justify-between">
      <span className="text-[10px] font-extrabold text-slate-900">QR Check-in</span>
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[9px] font-bold text-emerald-700">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Live
      </span>
    </div>
    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-900">
      <QrCode className="h-9 w-9" />
    </div>
    <p className="text-center text-[10px] font-bold text-slate-900">Scan Cepat 1 Detik</p>
  </div>,

  // 8. Custom link
  <div key="link" className={`${base} border-slate-700/80 bg-[#0B1115] p-4 text-white`}>
    <div className="flex items-center justify-between">
      <span className="rounded-full bg-[#D2F865] px-2 py-0.5 text-[9px] font-bold text-[#0B1115]">Aktif Instan</span>
      <Link2 className="h-4 w-4 text-[#D2F865]" />
    </div>
    <div>
      <p className="text-[9px] text-slate-400">Custom Link</p>
      <p className="mt-0.5 text-xs font-extrabold tracking-tight break-all text-white sm:text-sm">saisfi.my.id/namamu</p>
    </div>
    <p className="text-[9px] text-slate-400">Siap bagikan ke WA &amp; IG</p>
  </div>,

  // 9. Amplop digital
  <div key="gift" className={`${base} border-white/95 bg-white p-3.5 sm:p-4`}>
    <div className="flex items-center justify-between">
      <span className="text-[10px] font-extrabold text-slate-900">Amplop Digital</span>
      <Gift className="h-3.5 w-3.5 text-sky-600" />
    </div>
    <div className="space-y-1.5">
      <div className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-2 py-1.5 text-[9px]">
        <span className="font-bold text-slate-900">BCA</span>
        <span className="text-slate-500">8810 •••• 92</span>
      </div>
      <div className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-2 py-1.5 text-[9px]">
        <span className="font-bold text-slate-900">QRIS / Dana</span>
        <span className="font-bold text-sky-600">Salin</span>
      </div>
    </div>
    <p className="text-[9px] font-semibold text-slate-500">Salin Rekening 1 Klik</p>
  </div>,

  // 10. Lime
  <div key="lime" className={`${base} border-[#C4EE4E] bg-[#D2F865] p-4 text-[#0B1115]`}>
    <div className="flex items-center justify-between">
      <span className="rounded-full bg-[#0B1115] px-2 py-0.5 text-[9px] font-extrabold tracking-wider text-[#D2F865] uppercase">Cepat</span>
      <Zap className="h-4 w-4" />
    </div>
    <div>
      <p className="text-2xl leading-none font-extrabold tracking-tight sm:text-3xl">5 Menit</p>
      <p className="mt-1.5 text-[10px] leading-snug font-semibold text-[#0B1115]/80">Dari edit langsung online &amp; siap tayang.</p>
    </div>
  </div>,

  // 11. Katalog
  <div key="catalog" className={`${base} border-white/95 bg-white p-3.5 sm:p-4`}>
    <div className="flex items-center justify-between">
      <span className="text-[10px] font-extrabold text-slate-900">Katalog UMKM</span>
      <ShoppingBag className="h-3.5 w-3.5 text-emerald-600" />
    </div>
    <div className="rounded-xl border border-slate-100 bg-slate-50 p-2">
      <p className="text-[10px] font-bold text-slate-900">Paket Hampers</p>
      <p className="text-[9px] font-extrabold text-sky-600">Rp 125.000</p>
    </div>
    <div className="rounded-full bg-[#0B1115] py-1.5 text-center text-[9px] font-bold text-[#D2F865]">Order via WhatsApp →</div>
  </div>,

  // 12. Ucapan
  <div key="wish" className={`${base} border-white/40 bg-gradient-to-br from-sky-500 to-blue-600 p-3.5 text-white sm:p-4`}>
    <div className="flex items-center justify-between">
      <span className="text-[10px] font-extrabold">Ucapan &amp; Doa</span>
      <span className="rounded-full bg-white/20 px-2 py-0.5 text-[9px] font-bold">Live</span>
    </div>
    <div className="space-y-1.5">
      <div className="rounded-xl bg-white/95 p-2 text-slate-900 shadow-sm">
        <p className="text-[9px] font-bold">Rina K.</p>
        <p className="truncate text-[8px] text-slate-500">"Samawa selalu ya!"</p>
      </div>
      <div className="rounded-xl bg-white/90 p-2 text-slate-900 shadow-sm">
        <p className="text-[9px] font-bold">Budi S.</p>
        <p className="truncate text-[8px] text-slate-500">"InsyaAllah hadir!"</p>
      </div>
    </div>
  </div>,
]
