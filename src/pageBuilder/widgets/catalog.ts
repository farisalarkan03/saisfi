import { nanoid } from 'nanoid'
import {
  AlignLeft,
  ArrowDownUp,
  Award,
  BarChart2,
  CheckSquare,
  Clock,
  CreditCard,
  FileSpreadsheet,
  FolderKanban,
  Gauge,
  Grid,
  Heading,
  Heart,
  HelpCircle,
  Image as ImageIcon,
  LayoutTemplate,
  Link2,
  ListChecks,
  MapPin,
  MessageCircle,
  MessageSquareQuote,
  Minus,
  MousePointerClick,
  Navigation,
  PlaySquare,
  Sparkles,
  Star,
} from 'lucide-react'
import type { BuilderWidget, ElementAdvanced, ElementStyle, WidgetCategory, WidgetType } from '../types'

export interface WidgetMeta {
  type: WidgetType
  name: string
  category: WidgetCategory
  icon: typeof Heading
  defaultProps: Record<string, unknown>
  defaultStyle?: ElementStyle
  defaultAdvanced?: ElementAdvanced
}

export const WIDGET_CATEGORY_LABELS: Record<WidgetCategory, string> = {
  basic: 'Dasar',
  content: 'Konten',
  interactive: 'Interaktif',
  saisfi: 'Komponen SAISFI',
}

/**
 * Arsitektur Registrasi Widget Terbuka:
 * Menambah widget baru cukup mendaftarkan 1 objek di WIDGET_CATALOG tanpa mengubah inti builder.
 */
export const WIDGET_CATALOG: WidgetMeta[] = [
  // ─── DASAR ───
  {
    type: 'heading',
    name: 'Judul (H1–H6)',
    category: 'basic',
    icon: Heading,
    defaultProps: { text: 'Bangun Halaman Profesional Tanpa Kode', tag: 'h2', highlightWord: 'Profesional' },
    defaultStyle: {
      textColor: 'var(--pb-ink)',
      fontSize: { desktop: 36, tablet: 30, mobile: 24 },
      fontWeight: '700',
      textAlign: { desktop: 'left' },
    },
  },
  {
    type: 'text',
    name: 'Teks / Paragraf',
    category: 'basic',
    icon: AlignLeft,
    defaultProps: {
      text: 'Susun landing page produk, jasa, kelas, atau acara dengan cepat menggunakan komponen visual yang langsung mewarisi tema SAISFI.',
    },
    defaultStyle: {
      textColor: 'var(--pb-muted)',
      fontSize: { desktop: 15, tablet: 14, mobile: 14 },
      fontWeight: '400',
      textAlign: { desktop: 'left' },
    },
  },
  {
    type: 'image',
    name: 'Gambar',
    category: 'basic',
    icon: ImageIcon,
    defaultProps: {
      src: '/images/couple-phone.jpg',
      alt: 'Ilustrasi SAISFI',
      caption: '',
      linkUrl: '',
      aspect: 'auto',
    },
    defaultStyle: { borderRadius: '24px' },
  },
  {
    type: 'button',
    name: 'Tombol Aksi',
    category: 'basic',
    icon: MousePointerClick,
    defaultProps: {
      label: 'Mulai Sekarang',
      href: '#form',
      variant: 'lime', // 'lime' | 'dark' | 'blue' | 'outline'
      newTab: false,
      fullWidth: false,
    },
    defaultStyle: {
      borderRadius: '9999px',
      textAlign: { desktop: 'left' },
    },
  },
  {
    type: 'icon',
    name: 'Ikon Aksen',
    category: 'basic',
    icon: Sparkles,
    defaultProps: { iconName: 'sparkles', size: 28, badgeBg: 'var(--pb-accent)' },
  },
  {
    type: 'divider',
    name: 'Pemisah Garis',
    category: 'basic',
    icon: Minus,
    defaultProps: { lineStyle: 'solid', thickness: 1, color: '#E5E7EB' },
  },
  {
    type: 'spacer',
    name: 'Spasi Kosong',
    category: 'basic',
    icon: ArrowDownUp,
    defaultProps: { height: 32 },
  },
  {
    type: 'video',
    name: 'Video (YouTube / MP4)',
    category: 'basic',
    icon: PlaySquare,
    defaultProps: {
      url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      caption: '',
    },
    defaultStyle: { borderRadius: '24px' },
  },

  // ─── KONTEN ───
  {
    type: 'icon-list',
    name: 'Daftar Ceklis / Ikon',
    category: 'content',
    icon: ListChecks,
    defaultProps: {
      items: [
        'Tarik & jatuhkan elemen secara visual (WYSIWYG)',
        'Otomatis responsif di Desktop, Tablet, dan HP',
        'Simpan sebagai template & bagikan kapan saja',
      ],
    },
  },
  {
    type: 'icon-box',
    name: 'Kotak Ikon Fitur',
    category: 'content',
    icon: Award,
    defaultProps: {
      badge: 'Fitur Unggulan',
      title: 'Desain Cepat & Rapi',
      description: 'Seluruh blok mengikuti palet warna hijau stabilo & aksen biru khas SAISFI.',
    },
    defaultStyle: {
      bgColor: 'var(--pb-surface)',
      borderRadius: '24px',
      shadow: '0 2px 14px rgba(17,19,21,0.04)',
    },
  },
  {
    type: 'card',
    name: 'Kartu Konten',
    category: 'content',
    icon: LayoutTemplate,
    defaultProps: {
      imageUrl: '/images/couple-ivory.jpg',
      tag: 'Populer',
      title: 'Paket Layanan Eksklusif',
      description: 'Solusi praktis siap tayang dalam hitungan menit dengan dukungan penuh tim kami.',
      buttonLabel: 'Pelajari Selengkapnya',
      buttonHref: '#',
    },
    defaultStyle: {
      bgColor: 'var(--pb-surface)',
      borderRadius: '24px',
      shadow: '0 2px 14px rgba(17,19,21,0.04)',
    },
  },
  {
    type: 'testimonial',
    name: 'Testimoni Klien',
    category: 'content',
    icon: MessageSquareQuote,
    defaultProps: {
      quote: 'Page Builder-nya super mudah! Dalam 15 menit landing page promo kami langsung tayang dan rapi di HP.',
      author: 'Angel & Anton',
      role: 'Pengguna Platinum · Jakarta',
      avatarUrl: '/images/guests/siti.jpg',
      stars: 5,
    },
    defaultStyle: {
      bgColor: 'var(--pb-surface)',
      borderRadius: '24px',
      shadow: '0 2px 14px rgba(17,19,21,0.04)',
    },
  },
  {
    type: 'countdown',
    name: 'Hitung Mundur',
    category: 'content',
    icon: Clock,
    defaultProps: {
      label: 'Penawaran Berakhir Dalam',
      targetDate: '2027-01-01T09:00',
    },
  },
  {
    type: 'counter',
    name: 'Penghitung Angka',
    category: 'content',
    icon: BarChart2,
    defaultProps: {
      value: '2.500+',
      label: 'Halaman Dipublikasikan',
      subtext: 'Dipercaya ribuan kreator & pasangan Indonesia',
    },
  },
  {
    type: 'progress',
    name: 'Bar Progres',
    category: 'content',
    icon: Gauge,
    defaultProps: {
      label: 'Kuota Pendaftar Terisi',
      percentage: 82,
    },
  },
  {
    type: 'rating',
    name: 'Rating Bintang',
    category: 'content',
    icon: Star,
    defaultProps: {
      score: 4.9,
      reviewText: '4.9/5 dari 320+ ulasan terverifikasi',
    },
  },
  {
    type: 'accordion',
    name: 'Accordion / FAQ',
    category: 'content',
    icon: HelpCircle,
    defaultProps: {
      items: [
        {
          q: 'Apakah perlu keahlian coding untuk memakai Page Builder?',
          a: 'Sama sekali tidak. Cukup tarik elemen ke kanvas, ubah teks/gambar di panel kanan, lalu klik Publish.',
        },
        {
          q: 'Bisakah halaman disimpan sebagai template sendiri?',
          a: 'Bisa! Anda dapat menyimpan halaman penuh maupun satu section sebagai template, termasuk ekspor/impor file JSON.',
        },
      ],
    },
  },
  {
    type: 'tabs',
    name: 'Tab Konten',
    category: 'content',
    icon: FolderKanban,
    defaultProps: {
      tabs: [
        { title: '1. Susun', content: 'Pilih template siap pakai atau tarik widget ke kolom yang diinginkan.' },
        { title: '2. Sesuaikan', content: 'Atur tampilan Desktop, Tablet, dan HP dengan pratinjau langsung.' },
        { title: '3. Tayangkan', content: 'Klik Publish dan halaman langsung aktif di URL pilihan Anda.' },
      ],
    },
  },
  {
    type: 'gallery',
    name: 'Galeri Gambar',
    category: 'content',
    icon: Grid,
    defaultProps: {
      columns: 3,
      images: [
        { url: '/images/couple-formal.jpg', alt: 'Galeri 1' },
        { url: '/images/couple-ivory.jpg', alt: 'Galeri 2' },
        { url: '/images/couple-phone.jpg', alt: 'Galeri 3' },
      ],
    },
  },
  {
    type: 'pricing',
    name: 'Tabel Harga',
    category: 'content',
    icon: CreditCard,
    defaultProps: {
      badge: 'Paling Laris',
      planName: 'Paket Pro Kreatif',
      price: 'Rp 149.000',
      period: 'sekali bayar · aktif selamanya',
      highlighted: true,
      features: [
        'Akses penuh seluruh blok & template',
        'Form pendaftaran tersimpan otomatis',
        'Optimasi SEO & Open Graph WhatsApp',
        'Dukungan prioritas via WhatsApp',
      ],
      buttonLabel: 'Pilih Paket Ini',
      buttonHref: '#form',
    },
  },
  {
    type: 'logos',
    name: 'Baris Logo Partner/Klien',
    category: 'content',
    icon: CheckSquare,
    defaultProps: {
      heading: 'Metode Pembayaran & Partner Terintegrasi',
      grayscale: true,
      logos: [
        { name: 'QRIS', url: '/assets/payments/qris.svg' },
        { name: 'BCA', url: '/assets/payments/bca.svg' },
        { name: 'BRI', url: '/assets/payments/bri.svg' },
        { name: 'BNI', url: '/assets/payments/bni.svg' },
        { name: 'Mandiri', url: '/assets/payments/mandiri.svg' },
        { name: 'GoPay', url: '/assets/payments/gopay.svg' },
      ],
    },
  },

  // ─── INTERAKTIF ───
  {
    type: 'form',
    name: 'Form Pendaftaran / Kontak',
    category: 'interactive',
    icon: FileSpreadsheet,
    defaultProps: {
      formName: 'Form Pendaftaran',
      submitLabel: 'Kirim Pendaftaran',
      successMessage: 'Terima kasih! Data Anda telah berhasil kami terima.',
      saveToDatabase: true,
      whatsappNumber: '',
      emailTo: '',
      fields: [
        { id: 'f_nama', type: 'text', label: 'Nama Lengkap', placeholder: 'Masukkan nama Anda', required: true },
        { id: 'f_wa', type: 'tel', label: 'Nomor WhatsApp', placeholder: '0812xxxx', required: true },
        { id: 'f_email', type: 'email', label: 'Alamat Email', placeholder: 'nama@email.com', required: false },
        {
          id: 'f_pilihan',
          type: 'select',
          label: 'Pilihan Paket / Sesi',
          placeholder: 'Pilih salah satu',
          options: 'Sesi Pagi, Sesi Siang, VIP Eksklusif',
          required: true,
        },
        { id: 'f_pesan', type: 'textarea', label: 'Catatan Tambahan', placeholder: 'Tulis pertanyaan…', required: false },
      ],
    },
    defaultStyle: {
      bgColor: 'var(--pb-surface)',
      borderRadius: '24px',
      shadow: '0 2px 14px rgba(17,19,21,0.04)',
    },
  },
  {
    type: 'wa-float',
    name: 'Tombol WhatsApp Cepat',
    category: 'interactive',
    icon: MessageCircle,
    defaultProps: {
      phone: '6281234567890',
      label: 'Chat Admin via WhatsApp',
      prefillText: 'Halo Admin, saya ingin bertanya mengenai info di halaman ini.',
      floating: false,
    },
  },
  {
    type: 'map',
    name: 'Embed Peta Lokasi',
    category: 'interactive',
    icon: MapPin,
    defaultProps: {
      title: 'Lokasi Acara / Studio',
      address: 'Jakarta Selatan, DKI Jakarta',
      embedUrl: 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d126920.2409783446!2d106.759478!3d-6.2297465!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x2e69f3e945e34b9d%3A0x5371bf0fdad786a2!2sJakarta!5e0!3m2!1sid!2sid!4v1700000000000',
    },
  },
  {
    type: 'anchor-nav',
    name: 'Menu Navigasi Anchor',
    category: 'interactive',
    icon: Navigation,
    defaultProps: {
      links: [
        { label: 'Keunggulan', href: '#fitur' },
        { label: 'Harga', href: '#harga' },
        { label: 'FAQ', href: '#faq' },
        { label: 'Daftar', href: '#form' },
      ],
    },
  },

  // ─── KOMPONEN WEB SAISFI ───
  {
    type: 'saisfi-navbar',
    name: 'Navbar Kapsul SAISFI',
    category: 'saisfi',
    icon: Heart,
    defaultProps: {
      brandText: 'SAISFI',
      ctaLabel: 'Mulai Gratis',
      ctaHref: '/admin/login',
    },
  },
  {
    type: 'saisfi-cta',
    name: 'Banner CTA Biru & Stabilo',
    category: 'saisfi',
    icon: Link2,
    defaultProps: {
      badge: 'Siap Mulai Hari Ini?',
      heading: 'Wujudkan Halaman Impian Anda dalam Hitungan Menit',
      subheading: 'Gratis dicoba, responsif di semua layar, dan terintegrasi penuh dengan ekosistem SAISFI.',
      primaryLabel: 'Daftar Sekarang',
      primaryHref: '#form',
    },
  },
  {
    type: 'saisfi-footer',
    name: 'Footer Resmi SAISFI',
    category: 'saisfi',
    icon: LayoutTemplate,
    defaultProps: {
      copyrightText: 'SAISFI · Platform Digital Modern Indonesia',
    },
  },
]

export const WIDGET_META_MAP: Record<WidgetType, WidgetMeta> = Object.fromEntries(
  WIDGET_CATALOG.map((m) => [m.type, m]),
) as Record<WidgetType, WidgetMeta>

export function createDefaultWidget(type: WidgetType): BuilderWidget {
  const meta = WIDGET_META_MAP[type] ?? WIDGET_CATALOG[0]
  return {
    id: `wid_${nanoid(7)}`,
    type: meta.type,
    name: meta.name,
    props: JSON.parse(JSON.stringify(meta.defaultProps)) as Record<string, unknown>,
    style: JSON.parse(JSON.stringify(meta.defaultStyle ?? {})) as ElementStyle,
    advanced: JSON.parse(
      JSON.stringify(
        meta.defaultAdvanced ?? {
          paddingY: { desktop: 0 },
          paddingX: { desktop: 0 },
          marginTop: { desktop: 0 },
          marginBottom: { desktop: 0 },
          animation: 'none',
        },
      ),
    ) as ElementAdvanced,
  }
}
