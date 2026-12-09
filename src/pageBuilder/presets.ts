import { nanoid } from 'nanoid'
import type { BuilderSection, BuilderTemplateRecord, PageDocument, WidgetType } from './types'
import { createDefaultWidget } from './widgets/catalog'

function mkWidget(
  type: WidgetType,
  propsPatch: Record<string, unknown> = {},
  stylePatch: Record<string, unknown> = {},
  advancedPatch: Record<string, unknown> = {},
) {
  const base = createDefaultWidget(type)
  return {
    ...base,
    id: `wid_${nanoid(7)}`,
    props: { ...base.props, ...propsPatch },
    style: { ...base.style, ...stylePatch },
    advanced: { ...base.advanced, ...advancedPatch },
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
    id: 'tpl-page-photographer-x',
    name: 'Photographer X — Monochrome Photography Studio',
    description:
      'Template khusus fotografi monokrom elegan: navbar & split hero studio, kampanye produk terbaru ber-EXIF, kolase 3 foto About Me, paket layanan, galeri album & print store interaktif, testimoni klien, hingga footer lengkap.',
    kind: 'page',
    category: 'Fotografi',
    tags: ['fotografi', 'photographer', 'monokrom', 'portofolio', 'studio', 'produk', 'dark'],
    thumbnail_url: '/images/pages/photo-hero-photographer.jpg',
    is_shared: true,
    builtin: true,
    defaultSettings: { showHeader: false, showFooter: false },
    content: {
      sections: [
        {
          id: `sec_${nanoid(7)}`,
          name: 'Navbar & Hero Studio (Photographer X)',
          layout: { contentWidth: 'boxed', maxWidth: 1080, minHeight: 0, gap: 24, verticalAlign: 'center' },
          background: { kind: 'color', color: '#0A0A0A' },
          advanced: {
            htmlId: 'top',
            cssClass: 'border-b border-white/[0.08]',
            paddingY: { desktop: 18, tablet: 16, mobile: 14 },
            paddingX: { desktop: 28, mobile: 18 },
          },
          columns: [
            {
              id: `col_${nanoid(7)}`,
              name: 'Hero Fotografer',
              widthPct: 100,
              widgets: [
                mkWidget('photo-hero', {}, { fontFamily: "'Plus Jakarta Sans', 'Inter', system-ui, sans-serif" }),
              ],
            },
          ],
        },
        {
          id: `sec_${nanoid(7)}`,
          name: 'Karya Kampanye Terbaru (Browse My Latest Work)',
          layout: { contentWidth: 'boxed', maxWidth: 1080, minHeight: 0, gap: 24, verticalAlign: 'start' },
          background: { kind: 'color', color: '#050505' },
          advanced: {
            htmlId: 'work',
            paddingY: { desktop: 88, tablet: 64, mobile: 48 },
            paddingX: { desktop: 28, mobile: 18 },
          },
          columns: [
            {
              id: `col_${nanoid(7)}`,
              name: '2 Kampanye Unggulan',
              widthPct: 100,
              widgets: [
                mkWidget(
                  'photo-latest-work',
                  {},
                  { fontFamily: "'Plus Jakarta Sans', 'Inter', system-ui, sans-serif" },
                ),
              ],
            },
          ],
        },
        {
          id: `sec_${nanoid(7)}`,
          name: 'Tentang Fotografer & Kolase 3 Foto (About Me)',
          layout: { contentWidth: 'boxed', maxWidth: 1080, minHeight: 0, gap: 28, verticalAlign: 'center' },
          background: { kind: 'color', color: '#232323' },
          advanced: {
            htmlId: 'about',
            paddingY: { desktop: 88, tablet: 64, mobile: 48 },
            paddingX: { desktop: 28, mobile: 18 },
          },
          columns: [
            {
              id: `col_${nanoid(7)}`,
              name: 'Kolase About Me',
              widthPct: 100,
              widgets: [
                mkWidget(
                  'photo-about-collage',
                  {},
                  { fontFamily: "'Plus Jakarta Sans', 'Inter', system-ui, sans-serif" },
                ),
              ],
            },
          ],
        },
        {
          id: `sec_${nanoid(7)}`,
          name: 'Layanan & Paket Fotografi Komersial',
          layout: { contentWidth: 'boxed', maxWidth: 1080, minHeight: 0, gap: 24, verticalAlign: 'start' },
          background: { kind: 'color', color: '#080808' },
          advanced: {
            htmlId: 'services',
            cssClass: 'border-b border-white/[0.06]',
            paddingY: { desktop: 84, tablet: 64, mobile: 48 },
            paddingX: { desktop: 28, mobile: 18 },
          },
          columns: [
            {
              id: `col_${nanoid(7)}`,
              name: '3 Paket Fotografi',
              widthPct: 100,
              widgets: [
                mkWidget('photo-services', {}, { fontFamily: "'Plus Jakarta Sans', 'Inter', system-ui, sans-serif" }),
              ],
            },
          ],
        },
        {
          id: `sec_${nanoid(7)}`,
          name: 'Galeri Album & Fine Art Print Store',
          layout: { contentWidth: 'boxed', maxWidth: 1080, minHeight: 0, gap: 24, verticalAlign: 'start' },
          background: { kind: 'color', color: '#1A1A1A' },
          advanced: {
            htmlId: 'albums',
            paddingY: { desktop: 84, tablet: 64, mobile: 48 },
            paddingX: { desktop: 28, mobile: 18 },
          },
          columns: [
            {
              id: `col_${nanoid(7)}`,
              name: 'Grid Album & Lightbox',
              widthPct: 100,
              widgets: [
                mkWidget(
                  'photo-albums-grid',
                  {},
                  { fontFamily: "'Plus Jakarta Sans', 'Inter', system-ui, sans-serif" },
                ),
              ],
            },
          ],
        },
        {
          id: `sec_${nanoid(7)}`,
          name: 'Testimoni Klien & Brand Partner',
          layout: { contentWidth: 'boxed', maxWidth: 1080, minHeight: 0, gap: 24, verticalAlign: 'start' },
          background: { kind: 'color', color: '#080808' },
          advanced: {
            htmlId: 'testimonials',
            cssClass: 'border-b border-white/[0.06]',
            paddingY: { desktop: 84, tablet: 64, mobile: 48 },
            paddingX: { desktop: 28, mobile: 18 },
          },
          columns: [
            {
              id: `col_${nanoid(7)}`,
              name: 'Slider Ulasan & Logo Studio',
              widthPct: 100,
              widgets: [
                mkWidget(
                  'photo-testimonials',
                  {},
                  { fontFamily: "'Plus Jakarta Sans', 'Inter', system-ui, sans-serif" },
                ),
              ],
            },
          ],
        },
        {
          id: `sec_${nanoid(7)}`,
          name: 'CTA Booking Studio & Footer Lengkap',
          layout: { contentWidth: 'boxed', maxWidth: 1080, minHeight: 0, gap: 24, verticalAlign: 'start' },
          background: { kind: 'color', color: '#0C0C0C' },
          advanced: {
            htmlId: 'contact',
            paddingY: { desktop: 76, tablet: 56, mobile: 44 },
            paddingX: { desktop: 28, mobile: 18 },
          },
          columns: [
            {
              id: `col_${nanoid(7)}`,
              name: 'Kontak & Footer Photographer X',
              widthPct: 100,
              widgets: [
                mkWidget('photo-footer', {}, { fontFamily: "'Plus Jakarta Sans', 'Inter', system-ui, sans-serif" }),
              ],
            },
          ],
        },
      ],
    } satisfies PageDocument,
  },
  {
    id: 'tpl-page-minimal-dev',
    name: 'Minimalist Developer Portfolio',
    description:
      'Portofolio software developer minimalis bersih: navbar GitHub, hero & status badge, tech stack, 3 kartu proyek arsitektur, about, timeline pengalaman, dan kontak.',
    kind: 'page',
    category: 'Portofolio',
    tags: ['developer', 'portofolio', 'minimalis', 'software', 'jordan'],
    thumbnail_url: '/images/pages/dev-proj-api.svg',
    is_shared: true,
    builtin: true,
    defaultSettings: { showHeader: false, showFooter: false },
    content: {
      sections: [
        {
          id: `sec_${nanoid(7)}`,
          name: 'Navbar Portofolio',
          layout: { contentWidth: 'boxed', maxWidth: 960, minHeight: 0, gap: 16, verticalAlign: 'center' },
          background: { kind: 'color', color: '#FAF9F5' },
          advanced: { paddingY: { desktop: 20, mobile: 14 }, paddingX: { desktop: 28, mobile: 16 } },
          columns: [
            {
              id: `col_${nanoid(7)}`,
              name: 'Header Nav',
              widthPct: 100,
              widgets: [
                mkWidget(
                  'page-navbar',
                  {
                    variant: 'minimal-dev',
                    brandText: 'JORDAN LEE',
                    links: [
                      { label: 'Home', href: '#top' },
                      { label: 'Projects', href: '#projects' },
                      { label: 'About', href: '#about' },
                      { label: 'Contact', href: '#contact' },
                    ],
                    ctaLabel: 'GitHub',
                    ctaHref: 'https://github.com',
                  },
                  { fontFamily: "'Inter', system-ui, sans-serif" },
                ),
              ],
            },
          ],
        },
        {
          id: `sec_${nanoid(7)}`,
          name: 'Hero Developer',
          layout: { contentWidth: 'boxed', maxWidth: 960, minHeight: 0, gap: 32, verticalAlign: 'center' },
          background: { kind: 'color', color: '#FAF9F5' },
          advanced: { htmlId: 'top', paddingY: { desktop: 36, mobile: 24 }, paddingX: { desktop: 28, mobile: 16 } },
          columns: [
            {
              id: `col_${nanoid(7)}`,
              name: 'Intro Developer',
              widthPct: 64,
              gap: 18,
              widgets: [
                mkWidget(
                  'heading',
                  {
                    text: "Hey, I'm Jordan.\nI build reliable software.",
                    tag: 'h1',
                    highlightWord: '',
                  },
                  {
                    fontFamily: "'Inter', system-ui, sans-serif",
                    fontSize: { desktop: 44, tablet: 36, mobile: 28 },
                    fontWeight: '800',
                    textColor: '#141413',
                  },
                ),
                mkWidget(
                  'text',
                  {
                    text: 'Full-stack developer focused on backend systems,\nclean interfaces, and scalable applications.',
                  },
                  {
                    fontFamily: "'Inter', system-ui, sans-serif",
                    fontSize: { desktop: 15, mobile: 14 },
                    textColor: '#575652',
                  },
                ),
                mkWidget(
                  'button-row',
                  {
                    primaryLabel: 'View Projects',
                    primaryHref: '#projects',
                    secondaryLabel: 'Get in Touch',
                    secondaryHref: '#contact',
                  },
                  { fontFamily: "'Inter', system-ui, sans-serif" },
                ),
              ],
            },
            {
              id: `col_${nanoid(7)}`,
              name: 'Foto & Status',
              widthPct: 36,
              gap: 12,
              widgets: [
                mkWidget(
                  'avatar-status',
                  {
                    avatarUrl: '/images/pages/dev-portrait.jpg',
                    alt: 'Jordan Lee',
                    statusText: 'Open to opportunities',
                    statusColor: '#22C55E',
                    ringColor: '#EDEAE2',
                  },
                  { fontFamily: "'Inter', system-ui, sans-serif" },
                ),
              ],
            },
          ],
        },
        {
          id: `sec_${nanoid(7)}`,
          name: 'Tech Stack',
          layout: { contentWidth: 'boxed', maxWidth: 960, minHeight: 0, gap: 16, verticalAlign: 'start' },
          background: { kind: 'color', color: '#FAF9F5' },
          advanced: { paddingY: { desktop: 20, mobile: 16 }, paddingX: { desktop: 28, mobile: 16 } },
          columns: [
            {
              id: `col_${nanoid(7)}`,
              name: 'Daftar Teknologi',
              widthPct: 100,
              gap: 14,
              widgets: [
                mkWidget(
                  'heading',
                  { text: 'Tech stack', tag: 'h2', highlightWord: '' },
                  {
                    fontFamily: "'Inter', system-ui, sans-serif",
                    fontSize: { desktop: 18, mobile: 16 },
                    fontWeight: '700',
                    textColor: '#18181B',
                  },
                ),
                mkWidget('tech-stack', {}, { fontFamily: "'Inter', system-ui, sans-serif" }),
              ],
            },
          ],
        },
        {
          id: `sec_${nanoid(7)}`,
          name: 'Judul Featured Projects',
          layout: { contentWidth: 'boxed', maxWidth: 960, minHeight: 0, gap: 12, verticalAlign: 'start' },
          background: { kind: 'color', color: '#FAF9F5' },
          advanced: { htmlId: 'projects', paddingY: { desktop: 16, mobile: 12 }, paddingX: { desktop: 28, mobile: 16 } },
          columns: [
            {
              id: `col_${nanoid(7)}`,
              name: 'Judul Proyek',
              widthPct: 100,
              widgets: [
                mkWidget(
                  'heading',
                  { text: 'Featured projects', tag: 'h2', highlightWord: '' },
                  {
                    fontFamily: "'Inter', system-ui, sans-serif",
                    fontSize: { desktop: 18, mobile: 16 },
                    fontWeight: '700',
                    textColor: '#18181B',
                  },
                ),
              ],
            },
          ],
        },
        {
          id: `sec_${nanoid(7)}`,
          name: 'Kartu Featured Projects',
          layout: { contentWidth: 'boxed', maxWidth: 960, minHeight: 0, gap: 18, verticalAlign: 'start' },
          background: { kind: 'color', color: '#FAF9F5' },
          advanced: { paddingY: { desktop: 6, mobile: 6 }, paddingX: { desktop: 28, mobile: 16 } },
          columns: [
            {
              id: `col_${nanoid(7)}`,
              name: 'Proyek 1',
              widthPct: 33.33,
              widgets: [
                mkWidget(
                  'card',
                  {
                    variant: 'dev-project',
                    imageUrl: '/images/pages/dev-proj-api.svg',
                    title: 'API RATE LIMITER',
                    tag: 'Node.js · Redis · TypeScript',
                    description: '',
                    buttonLabel: 'View Project',
                    buttonHref: '#contact',
                  },
                  { bgColor: 'transparent', shadow: 'none', fontFamily: "'Inter', system-ui, sans-serif" },
                ),
              ],
            },
            {
              id: `col_${nanoid(7)}`,
              name: 'Proyek 2',
              widthPct: 33.33,
              widgets: [
                mkWidget(
                  'card',
                  {
                    variant: 'dev-project',
                    imageUrl: '/images/pages/dev-proj-analytics.svg',
                    title: 'ANALYTICS DASHBOARD',
                    tag: 'React · PostgreSQL · API',
                    description: '',
                    buttonLabel: 'View Project',
                    buttonHref: '#contact',
                  },
                  { bgColor: 'transparent', shadow: 'none', fontFamily: "'Inter', system-ui, sans-serif" },
                ),
              ],
            },
            {
              id: `col_${nanoid(7)}`,
              name: 'Proyek 3',
              widthPct: 33.34,
              widgets: [
                mkWidget(
                  'card',
                  {
                    variant: 'dev-project',
                    imageUrl: '/images/pages/dev-proj-deploy.svg',
                    title: 'DEPLOYMENT TOOLKIT',
                    tag: 'Docker · Cloud · CI/CD',
                    description: '',
                    buttonLabel: 'View Project',
                    buttonHref: '#contact',
                  },
                  { bgColor: 'transparent', shadow: 'none', fontFamily: "'Inter', system-ui, sans-serif" },
                ),
              ],
            },
          ],
        },
        {
          id: `sec_${nanoid(7)}`,
          name: 'About, Experience & Contact',
          layout: { contentWidth: 'boxed', maxWidth: 960, minHeight: 0, gap: 28, verticalAlign: 'start' },
          background: { kind: 'color', color: '#FAF9F5' },
          advanced: { htmlId: 'about', paddingY: { desktop: 44, mobile: 32 }, paddingX: { desktop: 28, mobile: 16 } },
          columns: [
            {
              id: `col_${nanoid(7)}`,
              name: 'About',
              widthPct: 35,
              gap: 12,
              widgets: [
                mkWidget(
                  'heading',
                  { text: 'About', tag: 'h3', highlightWord: '' },
                  {
                    fontFamily: "'Inter', system-ui, sans-serif",
                    fontSize: { desktop: 18, mobile: 16 },
                    fontWeight: '700',
                    textColor: '#18181B',
                  },
                ),
                mkWidget(
                  'text',
                  {
                    text: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Full-stack developer focused on backend, clean interfaces, and scalable applications. Enam ipsum aor systems, clean interfaces, and scalable applications.',
                    floatAvatarUrl: '/images/pages/dev-portrait.jpg',
                    floatAvatarAlt: 'Jordan Lee',
                  },
                  {
                    fontFamily: "'Inter', system-ui, sans-serif",
                    fontSize: { desktop: 13, mobile: 13 },
                    textColor: '#4A4945',
                  },
                ),
              ],
            },
            {
              id: `col_${nanoid(7)}`,
              name: 'Experience',
              widthPct: 33,
              gap: 14,
              widgets: [
                mkWidget(
                  'heading',
                  { text: 'Experience', tag: 'h3', highlightWord: '' },
                  {
                    fontFamily: "'Inter', system-ui, sans-serif",
                    fontSize: { desktop: 18, mobile: 16 },
                    fontWeight: '700',
                    textColor: '#18181B',
                  },
                ),
                mkWidget('timeline', {}, { fontFamily: "'Inter', system-ui, sans-serif" }),
              ],
            },
            {
              id: `col_${nanoid(7)}`,
              name: 'Contact',
              widthPct: 32,
              gap: 14,
              widgets: [
                mkWidget(
                  'heading',
                  { text: 'Contact', tag: 'h3', highlightWord: '' },
                  {
                    fontFamily: "'Inter', system-ui, sans-serif",
                    fontSize: { desktop: 18, mobile: 16 },
                    fontWeight: '700',
                    textColor: '#18181B',
                  },
                  { htmlId: 'contact' },
                ),
                mkWidget(
                  'heading',
                  { text: "Let's build\nsomething useful.", tag: 'h4', highlightWord: '' },
                  {
                    fontFamily: "'Inter', system-ui, sans-serif",
                    fontSize: { desktop: 22, mobile: 19 },
                    fontWeight: '800',
                    textColor: '#18181B',
                  },
                ),
                mkWidget(
                  'button',
                  {
                    label: 'Contact',
                    href: 'mailto:jordan@jordan.dev',
                    variant: 'dev-dark',
                    fullWidth: true,
                    icon: 'mail',
                    hideArrow: true,
                  },
                  { borderRadius: '8px', fontFamily: "'Inter', system-ui, sans-serif" },
                ),
                mkWidget(
                  'social-links',
                  { variant: 'github-minimal', githubLabel: 'GitHub', githubHref: 'https://github.com' },
                  { fontFamily: "'Inter', system-ui, sans-serif" },
                ),
              ],
            },
          ],
        },
      ],
    } satisfies PageDocument,
  },
  {
    id: 'tpl-page-creatix-agency',
    name: 'Creatix — Creative Design Agency',
    description:
      'Landing page agensi kreatif dark-mode & neon-lime: hero putih melengkung, bar 4 statistik, kolase karya, bento layanan, tim 6 anggota, testimoni, marquee, & footer lime.',
    kind: 'page',
    category: 'Agensi & Studio',
    tags: ['creatix', 'agensi', 'dark', 'studio', 'kreatif', 'uiux'],
    thumbnail_url: '/images/pages/creatix-hero.jpg',
    is_shared: true,
    builtin: true,
    defaultSettings: { showHeader: false, showFooter: false },
    content: {
      sections: [
        {
          id: `sec_${nanoid(7)}`,
          name: 'Hero Agensi (Creatix)',
          layout: { contentWidth: 'boxed', maxWidth: 1040, minHeight: 0, gap: 16, verticalAlign: 'center' },
          background: { kind: 'color', color: '#0B0D0C' },
          advanced: { htmlId: 'about', paddingY: { desktop: 0, mobile: 0 }, paddingX: { desktop: 16, mobile: 8 } },
          columns: [
            {
              id: `col_${nanoid(7)}`,
              name: 'Hero Putih Melengkung',
              widthPct: 100,
              widgets: [mkWidget('creatix-hero', {}, { fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" })],
            },
          ],
        },
        {
          id: `sec_${nanoid(7)}`,
          name: 'Statistik Agensi',
          layout: { contentWidth: 'boxed', maxWidth: 1000, minHeight: 0, gap: 16, verticalAlign: 'center' },
          background: { kind: 'color', color: '#0B0D0C' },
          advanced: { paddingY: { desktop: 28, mobile: 20 }, paddingX: { desktop: 24, mobile: 16 } },
          columns: [
            {
              id: `col_${nanoid(7)}`,
              name: '4 Metrik Utama',
              widthPct: 100,
              widgets: [mkWidget('creatix-stats', {}, { fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" })],
            },
          ],
        },
        {
          id: `sec_${nanoid(7)}`,
          name: 'Turning Ideas Into Masterpieces',
          layout: { contentWidth: 'boxed', maxWidth: 1000, minHeight: 0, gap: 20, verticalAlign: 'start' },
          background: { kind: 'color', color: '#0B0D0C' },
          advanced: { htmlId: 'showcase', paddingY: { desktop: 32, mobile: 24 }, paddingX: { desktop: 24, mobile: 16 } },
          columns: [
            {
              id: `col_${nanoid(7)}`,
              name: 'Kolase Karya',
              widthPct: 100,
              widgets: [mkWidget('creatix-showcase', {}, { fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" })],
            },
          ],
        },
        {
          id: `sec_${nanoid(7)}`,
          name: 'Bento Layanan (Our Services)',
          layout: { contentWidth: 'boxed', maxWidth: 1000, minHeight: 0, gap: 20, verticalAlign: 'start' },
          background: { kind: 'color', color: '#0B0D0C' },
          advanced: { htmlId: 'services', paddingY: { desktop: 28, mobile: 20 }, paddingX: { desktop: 24, mobile: 16 } },
          columns: [
            {
              id: `col_${nanoid(7)}`,
              name: 'Daftar Layanan',
              widthPct: 100,
              widgets: [mkWidget('creatix-services', {}, { fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" })],
            },
          ],
        },
        {
          id: `sec_${nanoid(7)}`,
          name: 'Slogan Innovate + Inspire + Create',
          layout: { contentWidth: 'boxed', maxWidth: 1000, minHeight: 0, gap: 16, verticalAlign: 'center' },
          background: { kind: 'color', color: '#0B0D0C' },
          advanced: { paddingY: { desktop: 28, mobile: 20 }, paddingX: { desktop: 24, mobile: 16 } },
          columns: [
            {
              id: `col_${nanoid(7)}`,
              name: 'Slogan',
              widthPct: 100,
              widgets: [mkWidget('creatix-motto', {}, { fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" })],
            },
          ],
        },
        {
          id: `sec_${nanoid(7)}`,
          name: 'Meet the Team',
          layout: { contentWidth: 'boxed', maxWidth: 1000, minHeight: 0, gap: 20, verticalAlign: 'start' },
          background: { kind: 'color', color: '#0B0D0C' },
          advanced: { htmlId: 'team', paddingY: { desktop: 28, mobile: 20 }, paddingX: { desktop: 24, mobile: 16 } },
          columns: [
            {
              id: `col_${nanoid(7)}`,
              name: 'Grid 6 Anggota Tim',
              widthPct: 100,
              widgets: [mkWidget('creatix-team', {}, { fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" })],
            },
          ],
        },
        {
          id: `sec_${nanoid(7)}`,
          name: 'Testimoni Klien Agensi',
          layout: { contentWidth: 'boxed', maxWidth: 1000, minHeight: 0, gap: 20, verticalAlign: 'start' },
          background: { kind: 'color', color: '#0B0D0C' },
          advanced: { htmlId: 'reviews', paddingY: { desktop: 28, mobile: 20 }, paddingX: { desktop: 24, mobile: 16 } },
          columns: [
            {
              id: `col_${nanoid(7)}`,
              name: 'Ulasan Klien',
              widthPct: 100,
              widgets: [mkWidget('creatix-reviews', {}, { fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" })],
            },
          ],
        },
        {
          id: `sec_${nanoid(7)}`,
          name: 'Pita Marquee Layanan',
          layout: { contentWidth: 'full', maxWidth: 1440, minHeight: 0, gap: 0, verticalAlign: 'center' },
          background: { kind: 'color', color: '#0B0D0C' },
          advanced: { paddingY: { desktop: 18, mobile: 12 }, paddingX: { desktop: 0, mobile: 0 } },
          columns: [
            {
              id: `col_${nanoid(7)}`,
              name: 'Marquee',
              widthPct: 100,
              widgets: [mkWidget('marquee-strip', {}, { fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" })],
            },
          ],
        },
        {
          id: `sec_${nanoid(7)}`,
          name: 'CTA Kontak & Footer Lime',
          layout: { contentWidth: 'boxed', maxWidth: 1000, minHeight: 0, gap: 20, verticalAlign: 'start' },
          background: { kind: 'color', color: '#0B0D0C' },
          advanced: { htmlId: 'contact', paddingY: { desktop: 36, mobile: 24 }, paddingX: { desktop: 24, mobile: 16 } },
          columns: [
            {
              id: `col_${nanoid(7)}`,
              name: 'CTA & Footer',
              widthPct: 100,
              widgets: [mkWidget('creatix-footer', {}, { fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" })],
            },
          ],
        },
      ],
    } satisfies PageDocument,
  },
  {
    id: 'tpl-page-ugc-creator',
    name: 'Pastel Pink UGC Creator Portfolio',
    description:
      'Portofolio kreator konten UGC bernuansa pastel pink & awan: tipografi groovy, perkenalan kreator, metrik sosmed & brand kolaborasi, testimoni klien, dan kontak.',
    kind: 'page',
    category: 'Kreator & Personal',
    tags: ['ugc', 'creator', 'pink', 'tiktok', 'reels', 'influencer'],
    thumbnail_url: '/images/pages/ugc-portrait.jpg',
    is_shared: true,
    builtin: true,
    defaultSettings: { showHeader: false, showFooter: false },
    content: {
      sections: [
        {
          id: `sec_${nanoid(7)}`,
          name: 'Hero Awan UGC (your name)',
          layout: { contentWidth: 'boxed', maxWidth: 920, minHeight: 0, gap: 16, verticalAlign: 'center' },
          background: { kind: 'color', color: '#FCE1E8' },
          advanced: { htmlId: 'top', paddingY: { desktop: 28, mobile: 20 }, paddingX: { desktop: 28, mobile: 16 } },
          columns: [
            {
              id: `col_${nanoid(7)}`,
              name: 'Hero UGC',
              widthPct: 100,
              widgets: [mkWidget('ugc-hero', {}, { fontFamily: "'Poppins', system-ui, sans-serif" })],
            },
          ],
        },
        {
          id: `sec_${nanoid(7)}`,
          name: 'Perkenalan Kreator (hello! / im name.)',
          layout: { contentWidth: 'boxed', maxWidth: 900, minHeight: 0, gap: 36, verticalAlign: 'center' },
          background: { kind: 'color', color: '#FFFFFF' },
          advanced: { htmlId: 'about', paddingY: { desktop: 56, mobile: 36 }, paddingX: { desktop: 28, mobile: 16 } },
          columns: [
            {
              id: `col_${nanoid(7)}`,
              name: 'Foto Hello!',
              widthPct: 44,
              widgets: [mkWidget('ugc-hello-avatar')],
            },
            {
              id: `col_${nanoid(7)}`,
              name: 'Bio Kreator',
              widthPct: 56,
              gap: 16,
              widgets: [
                mkWidget(
                  'heading',
                  { text: 'im name.', tag: 'h2', highlightWord: '' },
                  {
                    fontFamily: "'Poppins', system-ui, sans-serif",
                    fontSize: { desktop: 34, mobile: 26 },
                    fontWeight: '700',
                    textColor: '#F56A9A',
                  },
                ),
                mkWidget(
                  'text',
                  {
                    text: "i specialize in creating platform-native ugc for tiktok, instagram reels, and paid social. my content style is natural, relatable, and story-driven — focused on capturing attention in the first few seconds while showcasing products in a way that feels genuine and trustworthy.\n\ni work with brands in the beauty, lifestyle, and food spaces to produce high-quality videos and visuals that feel organic to each platform. from concept development to final delivery, every piece of content is tailored to align with your brand's voice, goals, and target audience.\n\nwith a strong understanding of social trends and consumer behavior, i create content that not only looks good, but performs. whether you're looking to build trust, boost engagement, or support paid ad campaigns, i'm here to help bring your brand to life through content that converts.",
                  },
                  {
                    fontFamily: "'Poppins', system-ui, sans-serif",
                    fontSize: { desktop: 12, mobile: 12 },
                    textColor: '#7F636C',
                  },
                ),
              ],
            },
          ],
        },
        {
          id: `sec_${nanoid(7)}`,
          name: 'Statistik Sosmed & Brand Kolaborasi',
          layout: { contentWidth: 'boxed', maxWidth: 900, minHeight: 0, gap: 20, verticalAlign: 'center' },
          background: { kind: 'color', color: '#FC6E9E' },
          advanced: { paddingY: { desktop: 48, mobile: 36 }, paddingX: { desktop: 28, mobile: 16 } },
          columns: [
            {
              id: `col_${nanoid(7)}`,
              name: 'Metrik & Brand',
              widthPct: 100,
              widgets: [mkWidget('ugc-stats-brands', {}, { fontFamily: "'Poppins', system-ui, sans-serif" })],
            },
          ],
        },
        {
          id: `sec_${nanoid(7)}`,
          name: 'Testimoni Klien (hear from my clients)',
          layout: { contentWidth: 'boxed', maxWidth: 900, minHeight: 0, gap: 24, verticalAlign: 'center' },
          background: { kind: 'color', color: '#FFFFFF' },
          advanced: { htmlId: 'clients', paddingY: { desktop: 56, mobile: 36 }, paddingX: { desktop: 28, mobile: 16 } },
          columns: [
            {
              id: `col_${nanoid(7)}`,
              name: 'Ulasan & Kolase Klien',
              widthPct: 100,
              widgets: [mkWidget('ugc-testimonials', {}, { fontFamily: "'Poppins', system-ui, sans-serif" })],
            },
          ],
        },
        {
          id: `sec_${nanoid(7)}`,
          name: 'Banner Learn More & Awan',
          layout: { contentWidth: 'boxed', maxWidth: 920, minHeight: 0, gap: 16, verticalAlign: 'center' },
          background: { kind: 'color', color: '#FCE1E8' },
          advanced: { htmlId: 'learn-more', paddingY: { desktop: 36, mobile: 24 }, paddingX: { desktop: 28, mobile: 16 } },
          columns: [
            {
              id: `col_${nanoid(7)}`,
              name: 'Learn More CTA',
              widthPct: 100,
              widgets: [mkWidget('ugc-learn-more', {}, { fontFamily: "'Poppins', system-ui, sans-serif" })],
            },
          ],
        },
        {
          id: `sec_${nanoid(7)}`,
          name: 'Kontak Akhir (get in touch!)',
          layout: { contentWidth: 'boxed', maxWidth: 900, minHeight: 0, gap: 36, verticalAlign: 'center' },
          background: { kind: 'color', color: '#FFFFFF' },
          advanced: { htmlId: 'contact', paddingY: { desktop: 56, mobile: 36 }, paddingX: { desktop: 28, mobile: 16 } },
          columns: [
            {
              id: `col_${nanoid(7)}`,
              name: 'Foto Kontak Bundar',
              widthPct: 44,
              widgets: [
                mkWidget(
                  'image',
                  {
                    src: '/images/pages/ugc-portrait.jpg',
                    alt: 'Creator Contact Portrait',
                    aspect: '1:1',
                  },
                  { borderRadius: '9999px' },
                ),
              ],
            },
            {
              id: `col_${nanoid(7)}`,
              name: 'Info Kontak & Sosmed',
              widthPct: 56,
              widgets: [mkWidget('ugc-contact', {}, { fontFamily: "'Poppins', system-ui, sans-serif" })],
            },
          ],
        },
      ],
    } satisfies PageDocument,
  },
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
