import { nanoid } from 'nanoid'
import type { BuilderSection, BuilderTemplateRecord, PageDocument, WidgetType } from './types'
import { createDefaultWidget } from './widgets/catalog'

function mkWidget(
  type: WidgetType,
  propsPatch: Record<string, unknown> = {},
  stylePatch: Record<string, unknown> = {},
) {
  const base = createDefaultWidget(type)
  return {
    ...base,
    id: `wid_${nanoid(7)}`,
    props: { ...base.props, ...propsPatch },
    style: { ...base.style, ...stylePatch },
  }
}

export const BUILTIN_SECTION_TEMPLATES: BuilderTemplateRecord[] = [
  {
    id: 'blk-hero-saisfi',
    name: 'Hero Dua Kolom Modern',
    description: 'Judul besar dengan kata beraksen serif italic, daftar poin, tombol stabilo, dan gambar samping.',
    kind: 'section',
    category: 'Hero',
    tags: ['hero', 'utama', 'cta'],
    thumbnail_url: '/images/couple-phone.jpg',
    is_shared: true,
    builtin: true,
    content: {
      id: 'sec_hero_1',
      name: 'Hero Utama',
      layout: {
        contentWidth: 'boxed',
        maxWidth: 1120,
        minHeight: 460,
        gap: 36,
        verticalAlign: 'center',
      },
      background: { kind: 'color', color: '#FFFFFF' },
      advanced: { paddingY: { desktop: 64, tablet: 48, mobile: 36 }, paddingX: { desktop: 24, mobile: 16 } },
      columns: [
        {
          id: 'col_h1',
          name: 'Teks Hero',
          widthPct: 55,
          gap: 18,
          widgets: [
            mkWidget('rating', { reviewText: 'Dipercaya 2.500+ pengguna aktif di Indonesia' }),
            mkWidget(
              'heading',
              {
                text: 'Luncurkan Landing Page Impian dalam Hitungan Menit',
                tag: 'h1',
                highlightWord: 'Impian',
              },
              { fontSize: { desktop: 44, tablet: 36, mobile: 28 }, fontWeight: '800' },
            ),
            mkWidget('text', {
              text: 'Susun elemen secara visual dengan drag & drop, sesuaikan tampilan mobile, dan kumpulkan pendaftar langsung ke dashboard Anda.',
            }),
            mkWidget('button', { label: 'Mulai Sekarang', href: '#form', variant: 'lime' }),
          ],
        },
        {
          id: 'col_h2',
          name: 'Gambar Hero',
          widthPct: 45,
          gap: 16,
          widgets: [
            mkWidget('image', {
              src: '/images/couple-phone.jpg',
              alt: 'Preview Layanan',
              aspect: '4:5',
            }),
          ],
        },
      ],
    } satisfies BuilderSection,
  },
  {
    id: 'blk-features-3col',
    name: '3 Kartu Keunggulan (Bento)',
    description: 'Tiga kotak fitur sejajar dengan badge biru dan ikon hijau stabilo.',
    kind: 'section',
    category: 'Fitur',
    tags: ['fitur', 'bento', '3-kolom'],
    thumbnail_url: '',
    is_shared: true,
    builtin: true,
    content: {
      id: 'sec_feat_1',
      name: 'Daftar Fitur',
      layout: { contentWidth: 'boxed', maxWidth: 1120, minHeight: 0, gap: 20, verticalAlign: 'start' },
      background: { kind: 'color', color: 'var(--pb-bg)' },
      advanced: { htmlId: 'fitur', paddingY: { desktop: 56, mobile: 36 }, paddingX: { desktop: 24, mobile: 16 } },
      columns: [
        {
          id: 'col_f1',
          name: 'Fitur 1',
          widthPct: 33.33,
          widgets: [
            mkWidget('icon-box', {
              badge: 'Cepat',
              title: 'Editor Drag & Drop',
              description: 'Tarik judul, gambar, video, hingga form langsung ke posisi yang Anda mau.',
            }),
          ],
        },
        {
          id: 'col_f2',
          name: 'Fitur 2',
          widthPct: 33.33,
          widgets: [
            mkWidget('icon-box', {
              badge: 'Responsif',
              title: 'Rapi di Semua Layar',
              description: 'Atur ukuran font & padding terpisah untuk Desktop, Tablet, dan Smartphone.',
            }),
          ],
        },
        {
          id: 'col_f3',
          name: 'Fitur 3',
          widthPct: 33.34,
          widgets: [
            mkWidget('icon-box', {
              badge: 'Fleksibel',
              title: 'Simpan Jadi Template',
              description: 'Gunakan ulang blok favorit Anda di banyak halaman atau ekspor ke file JSON.',
            }),
          ],
        },
      ],
    } satisfies BuilderSection,
  },
  {
    id: 'blk-pricing-2col',
    name: 'Perbandingan 2 Paket Harga',
    description: 'Dua kartu tabel harga berdampingan dengan highlight paket terlaris.',
    kind: 'section',
    category: 'Harga',
    tags: ['harga', 'paket', 'pricing'],
    thumbnail_url: '',
    is_shared: true,
    builtin: true,
    content: {
      id: 'sec_price_1',
      name: 'Tabel Harga',
      layout: { contentWidth: 'boxed', maxWidth: 920, minHeight: 0, gap: 24, verticalAlign: 'start' },
      background: { kind: 'color', color: '#FFFFFF' },
      advanced: { htmlId: 'harga', paddingY: { desktop: 60, mobile: 40 }, paddingX: { desktop: 24, mobile: 16 } },
      columns: [
        {
          id: 'col_p1',
          name: 'Paket Reguler',
          widthPct: 50,
          widgets: [
            mkWidget('pricing', {
              badge: 'Hemat',
              planName: 'Paket Starter',
              price: 'Rp 75.000',
              period: 'cocok untuk kebutuhan dasar',
              highlighted: false,
              features: ['Halaman responsif penuh', 'Integrasi tombol WhatsApp', 'Optimasi SEO dasar'],
              buttonLabel: 'Pilih Starter',
              buttonHref: '#form',
            }),
          ],
        },
        {
          id: 'col_p2',
          name: 'Paket Pro',
          widthPct: 50,
          widgets: [
            mkWidget('pricing', {
              badge: 'Terlaris',
              planName: 'Paket Pro Lengkap',
              price: 'Rp 149.000',
              period: 'akses penuh tanpa batas',
              highlighted: true,
              features: [
                'Semua fitur Paket Starter',
                'Form pendaftar tersimpan di database',
                'Simpan & ekspor template kustom',
                'Dukungan prioritas tim kami',
              ],
              buttonLabel: 'Pilih Paket Pro',
              buttonHref: '#form',
            }),
          ],
        },
      ],
    } satisfies BuilderSection,
  },
  {
    id: 'blk-testimonials',
    name: 'Testimoni 2 Kolom',
    description: 'Ulasan pelanggan dengan rating bintang dan foto profil.',
    kind: 'section',
    category: 'Testimoni',
    tags: ['testimoni', 'ulasan'],
    thumbnail_url: '',
    is_shared: true,
    builtin: true,
    content: {
      id: 'sec_testi_1',
      name: 'Testimoni Pelanggan',
      layout: { contentWidth: 'boxed', maxWidth: 1040, minHeight: 0, gap: 20, verticalAlign: 'start' },
      background: { kind: 'color', color: 'var(--pb-bg)' },
      advanced: { paddingY: { desktop: 52, mobile: 36 }, paddingX: { desktop: 24, mobile: 16 } },
      columns: [
        {
          id: 'col_t1',
          name: 'Testimoni 1',
          widthPct: 50,
          widgets: [
            mkWidget('testimonial', {
              quote: 'Tampilannya sangat bersih dan modern. Konversi pendaftar kelas online kami naik hampir 2x lipat!',
              author: 'Siti Rahmawati',
              role: 'Founder Kelas Kreatif · Bandung',
              avatarUrl: '/images/guests/siti.jpg',
              stars: 5,
            }),
          ],
        },
        {
          id: 'col_t2',
          name: 'Testimoni 2',
          widthPct: 50,
          widgets: [
            mkWidget('testimonial', {
              quote: 'Bisa simpan section favorit jadi template sendiri, jadi bikin halaman promo berikutnya tinggal 5 menit.',
              author: 'Budi Santoso',
              role: 'Digital Marketer · Jakarta',
              avatarUrl: '/images/guests/budi.jpg',
              stars: 5,
            }),
          ],
        },
      ],
    } satisfies BuilderSection,
  },
  {
    id: 'blk-faq',
    name: 'Tanya Jawab (FAQ)',
    description: 'Judul tengah diikuti daftar pertanyaan accordion interaktif.',
    kind: 'section',
    category: 'FAQ',
    tags: ['faq', 'qna', 'accordion'],
    thumbnail_url: '',
    is_shared: true,
    builtin: true,
    content: {
      id: 'sec_faq_1',
      name: 'Section FAQ',
      layout: { contentWidth: 'boxed', maxWidth: 820, minHeight: 0, gap: 20, verticalAlign: 'start' },
      background: { kind: 'color', color: '#FFFFFF' },
      advanced: { htmlId: 'faq', paddingY: { desktop: 56, mobile: 36 }, paddingX: { desktop: 24, mobile: 16 } },
      columns: [
        {
          id: 'col_fq1',
          name: 'Kolom FAQ',
          widthPct: 100,
          gap: 20,
          widgets: [
            mkWidget(
              'heading',
              { text: 'Pertanyaan yang Sering Diajukan', tag: 'h2', highlightWord: 'Diajukan' },
              { textAlign: { desktop: 'center' }, fontSize: { desktop: 32, mobile: 24 } },
            ),
            mkWidget('accordion'),
          ],
        },
      ],
    } satisfies BuilderSection,
  },
  {
    id: 'blk-cta-banner',
    name: 'Banner CTA Biru & Stabilo',
    description: 'Kartu ajakan bertindak mencolok bergaya khas SAISFI.',
    kind: 'section',
    category: 'CTA',
    tags: ['cta', 'banner'],
    thumbnail_url: '',
    is_shared: true,
    builtin: true,
    content: {
      id: 'sec_cta_1',
      name: 'Banner CTA',
      layout: { contentWidth: 'boxed', maxWidth: 1080, minHeight: 0, gap: 20, verticalAlign: 'center' },
      background: { kind: 'color', color: 'transparent' },
      advanced: { paddingY: { desktop: 40, mobile: 28 }, paddingX: { desktop: 24, mobile: 16 } },
      columns: [
        {
          id: 'col_cta1',
          name: 'CTA',
          widthPct: 100,
          widgets: [mkWidget('saisfi-cta')],
        },
      ],
    } satisfies BuilderSection,
  },
]

function cloneSection(sec: BuilderSection): BuilderSection {
  const c = JSON.parse(JSON.stringify(sec)) as BuilderSection
  c.id = `sec_${nanoid(7)}`
  c.columns = c.columns.map((col) => ({
    ...col,
    id: `col_${nanoid(7)}`,
    widgets: col.widgets.map((w) => ({ ...w, id: `wid_${nanoid(7)}` })),
  }))
  return c
}

export const BUILTIN_PAGE_TEMPLATES: BuilderTemplateRecord[] = [
  {
    id: 'tpl-page-product',
    name: 'Landing Page Produk Digital',
    description: 'Halaman promosi produk lengkap: Hero, Partner Logo, 3 Fitur, Harga, Testimoni, FAQ, dan Form Order.',
    kind: 'page',
    category: 'Produk',
    tags: ['produk', 'saas', 'jualan'],
    thumbnail_url: '/images/couple-phone.jpg',
    is_shared: true,
    builtin: true,
    content: {
      sections: [
        cloneSection(BUILTIN_SECTION_TEMPLATES[0].content as BuilderSection),
        {
          id: `sec_${nanoid(7)}`,
          name: 'Logo Pembayaran',
          layout: { contentWidth: 'boxed', maxWidth: 1040, minHeight: 0, gap: 16, verticalAlign: 'center' },
          background: { kind: 'color', color: '#FFFFFF' },
          advanced: { paddingY: { desktop: 28, mobile: 20 }, paddingX: { desktop: 20, mobile: 16 } },
          columns: [{ id: `col_${nanoid(7)}`, name: 'Logo', widthPct: 100, widgets: [mkWidget('logos')] }],
        },
        cloneSection(BUILTIN_SECTION_TEMPLATES[1].content as BuilderSection),
        cloneSection(BUILTIN_SECTION_TEMPLATES[2].content as BuilderSection),
        cloneSection(BUILTIN_SECTION_TEMPLATES[3].content as BuilderSection),
        {
          id: `sec_${nanoid(7)}`,
          name: 'Form Pemesanan',
          layout: { contentWidth: 'boxed', maxWidth: 680, minHeight: 0, gap: 20, verticalAlign: 'start' },
          background: { kind: 'color', color: 'var(--pb-bg)' },
          advanced: { htmlId: 'form', paddingY: { desktop: 56, mobile: 36 }, paddingX: { desktop: 20, mobile: 16 } },
          columns: [
            {
              id: `col_${nanoid(7)}`,
              name: 'Form',
              widthPct: 100,
              widgets: [
                mkWidget(
                  'heading',
                  { text: 'Pesan Sekarang & Aktifkan Akses', tag: 'h2', highlightWord: 'Sekarang' },
                  { textAlign: { desktop: 'center' }, fontSize: { desktop: 30, mobile: 24 } },
                ),
                mkWidget('form', { formName: 'Form Pemesanan Produk', submitLabel: 'Kirim Pesanan' }),
              ],
            },
          ],
        },
        cloneSection(BUILTIN_SECTION_TEMPLATES[4].content as BuilderSection),
      ],
    } satisfies PageDocument,
  },
  {
    id: 'tpl-page-service',
    name: 'Landing Page Jasa / Kelas Kreatif',
    description: 'Cocok untuk wedding organizer, fotografer, kursus, atau agensi jasa dengan galeri & konsultasi WA.',
    kind: 'page',
    category: 'Jasa & Kelas',
    tags: ['jasa', 'wo', 'kelas', 'portofolio'],
    thumbnail_url: '/images/couple-formal.jpg',
    is_shared: true,
    builtin: true,
    content: {
      sections: [
        {
          id: `sec_${nanoid(7)}`,
          name: 'Hero Jasa',
          layout: { contentWidth: 'boxed', maxWidth: 1100, minHeight: 420, gap: 32, verticalAlign: 'center' },
          background: { kind: 'gradient', color: '#1E7AD2', gradientFrom: '#1E7AD2', gradientTo: '#3DA2EC' },
          advanced: { paddingY: { desktop: 68, mobile: 44 }, paddingX: { desktop: 24, mobile: 16 } },
          columns: [
            {
              id: `col_${nanoid(7)}`,
              name: 'Intro Jasa',
              widthPct: 60,
              gap: 16,
              widgets: [
                mkWidget(
                  'heading',
                  {
                    text: 'Jasa Pendampingan Profesional untuk Momen Terbaik Anda',
                    tag: 'h1',
                    highlightWord: 'Profesional',
                  },
                  { textColor: '#FFFFFF', fontSize: { desktop: 42, mobile: 28 }, fontWeight: '800' },
                ),
                mkWidget(
                  'text',
                  {
                    text: 'Tim berpengalaman siap membantu dari tahap konsep hingga eksekusi dengan standar kualitas tinggi dan harga transparan.',
                  },
                  { textColor: '#F0F7FF' },
                ),
                mkWidget('button', { label: 'Konsultasi Gratis', href: '#form', variant: 'lime' }),
              ],
            },
            {
              id: `col_${nanoid(7)}`,
              name: 'Statistik Jasa',
              widthPct: 40,
              gap: 14,
              widgets: [
                mkWidget('counter', {
                  value: '350+ Proyek',
                  label: 'Selesai Tepat Waktu',
                  subtext: 'Tingkat kepuasan klien 99%',
                }),
              ],
            },
          ],
        },
        {
          id: `sec_${nanoid(7)}`,
          name: 'Portofolio Galeri',
          layout: { contentWidth: 'boxed', maxWidth: 1100, minHeight: 0, gap: 24, verticalAlign: 'start' },
          background: { kind: 'color', color: '#FFFFFF' },
          advanced: { paddingY: { desktop: 56, mobile: 36 }, paddingX: { desktop: 24, mobile: 16 } },
          columns: [
            {
              id: `col_${nanoid(7)}`,
              name: 'Galeri',
              widthPct: 100,
              gap: 20,
              widgets: [
                mkWidget(
                  'heading',
                  { text: 'Portofolio Karya Pilihan', tag: 'h2', highlightWord: 'Pilihan' },
                  { textAlign: { desktop: 'center' }, fontSize: { desktop: 32, mobile: 24 } },
                ),
                mkWidget('gallery', { columns: 3 }),
              ],
            },
          ],
        },
        cloneSection(BUILTIN_SECTION_TEMPLATES[3].content as BuilderSection),
        {
          id: `sec_${nanoid(7)}`,
          name: 'Form Konsultasi',
          layout: { contentWidth: 'boxed', maxWidth: 680, minHeight: 0, gap: 20, verticalAlign: 'start' },
          background: { kind: 'color', color: '#FFFFFF' },
          advanced: { htmlId: 'form', paddingY: { desktop: 56, mobile: 36 }, paddingX: { desktop: 20, mobile: 16 } },
          columns: [
            {
              id: `col_${nanoid(7)}`,
              name: 'Form',
              widthPct: 100,
              widgets: [mkWidget('form', { formName: 'Jadwalkan Konsultasi', submitLabel: 'Kirim Permintaan' })],
            },
          ],
        },
      ],
    } satisfies PageDocument,
  },
  {
    id: 'tpl-page-webinar',
    name: 'Halaman Pendaftaran Webinar / Event',
    description: 'Dilengkapi hitung mundur acara, bar kuota kursi, materi sesi dalam tab, dan form registrasi peserta.',
    kind: 'page',
    category: 'Event & Webinar',
    tags: ['webinar', 'event', 'registrasi'],
    thumbnail_url: '/images/couple-ivory.jpg',
    is_shared: true,
    builtin: true,
    content: {
      sections: [
        {
          id: `sec_${nanoid(7)}`,
          name: 'Header Webinar',
          layout: { contentWidth: 'boxed', maxWidth: 920, minHeight: 0, gap: 24, verticalAlign: 'center' },
          background: { kind: 'color', color: '#FFFFFF' },
          advanced: { paddingY: { desktop: 60, mobile: 40 }, paddingX: { desktop: 24, mobile: 16 } },
          columns: [
            {
              id: `col_${nanoid(7)}`,
              name: 'Info Webinar',
              widthPct: 100,
              gap: 18,
              widgets: [
                mkWidget(
                  'heading',
                  {
                    text: 'Webinar Eksklusif: Strategi Persiapan Acara Modern & Efisien',
                    tag: 'h1',
                    highlightWord: 'Eksklusif:',
                  },
                  { textAlign: { desktop: 'center' }, fontSize: { desktop: 38, mobile: 26 }, fontWeight: '800' },
                ),
                mkWidget(
                  'text',
                  {
                    text: 'Sesi langsung 90 menit bersama praktisi berpengalaman + bonus template checklist siap pakai.',
                  },
                  { textAlign: { desktop: 'center' } },
                ),
                mkWidget('countdown', { label: 'Sesi Dimulai Dalam', targetDate: '2026-12-31T19:30' }),
                mkWidget('progress', { label: 'Kuota Peserta Gratis Terisi', percentage: 85 }),
              ],
            },
          ],
        },
        {
          id: `sec_${nanoid(7)}`,
          name: 'Agenda & Form Registrasi',
          layout: { contentWidth: 'boxed', maxWidth: 1080, minHeight: 0, gap: 28, verticalAlign: 'start' },
          background: { kind: 'color', color: 'var(--pb-bg)' },
          advanced: { htmlId: 'form', paddingY: { desktop: 56, mobile: 36 }, paddingX: { desktop: 24, mobile: 16 } },
          columns: [
            {
              id: `col_${nanoid(7)}`,
              name: 'Materi Sesi',
              widthPct: 52,
              gap: 18,
              widgets: [
                mkWidget('heading', { text: 'Apa Saja yang Akan Dibahas?', tag: 'h3', highlightWord: 'Dibahas?' }, { fontSize: { desktop: 26, mobile: 22 } }),
                mkWidget('icon-list', {
                  items: [
                    'Menyusun alur acara yang rapi & tepat anggaran',
                    'Automasi undangan & konfirmasi kehadiran tamu',
                    'Studi kasus nyata + sesi tanya jawab langsung',
                  ],
                }),
                mkWidget('tabs'),
              ],
            },
            {
              id: `col_${nanoid(7)}`,
              name: 'Form Peserta',
              widthPct: 48,
              widgets: [
                mkWidget('form', {
                  formName: 'Amankan Kursi Anda Gratis',
                  submitLabel: 'Daftar Webinar Sekarang',
                }),
              ],
            },
          ],
        },
      ],
    } satisfies PageDocument,
  },
]

export interface ExportedTemplatePayload {
  format: 'saisfi-builder-template-v1'
  exportedAt: string
  name: string
  description: string
  kind: 'page' | 'section'
  category: string
  tags: string[]
  content: PageDocument | BuilderSection
}

export function downloadTemplateJson(tpl: {
  name: string
  description: string
  kind: 'page' | 'section'
  category: string
  tags: string[]
  content: PageDocument | BuilderSection
}) {
  const payload: ExportedTemplatePayload = {
    format: 'saisfi-builder-template-v1',
    exportedAt: new Date().toISOString(),
    name: tpl.name,
    description: tpl.description,
    kind: tpl.kind,
    category: tpl.category,
    tags: tpl.tags,
    content: tpl.content,
  }
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  const safeFile = tpl.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'template'
  a.href = url
  a.download = `saisfi-${tpl.kind}-${safeFile}.json`
  a.click()
  URL.revokeObjectURL(url)
}

export function parseImportedTemplateJson(rawText: string): ExportedTemplatePayload {
  const parsed = JSON.parse(rawText) as Partial<ExportedTemplatePayload>
  if (parsed.format !== 'saisfi-builder-template-v1' || !parsed.content || !parsed.kind) {
    throw new Error('File JSON bukan format template SAISFI Page Builder yang valid.')
  }
  if (parsed.kind === 'page') {
    const doc = parsed.content as PageDocument
    if (!Array.isArray(doc.sections)) throw new Error('Struktur sections pada template halaman tidak valid.')
  } else if (parsed.kind === 'section') {
    const sec = parsed.content as BuilderSection
    if (!Array.isArray(sec.columns)) throw new Error('Struktur columns pada template blok tidak valid.')
  } else {
    throw new Error('Jenis template harus berupa "page" atau "section".')
  }
  return {
    format: 'saisfi-builder-template-v1',
    exportedAt: parsed.exportedAt || new Date().toISOString(),
    name: String(parsed.name || 'Template Impor').slice(0, 100),
    description: String(parsed.description || '').slice(0, 300),
    kind: parsed.kind,
    category: String(parsed.category || 'Impor').slice(0, 40),
    tags: Array.isArray(parsed.tags) ? parsed.tags.map((t) => String(t)) : [],
    content: parsed.content,
  }
}
