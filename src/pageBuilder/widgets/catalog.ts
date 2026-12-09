import { nanoid } from 'nanoid'
import {
  AlignLeft,
  Aperture,
  ArrowDownUp,
  Award,
  BarChart2,
  Briefcase,
  Camera,
  CheckSquare,
  Clock,
  Code2,
  CreditCard,
  FileSpreadsheet,
  FolderKanban,
  Gauge,
  Grid,
  Heading,
  Heart,
  HelpCircle,
  Image as ImageIcon,
  Layers,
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
  Share2,
  Sparkles,
  Star,
  UserCheck,
  Users,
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

  // ─── KOMPONEN PORTOFOLIO, AGENSI & KREATOR ───
  {
    type: 'page-navbar',
    name: 'Navbar Kustom Halaman',
    category: 'interactive',
    icon: Navigation,
    defaultProps: {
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
  },
  {
    type: 'button-row',
    name: 'Grup 2 Tombol Aksi',
    category: 'basic',
    icon: MousePointerClick,
    defaultProps: {
      primaryLabel: 'View Projects',
      primaryHref: '#projects',
      secondaryLabel: 'Get in Touch',
      secondaryHref: '#contact',
      theme: 'minimal-dev',
    },
  },
  {
    type: 'avatar-status',
    name: 'Foto Profil & Status',
    category: 'content',
    icon: UserCheck,
    defaultProps: {
      avatarUrl: '/images/pages/dev-portrait.jpg',
      alt: 'Jordan Lee',
      statusText: 'Open to opportunities',
      statusColor: '#22C55E',
      ringColor: '#EAE7DF',
    },
  },
  {
    type: 'tech-stack',
    name: 'Baris Badge Tech Stack',
    category: 'content',
    icon: Code2,
    defaultProps: {
      items: [
        { icon: 'js', label: 'JavaScript' },
        { icon: 'ts', label: 'TypeScript' },
        { icon: 'node', label: 'Node.js' },
        { icon: 'react', label: 'React' },
        { icon: 'postgres', label: 'PostgreSQL' },
        { icon: 'docker', label: 'Docker' },
        { icon: 'git', label: 'Git' },
      ],
    },
  },
  {
    type: 'timeline',
    name: 'Timeline Pengalaman',
    category: 'content',
    icon: Briefcase,
    defaultProps: {
      items: [
        { title: 'Software Development', subtitle: 'Software 1th, 2022' },
        { title: 'Backend Engineering', subtitle: 'Backend - 11, 2022' },
        { title: 'Open Source Projects', subtitle: 'Developed - 28, 2021' },
      ],
    },
  },
  {
    type: 'social-links',
    name: 'Tautan Sosial Media',
    category: 'interactive',
    icon: Share2,
    defaultProps: {
      variant: 'github-minimal',
      githubLabel: 'GitHub',
      githubHref: 'https://github.com',
      facebookHref: 'https://facebook.com',
      instagramHref: 'https://instagram.com',
      tiktokHref: 'https://tiktok.com',
      youtubeHref: 'https://youtube.com',
    },
  },
  {
    type: 'creatix-hero',
    name: 'Hero Agensi Kreatif (Creatix)',
    category: 'content',
    icon: Sparkles,
    defaultProps: {
      brandText: 'Creatix',
      navLinks: [
        { label: 'About Us', href: '#about' },
        { label: 'Services', href: '#services' },
        { label: 'Projects', href: '#showcase' },
        { label: 'Reviews', href: '#reviews' },
      ],
      heading: 'Empowering Brands\nThrough Creative Solutions',
      description:
        "From web development to branding, we deliver innovative strategies that elevate your brand and drive growth. Let's create something exceptional together.",
      outlineLabel: 'Innovate Your Brand',
      outlineHref: '#services',
      heroImageUrl: '/images/pages/creatix-hero.jpg',
      primaryLabel: 'Start Your Project',
      primaryHref: '#contact',
      secondaryLabel: "Let's Collaborate",
      secondaryHref: '#contact',
      yearsTitle: '10 Years',
      yearsSubtitle: 'Experience',
    },
  },
  {
    type: 'creatix-stats',
    name: 'Bar Statistik Gelap (4 Angka)',
    category: 'content',
    icon: BarChart2,
    defaultProps: {
      stats: [
        { value: '2000+', label: 'Company' },
        { value: '10+', label: 'Years Exp.' },
        { value: '800+', label: 'Hours of Digital' },
        { value: '150M+', label: 'In Tracked Revenue' },
      ],
    },
  },
  {
    type: 'creatix-showcase',
    name: 'Kolase Karya Agensi',
    category: 'content',
    icon: Layers,
    defaultProps: {
      heading: 'Turning Ideas Into\nMasterpieces',
      description:
        'We may be a compact team, but our creativity knows no bounds. By staying agile and working hand-in-hand with our clients, we transform ideas into cutting-edge designs that make a lasting impression.',
      leftImageUrl: '/images/pages/creatix-teamwork.jpg',
      badgeText: 'A CREATIVE DESIGN\nAGENCY',
      rightImageUrl: '/images/pages/creatix-thinker.jpg',
    },
  },
  {
    type: 'creatix-services',
    name: 'Bento Layanan Interaktif',
    category: 'content',
    icon: FolderKanban,
    defaultProps: {
      sideTag: 'WHAT WE DO',
      titlePrefix: 'Our',
      titleHighlight: 'Services',
      subtitle: 'We offer a range of creative and digital services designed to help your brand stand out.',
      services: [
        { num: '01', name: 'UI/UX Design', href: '#contact' },
        { num: '02', name: 'Web Development', href: '#contact' },
        { num: '03', name: '3D Designs', href: '#contact' },
        { num: '04', name: 'Motion Graphics', href: '#contact' },
      ],
      centerImageUrl: '/images/pages/creatix-thinker.jpg',
      topCardTitle: 'Ever wondered how design magic happens?',
      topCardCta: 'See how\nwe work',
      topCardHref: '#showcase',
      bottomCardTitle: 'Looking for design experts who can bring your vision to life?',
      bottomCardCta: 'Meet our\nexpert',
      bottomCardHref: '#team',
    },
  },
  {
    type: 'creatix-motto',
    name: 'Banner Slogan Agensi',
    category: 'content',
    icon: Sparkles,
    defaultProps: {
      word1: 'Innovate',
      word2: 'Inspire',
      word3: 'Create',
    },
  },
  {
    type: 'creatix-team',
    name: 'Grid Tim Agensi (6 Kartu)',
    category: 'content',
    icon: Users,
    defaultProps: {
      titlePrefix: 'Meet',
      titleHighlight: 'the Team',
      ctaLabel: 'View All Team',
      ctaHref: '#contact',
      members: [
        {
          name: 'Alex Carter',
          role: 'CEO & Co-Founder',
          bio: '10+ years of experience in digital strategy, leading cross-functional creative teams.',
          avatarUrl: '/images/pages/dev-portrait.jpg',
        },
        {
          name: 'Sophia Lee',
          role: 'Creative Director',
          bio: '8+ years crafting visual identities and high-converting digital brand systems.',
          avatarUrl: '/images/pages/creatix-hero.jpg',
        },
        {
          name: 'Marcus Chen',
          role: 'Senior UX Designer',
          bio: 'Specializes in intuitive product interfaces, design systems, and user research.',
          avatarUrl: '/images/pages/dev-portrait.jpg',
        },
        {
          name: 'Emily Davis',
          role: 'Web Developer',
          bio: '7+ years building fast, interactive web experiences and scalable frontend architectures.',
          avatarUrl: '/images/pages/creatix-cta.jpg',
        },
        {
          name: 'Liam Wilson',
          role: 'Brand Strategist',
          bio: 'Helps ambitious startups position their story and stand out in crowded markets.',
          avatarUrl: '/images/pages/dev-portrait.jpg',
        },
        {
          name: 'Olivia Martin',
          role: 'Motion Designer',
          bio: 'Brings brands to life through 3D visuals, micro-interactions, and dynamic storytelling.',
          avatarUrl: '/images/pages/creatix-thinker.jpg',
        },
      ],
    },
  },
  {
    type: 'creatix-reviews',
    name: 'Slider Testimoni Gelap',
    category: 'content',
    icon: MessageSquareQuote,
    defaultProps: {
      reviews: [
        {
          author: 'Alex Rivera',
          role: 'Founder, NovaTech Studio',
          avatarUrl: '/images/pages/dev-portrait.jpg',
          quote:
            'Working with Creatix Studio has been an incredible experience. They truly listened to our needs and delivered a stunning design that exceeded our expectations. We could not be happier with the final product!',
        },
        {
          author: 'Rachel Moore',
          role: 'CMO, Bloom Commerce',
          avatarUrl: '/images/pages/creatix-hero.jpg',
          quote:
            'From brand identity to full web launch, their speed and attention to detail were unmatched. Our conversion rate jumped within weeks of launching the new site.',
        },
      ],
    },
  },
  {
    type: 'marquee-strip',
    name: 'Pita Teks Miring (Marquee)',
    category: 'content',
    icon: Minus,
    defaultProps: {
      items: ['UX Design', 'App Design', 'Dashboard', 'Wireframe', 'User Research'],
      bgColor: '#FFFFFF',
      textColor: '#0B0D0C',
      accentColor: '#8CE91E',
    },
  },
  {
    type: 'creatix-footer',
    name: 'CTA Kontak & Footer Lime',
    category: 'interactive',
    icon: LayoutTemplate,
    defaultProps: {
      ctaHeading: 'Get in Touch Today!',
      ctaSubtitle:
        "Let's transform your vision into exceptional digital experiences — whether you're looking for a complete rebrand, a high-converting website, or ongoing creative support.",
      inputPlaceholder: 'Enter your email',
      buttonLabel: 'Send Now',
      personImageUrl: '/images/pages/creatix-cta.jpg',
      brandName: 'Creatix',
      brandTagline:
        'A creative design studio crafting bold brands, intuitive interfaces, and digital experiences that drive measurable growth.',
      copyrightText: '© 2026 Creatix Studio. All rights reserved.',
    },
  },
  {
    type: 'ugc-hero',
    name: 'Hero Awan Kreator UGC',
    category: 'content',
    icon: Heart,
    defaultProps: {
      navLinks: [
        { label: 'home', href: '#top' },
        { label: 'about me', href: '#about' },
        { label: 'rates & bundles', href: '#learn-more' },
        { label: 'portfolio', href: '#clients' },
        { label: 'case studies', href: '#learn-more' },
      ],
      ctaLabel: 'work with me',
      ctaHref: '#contact',
      titleLine1: 'your',
      titleLine2: 'name',
      subtitle:
        'ugc content creator based in [location]. i create authentic, scroll-stopping short-form content designed to help brands connect with their audience and drive real results.',
      leftPhotoUrl: '/images/pages/ugc-lifestyle.jpg',
      rightPhotoUrl: '/images/pages/ugc-botanical.svg',
      topSmallPhotoUrl: '/images/pages/ugc-flatlay.svg',
    },
  },
  {
    type: 'ugc-hello-avatar',
    name: 'Foto Bundar + Sapaan Hello!',
    category: 'content',
    icon: UserCheck,
    defaultProps: {
      greeting: 'hello!',
      avatarUrl: '/images/pages/ugc-portrait.jpg',
      alt: 'UGC Creator Portrait',
    },
  },
  {
    type: 'ugc-stats-brands',
    name: 'Statistik Sosmed & Brand Pink',
    category: 'content',
    icon: Award,
    defaultProps: {
      stats: [
        { count: '70k', platform: 'youtube', handle: '@yourhandle' },
        { count: '70k', platform: 'tiktok', handle: '@yourhandle' },
        { count: '26k', platform: 'instagram', handle: '@yourhandle' },
        { count: '10k', platform: 'pinterest', handle: '@yourhandle' },
      ],
      brandsTitle: 'brands',
      brandsSubtitle: "i've worked with",
      brandNames: ['Glow', 'Bliss', 'Aura', 'Pure', 'Sol', 'Muse', 'Kora', 'Vibe', 'Luma', 'Dew', 'Nude'],
    },
  },
  {
    type: 'ugc-testimonials',
    name: 'Testimoni & Kolase Klien UGC',
    category: 'content',
    icon: MessageSquareQuote,
    defaultProps: {
      headingLine1: 'hear from',
      headingLine2: 'my clients',
      quotes: [
        {
          quote:
            'the videos fit seamlessly into our social feed and honestly outperformed some of our in-house content. communication was smooth, turnaround was quick, and the final deliverables exceeded expectations.',
          brand: 'bite & bliss',
        },
        {
          quote:
            'she brought our product to life in a way that felt on-brand and effortless. the content gave us versatile assets we could reuse across multiple platforms and supported our overall social strategy really well.',
          brand: 'everyday essentials',
        },
        {
          quote:
            "working with her was such an easy process from start to finish. she understood our brand instantly and delivered ugc that felt natural, high quality, and ready to post. the content performed really well and we'd love to collaborate again.",
          brand: 'glowskin co',
        },
      ],
      smallPhotoUrl: '/images/pages/ugc-lifestyle.jpg',
      mainPhotoUrl: '/images/pages/ugc-clients.jpg',
    },
  },
  {
    type: 'ugc-learn-more',
    name: 'Banner Learn More & Awan UGC',
    category: 'content',
    icon: Sparkles,
    defaultProps: {
      titleLine1: 'learn',
      titleLine2: 'more',
      links: [
        { label: 'rates & bundles', href: '#contact' },
        { label: 'portfolio', href: '#clients' },
        { label: 'case studies', href: '#clients' },
      ],
      ctaLabel: 'work with me',
      ctaHref: '#contact',
      topPhotoUrl: '/images/pages/ugc-flatlay.svg',
      rightPhotoUrl: '/images/pages/ugc-ringlight.svg',
      bottomLeftPhotoUrl: '/images/pages/ugc-brush.jpg',
    },
  },
  {
    type: 'ugc-contact',
    name: 'Kontak Get In Touch UGC',
    category: 'interactive',
    icon: MessageCircle,
    defaultProps: {
      heading: 'get in\ntouch!',
      emailLabel: 'email',
      emailValue: 'yourname@gmail.com',
      phoneLabel: 'phone',
      phoneValue: 'yourname@gmail.com',
      facebookHref: 'https://facebook.com',
      instagramHref: 'https://instagram.com',
      tiktokHref: 'https://tiktok.com',
      youtubeHref: 'https://youtube.com',
    },
  },
  {
    type: 'photo-hero',
    name: 'Hero & Navbar Fotografer (Photographer X)',
    category: 'content',
    icon: Camera,
    defaultProps: {
      brandName: 'Photographer X',
      navLinks: [
        { label: 'Home', href: '#top' },
        { label: 'About', href: '#about' },
        { label: 'Albums', href: '#albums' },
        { label: 'Store', href: '#albums' },
        { label: 'Pages ▾', href: '#services' },
        { label: 'Cart (0)', href: '#contact' },
      ],
      navCtaLabel: 'Contact',
      navCtaHref: '#contact',
      heading: "I'm John Carter, a\nproduct photographer\nfrom San Francisco, CA",
      subtitle:
        'Commercial & hardware product photographer crafting high-contrast monochrome imagery for iconic brands and industrial design studios worldwide.',
      primaryLabel: 'Browse albums',
      primaryHref: '#work',
      secondaryLabel: 'Get in touch',
      secondaryHref: '#contact',
      heroPhotoUrl: '/images/pages/photo-hero-photographer.jpg',
    },
  },
  {
    type: 'photo-latest-work',
    name: 'Karya Terbaru Fotografer (2 Kampanye EXIF)',
    category: 'content',
    icon: Aperture,
    defaultProps: {
      heading: 'Browse my latest work',
      ctaLabel: 'Browse albums',
      ctaHref: '#albums',
      campaigns: [
        {
          camera: 'Sony Alpha A1',
          location: 'San Francisco',
          date: 'Oct 25, 2021',
          title: 'Apple TV Campaign',
          description:
            'High-contrast commercial hardware study highlighting anodized aluminum contours, precision chamfers, and tactile industrial minimalism.',
          imageUrl: '/images/pages/photo-work-appletv.jpg',
          href: '#albums',
        },
        {
          camera: 'Canon EOS 1D',
          location: 'Los Angeles',
          date: 'Oct 23, 2021',
          title: 'iPhone 12 Pro Campaign',
          description:
            'Moody chiaroscuro studio flat-lay capturing surgical-grade steel edges, matte textured glass depth, and triple-lens optical geometry.',
          imageUrl: '/images/pages/photo-work-iphone.jpg',
          href: '#albums',
        },
      ],
    },
  },
  {
    type: 'photo-about-collage',
    name: 'Tentang Fotografer & Kolase 3 Foto Studio',
    category: 'content',
    icon: UserCheck,
    defaultProps: {
      heading: 'About me',
      description:
        'Over the past eight years, I have collaborated with industrial designers, technology pioneers, and luxury studios across San Francisco and Los Angeles. My studio approach strips away distraction—using sculpted chiaroscuro light and monochrome depth so every material, edge, and silhouette commands attention.',
      ctaLabel: 'Learn more',
      ctaHref: '#services',
      topLeftPhotoUrl: '/images/pages/photo-about-rig.jpg',
      bottomLeftPhotoUrl: '/images/pages/photo-about-candid.jpg',
      bottomRightPhotoUrl: '/images/pages/photo-about-studio.jpg',
    },
  },
  {
    type: 'photo-services',
    name: 'Paket & Layanan Studio Fotografi',
    category: 'content',
    icon: Briefcase,
    defaultProps: {
      heading: 'My photography services',
      ctaLabel: 'Book a session',
      ctaHref: '#contact',
      services: [
        {
          number: '01',
          title: 'Product & Hardware Campaigns',
          description:
            'Hero key-visuals, macro texture studies, and launch-ready studio assets tailored for consumer electronics, timepieces, and industrial objects.',
          deliverables: '25+ Retouched Master TIFFs · Global Commercial License',
          priceTag: 'From $1,800',
        },
        {
          number: '02',
          title: 'Brand Editorial & Lookbooks',
          description:
            'Atmospheric monochrome storytelling, founder & artisan portraits, and cohesive visual systems crafted for print and flagship web launches.',
          deliverables: 'Creative Direction · Full-Day Studio & Tethered Capture',
          priceTag: 'From $2,500',
        },
        {
          number: '03',
          title: 'Archival Fine Art Prints',
          description:
            'Museum-grade monochrome editions printed on 315gsm Hahnemühle Photo Rag Baryta paper, hand-inspected, numbered, and signed in studio.',
          deliverables: 'Certificate of Authenticity · Insured Worldwide Shipping',
          priceTag: 'From $240',
        },
      ],
    },
  },
  {
    type: 'photo-albums-grid',
    name: 'Galeri Album & Fine Art Store Fotografi',
    category: 'interactive',
    icon: Grid,
    defaultProps: {
      heading: 'Featured albums & print store',
      subtitle: 'Filter curated commercial series or open any frame to inspect lighting & EXIF metadata.',
      albums: [
        {
          title: 'Chrono Noir Macro Series',
          category: 'Hardware',
          exif: 'Sony Alpha A1 · 90mm Macro · f/5.6 · ISO 100',
          tag: 'Print Edition — $280',
          imageUrl: '/images/pages/photo-album-watch.jpg',
        },
        {
          title: 'Acoustic Studio Flagship',
          category: 'Commercial',
          exif: 'Sony Alpha A1 · 50mm GM · f/2.8 · ISO 100',
          tag: 'Campaign Archive',
          imageUrl: '/images/pages/photo-album-headphones.jpg',
        },
        {
          title: 'Apple TV Campaign',
          category: 'Hardware',
          exif: 'Sony Alpha A1 · 35mm GM · f/4.0 · ISO 100',
          tag: 'Featured Shoot',
          imageUrl: '/images/pages/photo-work-appletv.jpg',
        },
        {
          title: 'iPhone 12 Pro Campaign',
          category: 'Commercial',
          exif: 'Canon EOS 1D · 85mm L · f/4.0 · ISO 160',
          tag: 'Print Edition — $240',
          imageUrl: '/images/pages/photo-work-iphone.jpg',
        },
      ],
    },
  },
  {
    type: 'photo-testimonials',
    name: 'Testimoni Klien & Brand Partner Monokrom',
    category: 'content',
    icon: MessageSquareQuote,
    defaultProps: {
      heading: 'What my clients say',
      partnerBrands: ['CHRONO LABS', 'AURA AUDIO', 'STUDIO MONO', 'VELOCE', 'NOIR OBJECTS'],
      reviews: [
        {
          quote:
            'John transformed our flagship hardware launch. The way he sculpts light across anodized aluminum and matte glass made our product look like a museum artifact—pre-orders exceeded targets by 42% in week one.',
          author: 'Marcus Vance',
          role: 'VP of Industrial Design, Chrono Labs',
          location: 'San Francisco, CA',
          avatarUrl: '/images/pages/photo-about-candid.jpg',
        },
        {
          quote:
            'Rarely do you find a product photographer who understands both commercial conversion and fine-art restraint. Every frame arrived calibrated, razor sharp, and ready for global billboards.',
          author: 'Elena Rostova',
          role: 'Creative Director, Aura Audio',
          location: 'Los Angeles, CA',
          avatarUrl: '/images/pages/photo-about-rig.jpg',
        },
      ],
    },
  },
  {
    type: 'photo-footer',
    name: 'CTA Booking Studio & Footer Photographer X',
    category: 'interactive',
    icon: LayoutTemplate,
    defaultProps: {
      ctaHeading: "Have a project in mind?\nLet's shoot together",
      ctaSubtitle:
        'Available for commercial product campaigns, editorial commissions, and ship-to-studio shoots from San Francisco to brands worldwide.',
      inputPlaceholder: 'Enter your work email for rate card & dates',
      buttonLabel: 'Get in touch',
      studioEmail: 'john@photographerx.com',
      studioPhone: '+1 (415) 890-4321',
      studioLocation: '742 Market St, Suite 4B, San Francisco, CA',
      availabilityText: 'Booking Q1–Q2 Commercial Campaigns',
      brandName: 'Photographer X',
      brandBio:
        'Monochrome commercial & product photography studio by John Carter. Crafting sculptural chiaroscuro light for modern hardware and luxury brands.',
      instagramHref: 'https://instagram.com',
      behanceHref: 'https://behance.net',
      twitterHref: 'https://x.com',
      youtubeHref: 'https://youtube.com',
      copyrightText: '© 2026 Photographer X — Powered by SAISFI Page. All rights reserved.',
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
