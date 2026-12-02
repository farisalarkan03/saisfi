import type { LucideIcon } from 'lucide-react'
import {
  BookHeart,
  CalendarDays,
  Gift,
  Image,
  Images,
  MapPin,
  MessageSquareHeart,
  Music as MusicIcon,
  Quote as QuoteIcon,
  Radio,
  Sparkles,
  Timer,
  Users,
} from 'lucide-react'
import type { PaidPlanCode } from '@/lib/plans'
import type { PropsOf, SectionType } from '@/types/sections'
import Closing, { ClosingEditor } from './Closing'
import Countdown, { CountdownEditor } from './Countdown'
import Couple, { CoupleEditor } from './Couple'
import Cover, { CoverEditor } from './Cover'
import Event, { EventEditor } from './Event'
import Gallery, { GalleryEditor } from './Gallery'
import GiftSection, { GiftEditor } from './Gift'
import MapSection, { MapEditor } from './MapSection'
import Music, { MusicEditor } from './Music'
import Quote, { QuoteEditor } from './Quote'
import Rsvp, { RsvpEditor } from './Rsvp'
import Story, { StoryEditor } from './Story'
import Streaming, { StreamingEditor } from './Streaming'

export interface SectionDef<T extends SectionType = SectionType> {
  type: T
  label: string
  icon: LucideIcon
  singleton?: boolean // hanya boleh 1 per undangan
  requiredPlan?: PaidPlanCode
  defaultProps: PropsOf<T>
  Render: React.FC<{ props: PropsOf<T> }>
  Editor: React.FC<{ props: PropsOf<T>; onChange: (patch: Partial<PropsOf<T>>) => void }>
}

export const sectionRegistry: { [K in SectionType]: SectionDef<K> } = {
  cover: {
    type: 'cover',
    label: 'Cover',
    icon: Image,
    singleton: true,
    defaultProps: {
      title: 'Nama & Nama',
      subtitle: 'The Wedding of',
      date: '2027-01-01T00:00:00+07:00',
      photoUrl: '',
      variant: 'center',
    },
    Render: Cover,
    Editor: CoverEditor,
  },
  couple: {
    type: 'couple',
    label: 'Mempelai',
    icon: Users,
    defaultProps: {
      groom: {
        nickname: 'Budi',
        fullName: 'Nama Lengkap Mempelai Pria',
        parents: 'Putra dari Bapak ... & Ibu ...',
        photoUrl: '',
        instagram: '',
      },
      bride: {
        nickname: 'Rani',
        fullName: 'Nama Lengkap Mempelai Wanita',
        parents: 'Putri dari Bapak ... & Ibu ...',
        photoUrl: '',
        instagram: '',
      },
    },
    Render: Couple,
    Editor: CoupleEditor,
  },
  quote: {
    type: 'quote',
    label: 'Kutipan & Ayat',
    icon: QuoteIcon,
    defaultProps: {
      greeting: "Assalamu'alaikum Warahmatullahi Wabarakatuh",
      intro: 'Dengan memohon rahmat dan ridha Allah SWT, kami mengundang Bapak/Ibu/Saudara/i untuk hadir dalam acara pernikahan kami.',
      arabicText: 'وَمِنْ آيَاتِهِ أَنْ خَلَقَ لَكُم مِّنْ أَنفُسِكُمْ أَزْوَاجًا لِّتَسْكُنُوا إِلَيْهَا وَجَعَلَ بَيْنَكُم مَّوَدَّةً وَرَحْمَةً ۚ إِنَّ فِي ذَٰلِكَ لَآيَاتٍ لِّقَوْمٍ يَتَفَكَّرُونَ',
      text: 'Dan di antara tanda-tanda (kebesaran)-Nya ialah Dia menciptakan pasangan-pasangan untukmu dari jenismu sendiri, agar kamu cenderung dan merasa tenteram kepadanya, dan Dia menjadikan di antaramu rasa kasih dan sayang.',
      source: 'QS. Ar-Rum: 21',
    },
    Render: Quote,
    Editor: QuoteEditor,
  },
  event: {
    type: 'event',
    label: 'Acara',
    icon: CalendarDays,
    defaultProps: {
      variant: 'cards',
      events: [
        {
          id: 'akad',
          label: 'Akad Nikah',
          date: '2027-01-01',
          timeStart: '08:00',
          timeEnd: '10:00',
          tz: 'WIB',
          venue: 'Nama Tempat',
          address: 'Alamat lengkap',
          mapsUrl: '',
        },
        {
          id: 'resepsi',
          label: 'Resepsi',
          date: '2027-01-01',
          timeStart: '11:00',
          timeEnd: '14:00',
          tz: 'WIB',
          venue: 'Nama Tempat',
          address: 'Alamat lengkap',
          mapsUrl: '',
        },
      ],
    },
    Render: Event,
    Editor: EventEditor,
  },
  countdown: {
    type: 'countdown',
    label: 'Hitung Mundur',
    icon: Timer,
    defaultProps: {
      targetDate: '2027-01-01T08:00:00+07:00',
      label: 'Menuju Hari Bahagia',
    },
    Render: Countdown,
    Editor: CountdownEditor,
  },
  map: {
    type: 'map',
    label: 'Lokasi',
    icon: MapPin,
    defaultProps: {
      venue: 'Nama Tempat',
      address: 'Alamat lengkap',
      mapsUrl: '',
      embedUrl: '',
    },
    Render: MapSection,
    Editor: MapEditor,
  },
  gallery: {
    type: 'gallery',
    label: 'Galeri',
    icon: Images,
    defaultProps: {
      variant: 'grid',
      images: [],
    },
    Render: Gallery,
    Editor: GalleryEditor,
  },
  story: {
    type: 'story',
    label: 'Kisah Cinta',
    icon: BookHeart,
    requiredPlan: 'gold',
    defaultProps: {
      items: [],
    },
    Render: Story,
    Editor: StoryEditor,
  },
  gift: {
    type: 'gift',
    label: 'Amplop Digital',
    icon: Gift,
    defaultProps: {
      intro: 'Doa restu Anda adalah hadiah terindah. Bila berkenan, Anda dapat mengirim tanda kasih melalui:',
      accounts: [],
      qrisUrl: '',
      address: '',
    },
    Render: GiftSection,
    Editor: GiftEditor,
  },
  closing: {
    type: 'closing',
    label: 'Penutup',
    icon: Sparkles,
    defaultProps: {
      message: 'Merupakan kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.',
      arabicDoa: 'بَارَكَ اللهُ لَكَ وَبَارَكَ عَلَيْكَ وَجَمَعَ بَيْنَكُمَا فِي خَيْرٍ',
      closingGreeting: "Wassalamu'alaikum Warahmatullahi Wabarakatuh",
      signature: 'Kami yang berbahagia',
      familyNote: 'Beserta keluarga besar',
    },
    Render: Closing,
    Editor: ClosingEditor,
  },
  music: {
    type: 'music',
    label: 'Musik',
    icon: MusicIcon,
    singleton: true,
    requiredPlan: 'silver',
    defaultProps: {
      url: '/audio/romantic-piano.m4a',
      title: 'Romantic Piano',
      autoplay: true,
    },
    Render: Music,
    Editor: MusicEditor,
  },
  streaming: {
    type: 'streaming',
    label: 'Streaming & Video',
    icon: Radio,
    singleton: true,
    requiredPlan: 'gold',
    defaultProps: {
      title: 'Live Streaming & Video',
      platform: 'YouTube Live',
      streamUrl: '',
      embedVideoUrl: '',
      scheduleNote: '',
    },
    Render: Streaming,
    Editor: StreamingEditor,
  },
  rsvp: {
    type: 'rsvp',
    label: 'RSVP & Ucapan',
    icon: MessageSquareHeart,
    singleton: true,
    requiredPlan: 'silver',
    defaultProps: {
      title: 'Konfirmasi Kehadiran & Ucapan',
      subtitle: 'Mohon konfirmasi kehadiran serta kirimkan doa terbaik Anda.',
      enableStickers: true,
      maxPax: 5,
    },
    Render: Rsvp,
    Editor: RsvpEditor,
  },
}

export const sectionTypeList = Object.values(sectionRegistry)
