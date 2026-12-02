export interface MusicPreset {
  id: string
  title: string
  mood: string
  url: string
}

export const MUSIC_PRESETS: MusicPreset[] = [
  {
    id: 'romantic-piano',
    title: 'Romantic Piano',
    mood: 'Lembut & Elegan',
    url: '/audio/romantic-piano.m4a',
  },
  {
    id: 'soft-harp',
    title: 'Soft Harp Arpeggio',
    mood: 'Syadu & Klasik',
    url: '/audio/soft-harp.m4a',
  },
  {
    id: 'serenity-strings',
    title: 'Serenity Strings',
    mood: 'Hangat & Khidmat',
    url: '/audio/serenity-strings.m4a',
  },
  {
    id: 'garden-melody',
    title: 'Garden Melody',
    mood: 'Ceria & Natural',
    url: '/audio/garden-melody.m4a',
  },
]
