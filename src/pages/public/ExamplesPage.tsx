import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Blocks, Heart, Monitor, Smartphone, Sparkles, Tablet } from 'lucide-react'
import InvitationRenderer from '@/components/InvitationRenderer'
import PhoneFrame from '@/components/PhoneFrame'
import PageRenderer from '@/pageBuilder/PageRenderer'
import { BUILTIN_PAGE_TEMPLATES } from '@/pageBuilder/presets'
import type { DeviceMode, PageDocument } from '@/pageBuilder/types'
import { TEMPLATE_CATALOG, styleOf } from '@/templates'
import type { Section } from '@/types/sections'

function buildDemoSections(templateId: string): Section[] {
  const tpl = styleOf(templateId)
  return [
    {
      id: 'demo-cover',
      type: 'cover',
      visible: true,
      props: {
        title: 'Angel & Anton',
        subtitle: 'The Wedding of',
        date: '2026-08-22T09:00:00+07:00',
        photoUrl: tpl.defaultCouplePhoto,
        variant: (tpl.variants.cover as 'center' | 'split' | 'fullbleed') ?? 'center',
      },
    },
    {
      id: 'demo-quote',
      type: 'quote',
      visible: true,
      props: {
        greeting: "Assalamu'alaikum Warahmatullahi Wabarakatuh",
        intro:
          'Dengan memohon rahmat dan ridha Allah SWT, kami mengundang Bapak/Ibu/Saudara/i untuk hadir dalam acara pernikahan kami.',
        arabicText:
          'وَمِنْ آيَاتِهِ أَنْ خَلَقَ لَكُم مِّنْ أَنفُسِكُمْ أَزْوَاجًا لِّتَسْكُنُوا إِلَيْهَا وَجَعَلَ بَيْنَكُم مَّوَدَّةً وَرَحْمَةً',
        text: 'Dan di antara tanda-tanda kebesaran-Nya ialah Dia menciptakan pasangan-pasangan untukmu dari jenismu sendiri agar kamu cenderung dan merasa tenteram kepadanya.',
        source: 'QS. Ar-Rum: 21',
      },
    },
    {
      id: 'demo-couple',
      type: 'couple',
      visible: true,
      props: {
        bride: {
          nickname: 'Angel',
          fullName: 'Angelina Putri Maharani, S.Pd.',
          parents: 'Putri dari Bapak H. Ahmad & Ibu Hj. Siti Aminah',
          photoUrl: '',
          instagram: '@angelmaharani',
        },
        groom: {
          nickname: 'Anton',
          fullName: 'Muhammad Anton Wijaya, S.T.',
          parents: 'Putra dari Bapak H. Hendra & Ibu Hj. Nurhayati',
          photoUrl: '',
          instagram: '@antonwijaya',
        },
      },
    },
    {
      id: 'demo-countdown',
      type: 'countdown',
      visible: true,
      props: { targetDate: '2026-08-22T09:00:00+07:00', label: 'Menuju Hari Bahagia' },
    },
    {
      id: 'demo-event',
      type: 'event',
      visible: true,
      props: {
        variant: (tpl.variants.event as 'cards' | 'timeline') ?? 'cards',
        events: [
          {
            id: 'akad',
            label: 'Akad Nikah',
            date: '2026-08-22',
            timeStart: '08:00',
            timeEnd: '10:00',
            tz: 'WIB',
            venue: 'Masjid Agung Al-Ikhlas',
            address: 'Jl. Kemerdekaan No. 12, Jakarta Selatan',
            mapsUrl: 'https://maps.google.com',
          },
          {
            id: 'resepsi',
            label: 'Resepsi Pernikahan',
            date: '2026-08-22',
            timeStart: '11:00',
            timeEnd: '14:00',
            tz: 'WIB',
            venue: 'Grand Ballroom Lumiere',
            address: 'Jl. Kemerdekaan No. 12, Jakarta Selatan',
            mapsUrl: 'https://maps.google.com',
          },
        ],
      },
    },
    {
      id: 'demo-gallery',
      type: 'gallery',
      visible: true,
      props: {
        variant: (tpl.variants.gallery as 'grid' | 'masonry' | 'carousel') ?? 'grid',
        images: [
          { url: '/images/couple-ivory.jpg', caption: 'Momen Bahagia' },
          { url: '/images/couple-formal.jpg', caption: 'Prewedding Muslim' },
        ],
      },
    },
    {
      id: 'demo-gift',
      type: 'gift',
      visible: true,
      props: {
        intro: 'Doa restu Anda merupakan karunia terindah bagi kami.',
        accounts: [{ bank: 'BCA', number: '1234567890', holder: 'Angelina Putri Maharani' }],
        qrisUrl: '',
        address: 'Jl. Melati Indah No. 25, Jakarta Selatan',
      },
    },
    {
      id: 'demo-rsvp',
      type: 'rsvp',
      visible: true,
      props: {
        title: 'Konfirmasi Kehadiran & Ucapan',
        subtitle: 'Kirimkan doa restu serta stiker ucapan terbaik untuk kami.',
        enableStickers: true,
        maxPax: 5,
      },
    },
    {
      id: 'demo-closing',
      type: 'closing',
      visible: true,
      props: {
        message: 'Atas kehadiran dan doa restu Bapak/Ibu/Saudara/i, kami ucapkan terima kasih.',
        arabicDoa: 'بَارَكَ اللهُ لَكَ وَبَارَكَ عَلَيْكَ وَجَمَعَ بَيْنَكُمَا فِي خَيْرٍ',
        closingGreeting: "Wassalamu'alaikum Warahmatullahi Wabarakatuh",
        signature: 'Angel & Anton',
        familyNote: 'Beserta keluarga besar',
      },
    },
  ]
}

export default function ExamplesPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const initialTab = searchParams.get('tab') === 'halaman' ? 'halaman' : 'undangan'
  const [modeTab, setModeTab] = useState<'undangan' | 'halaman'>(initialTab)

  const initialId = searchParams.get('tema')
  const [selectedId, setSelectedId] = useState<string>(
    TEMPLATE_CATALOG.some((t) => t.id === initialId) ? initialId! : TEMPLATE_CATALOG[0].id,
  )

  const initialPageTplId = searchParams.get('tpl')
  const [selectedPageTplId, setSelectedPageTplId] = useState<string>(
    BUILTIN_PAGE_TEMPLATES.some((t) => t.id === initialPageTplId)
      ? initialPageTplId!
      : BUILTIN_PAGE_TEMPLATES[0].id,
  )
  const [pageDevice, setPageDevice] = useState<DeviceMode>('desktop')

  const active = TEMPLATE_CATALOG.find((t) => t.id === selectedId) ?? TEMPLATE_CATALOG[0]
  const previewSections = useMemo(() => buildDemoSections(active.id), [active.id])
  const activePageTpl =
    BUILTIN_PAGE_TEMPLATES.find((t) => t.id === selectedPageTplId) ?? BUILTIN_PAGE_TEMPLATES[0]

  return (
    <div className="min-h-dvh bg-[#F6F8FB] text-[#111315]">
      <header className="border-b border-neutral-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <Link to="/" className="inline-flex items-center gap-2 text-xs font-medium text-neutral-600 hover:text-neutral-900">
            <ArrowLeft size={15} /> Kembali ke Beranda
          </Link>
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#D9F95F] text-[#111315]">
              <Heart size={13} className="fill-current" />
            </div>
            <span className="text-lg font-extrabold tracking-tight">SAISFI</span>
          </div>
          <Link
            to={modeTab === 'halaman' ? '/admin/pages' : '/admin/login'}
            className="rounded-xl bg-[#111315] px-4 py-2 text-xs font-semibold text-white hover:bg-neutral-800"
          >
            Pakai Template
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 py-10">
        <div className="text-center">
          <div className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white p-1 shadow-2xs">
            <button
              type="button"
              onClick={() => {
                setModeTab('undangan')
                setSearchParams({ tab: 'undangan' })
              }}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition ${
                modeTab === 'undangan' ? 'bg-[#111315] text-white' : 'text-neutral-600 hover:text-[#111315]'
              }`}
            >
              <Sparkles size={13} /> Tema Undangan (12)
            </button>
            <button
              type="button"
              onClick={() => {
                setModeTab('halaman')
                setSearchParams({ tab: 'halaman' })
              }}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition ${
                modeTab === 'halaman' ? 'bg-[#D9F95F] text-[#111315]' : 'text-neutral-600 hover:text-[#111315]'
              }`}
            >
              <Blocks size={13} /> Template Halaman Web ({BUILTIN_PAGE_TEMPLATES.length})
            </button>
          </div>

          <h1 className="mt-1 text-3xl font-bold" style={{ fontFamily: "'Playfair Display', serif" }}>
            {modeTab === 'halaman' ? 'Koleksi Template Halaman SAISFI' : 'Contoh Desain Undangan SAISFI'}
          </h1>
          <p className="mt-2 text-sm text-neutral-600">
            {modeTab === 'halaman'
              ? 'Pilih salah satu template halaman siap pakai untuk melihat pratinjau penuh di layar Desktop, Tablet, dan HP.'
              : 'Pilih salah satu dari 12 tema di sebelah kiri untuk melihat tampilan interaktif di layar HP.'}
          </p>
        </div>

        {modeTab === 'halaman' ? (
          <div className="mt-8 space-y-6">
            {/* Selector Cards */}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {BUILTIN_PAGE_TEMPLATES.map((tpl) => {
                const isSelected = tpl.id === activePageTpl.id
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setSelectedPageTplId(tpl.id)}
                    className={`flex items-center gap-3 rounded-2xl border bg-white p-3.5 text-left transition ${
                      isSelected
                        ? 'border-[#111315] ring-2 ring-[#D9F95F]'
                        : 'border-neutral-200 hover:border-neutral-400'
                    }`}
                  >
                    <div className="h-14 w-16 shrink-0 overflow-hidden rounded-xl border border-black/10 bg-[#F6F8FB]">
                      {tpl.thumbnail_url && (
                        <img src={tpl.thumbnail_url} alt={tpl.name} className="h-full w-full object-cover object-top" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="inline-block rounded-full bg-[#D9F95F] px-2 py-0.5 text-[9px] font-bold text-[#111315]">
                        {tpl.category}
                      </span>
                      <p className="mt-1 truncate text-sm font-bold text-neutral-900">{tpl.name}</p>
                      <p className="line-clamp-1 text-[11px] text-neutral-500">{tpl.description}</p>
                    </div>
                  </button>
                )
              })}
            </div>

            {/* Viewport Switcher + Live Full Preview */}
            <div className="rounded-[28px] border border-neutral-200 bg-[#E9EEF5] p-3 sm:p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white px-4 py-2.5 shadow-2xs">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-[#111315]">{activePageTpl.name}</span>
                  <span className="hidden text-[11px] text-neutral-400 sm:inline">· Pratinjau Interaktif</span>
                </div>
                <div className="flex items-center gap-1 rounded-full bg-[#F6F8FB] p-1">
                  {(
                    [
                      { id: 'desktop', label: 'Desktop', icon: Monitor },
                      { id: 'tablet', label: 'Tablet', icon: Tablet },
                      { id: 'mobile', label: 'HP', icon: Smartphone },
                    ] as const
                  ).map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setPageDevice(d.id)}
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold transition ${
                        pageDevice === d.id ? 'bg-[#111315] text-white' : 'text-neutral-600 hover:text-[#111315]'
                      }`}
                    >
                      <d.icon size={13} /> {d.label}
                    </button>
                  ))}
                </div>
              </div>

              <div
                className="mx-auto max-h-[82dvh] overflow-y-auto rounded-3xl bg-white shadow-xl transition-all duration-200"
                style={{
                  maxWidth: pageDevice === 'mobile' ? '390px' : pageDevice === 'tablet' ? '768px' : '1040px',
                }}
              >
                <PageRenderer
                  doc={activePageTpl.content as PageDocument}
                  settings={{
                    showHeader: activePageTpl.defaultSettings?.showHeader ?? false,
                    showFooter: activePageTpl.defaultSettings?.showFooter ?? false,
                  }}
                  device={pageDevice}
                  previewMode
                />
              </div>
            </div>
          </div>
        ) : (
        <div className="mt-8 grid gap-8 lg:grid-cols-[340px_1fr]">
          <div className="max-h-[760px] space-y-2.5 overflow-y-auto pr-1">
            {TEMPLATE_CATALOG.map((tpl, idx) => {
              const isSelected = tpl.id === active.id
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => setSelectedId(tpl.id)}
                  className={`flex w-full items-center gap-3 rounded-2xl border bg-white p-3.5 text-left transition ${
                    isSelected
                      ? 'border-[#111315] ring-2 ring-[#D9F95F]'
                      : 'border-neutral-200 hover:border-neutral-400'
                  }`}
                >
                  <div
                    className="relative flex h-14 w-14 shrink-0 flex-col items-center justify-end overflow-hidden rounded-xl border border-black/10 pb-1.5"
                    style={{ backgroundColor: tpl.defaultTheme.background }}
                  >
                    <img
                      src={tpl.floralPng}
                      alt=""
                      className="pointer-events-none absolute top-0 left-1/2 max-h-6 w-12 -translate-x-1/2 object-contain object-top opacity-90"
                    />
                    <span
                      className="relative z-10 rounded-md px-1.5 py-0.5 text-[11px] font-extrabold shadow-2xs"
                      style={{ backgroundColor: tpl.defaultTheme.surface, color: tpl.defaultTheme.primary }}
                    >
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-bold text-neutral-900">{tpl.name}</p>
                      <span className="shrink-0 rounded-full bg-neutral-100 px-2 py-0.5 text-[10px] font-medium text-neutral-600">
                        {tpl.tag}
                      </span>
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-[11px] text-neutral-500">{tpl.description}</p>
                  </div>
                </button>
              )
            })}
          </div>

          <div className="rounded-[28px] border border-neutral-200 bg-neutral-200/70 p-4 sm:p-6">
            <PhoneFrame>
              <InvitationRenderer
                templateId={active.id}
                theme={active.defaultTheme}
                sections={previewSections}
                coupleTitle="Angel & Anton"
                guestName="Bapak/Ibu Tamu Undangan"
                planCode="platinum"
                preview
              />
            </PhoneFrame>
          </div>
        </div>
        )}
      </main>
    </div>
  )
}
