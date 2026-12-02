export interface GreetingSticker {
  id: string
  label: string
  emoji: string
  bg: string
}

export const GREETING_STICKERS: GreetingSticker[] = [
  { id: 'barakallah', label: 'Barakallah', emoji: '🤲✨', bg: '#FEF3C7' },
  { id: 'sakinah', label: 'Sakinah Mawaddah', emoji: '💐💍', bg: '#FCE7F3' },
  { id: 'happy', label: 'Happy Wedding', emoji: '🥂🎉', bg: '#DBEAFE' },
  { id: 'love', label: 'Penuh Cinta', emoji: '❤️🕊️', bg: '#FFE4E6' },
  { id: 'doa', label: 'Doa Terbaik', emoji: '🌙🌸', bg: '#DCFCE7' },
  { id: 'forever', label: 'Langgeng Selalu', emoji: '♾️🤍', bg: '#F3E8FF' },
]

export function getSticker(id?: string | null): GreetingSticker | null {
  if (!id) return null
  return GREETING_STICKERS.find((s) => s.id === id) ?? null
}
