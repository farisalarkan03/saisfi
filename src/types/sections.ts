import { z } from 'zod'
import { isSafeHttpOrRelativeUrl } from '@/lib/safeUrl'

const url = z
  .string()
  .refine((v) => isSafeHttpOrRelativeUrl(v), {
    message: 'URL harus menggunakan http://, https://, atau path lokal /',
  })

export const ThemeSchema = z.object({
  primary: z.string(),
  secondary: z.string(),
  background: z.string(),
  surface: z.string(),
  text: z.string(),
  fontHeading: z.string(),
  fontBody: z.string(),
  radius: z.enum(['none', 'sm', 'md', 'lg', 'full']).default('md'),
  ornament: z.enum(['none', 'floral', 'geometric', 'wave']).default('none'),
})
export type Theme = z.infer<typeof ThemeSchema>

export const MetaSchema = z.object({
  ogTitle: z.string().default(''),
  ogDescription: z.string().default(''),
  ogImage: url.default(''),
})
export type InvitationMeta = z.infer<typeof MetaSchema>

const person = z.object({
  nickname: z.string(),
  fullName: z.string(),
  parents: z.string().default(''),
  photoUrl: url.default(''),
  instagram: z.string().default(''),
})
export type PersonInfo = z.infer<typeof person>

const eventItem = z.object({
  id: z.string(),
  label: z.string(),
  date: z.string(), // 'YYYY-MM-DD'
  timeStart: z.string(), // 'HH:mm'
  timeEnd: z.string().default(''),
  tz: z.enum(['WIB', 'WITA', 'WIT']).default('WIB'),
  venue: z.string(),
  address: z.string(),
  mapsUrl: url.default(''),
})
export type EventItem = z.infer<typeof eventItem>

// Helper agar tiap section punya bentuk {id, type, visible, props}
const sec = <T extends string, P extends z.ZodTypeAny>(type: T, props: P) =>
  z.object({
    id: z.string(),
    type: z.literal(type),
    visible: z.boolean().default(true),
    props,
  })

export const SectionSchema = z.discriminatedUnion('type', [
  sec(
    'cover',
    z.object({
      title: z.string(),
      subtitle: z.string().default(''),
      date: z.string(), // ISO dengan offset
      photoUrl: url.default(''),
      variant: z.enum(['center', 'split', 'fullbleed']).default('center'),
    }),
  ),
  sec('couple', z.object({ groom: person, bride: person })),
  sec(
    'quote',
    z.object({
      greeting: z.string().default("Assalamu'alaikum Warahmatullahi Wabarakatuh"),
      intro: z.string().default(''),
      arabicText: z.string().default(''),
      text: z.string(),
      source: z.string().default(''),
    }),
  ),
  sec(
    'event',
    z.object({
      variant: z.enum(['cards', 'timeline']).default('cards'),
      events: z.array(eventItem),
    }),
  ),
  sec('countdown', z.object({ targetDate: z.string(), label: z.string().default('') })),
  sec(
    'map',
    z.object({
      venue: z.string(),
      address: z.string(),
      mapsUrl: url.default(''),
      embedUrl: url.default(''),
    }),
  ),
  sec(
    'gallery',
    z.object({
      variant: z.enum(['grid', 'masonry', 'carousel']).default('grid'),
      images: z.array(z.object({ url, caption: z.string().default('') })),
    }),
  ),
  sec(
    'story',
    z.object({
      items: z.array(z.object({ date: z.string(), title: z.string(), text: z.string() })),
    }),
  ),
  sec(
    'gift',
    z.object({
      intro: z.string().default(''),
      accounts: z.array(z.object({ bank: z.string(), number: z.string(), holder: z.string() })),
      qrisUrl: url.default(''),
      address: z.string().default(''),
    }),
  ),
  sec(
    'closing',
    z.object({
      message: z.string(),
      arabicDoa: z.string().default(''),
      closingGreeting: z.string().default("Wassalamu'alaikum Warahmatullahi Wabarakatuh"),
      signature: z.string().optional().default(''),
      familyNote: z.string().default('Beserta keluarga besar'),
    }),
  ),
  sec(
    'music',
    z.object({
      url: url.default(''),
      title: z.string().default(''),
      autoplay: z.boolean().default(true),
    }),
  ),
  sec(
    'streaming',
    z.object({
      title: z.string().default('Live Streaming & Video'),
      platform: z.string().default('YouTube Live'),
      streamUrl: url.default(''),
      embedVideoUrl: url.default(''),
      scheduleNote: z.string().default(''),
    }),
  ),
  sec(
    'rsvp',
    z.object({
      title: z.string().default('Konfirmasi Kehadiran & Ucapan'),
      subtitle: z.string().default('Mohon konfirmasi kehadiran serta kirimkan doa terbaik Anda.'),
      enableStickers: z.boolean().default(true),
      maxPax: z.number().int().min(1).max(20).default(5),
    }),
  ),
])

export type Section = z.infer<typeof SectionSchema>
export type SectionType = Section['type']
export type PropsOf<T extends SectionType> = Extract<Section, { type: T }>['props']
export type DistributiveOmit<T, K extends keyof any> = T extends any ? Omit<T, K> : never
export type NewSection = DistributiveOmit<Section, 'id'>
