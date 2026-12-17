import { publicUrl } from './domains'
import type { GuestRow } from '@/types/db'

export const DEFAULT_WA_TEMPLATE =
  'Kepada Yth. {nama},\n\nKami mengundang Anda ke acara pernikahan kami. Silakan buka undangan digital di sini:\n{link}\n\nTerima kasih.\n{pasangan}'

export const fillTemplate = (tpl: string, vars: Record<string, string>) =>
  tpl.replace(/\{(\w+)\}/g, (_, k: string) => vars[k] ?? `{${k}}`)

export const guestUrl = (invSlug: string, guestSlug: string) =>
  publicUrl(`/invite/${invSlug}/${guestSlug}`)

export const waLink = (phone: string, text: string) =>
  `https://wa.me/${phone}?text=${encodeURIComponent(text)}`

export function buildGuestWaMessage(
  tpl: string,
  invSlug: string,
  invTitle: string,
  guest: Pick<GuestRow, 'name' | 'slug'>,
) {
  return fillTemplate(tpl, {
    nama: guest.name,
    link: guestUrl(invSlug, guest.slug),
    pasangan: invTitle,
  })
}

/** Format daftar tamu menjadi teks rapi untuk langsung ditempel ke WhatsApp */
export function formatGuestListForWa(
  invSlug: string,
  invTitle: string,
  guests: GuestRow[],
): string {
  const header = `*Daftar Link Undangan — ${invTitle}*\nTotal: ${guests.length} tamu\n`
  const lines = guests.map((g, idx) => {
    const grp = g.group_name ? ` (${g.group_name})` : ''
    const phone = g.phone ? ` • ${g.phone}` : ''
    const status = g.wa_sent_at ? ' [Sudah dikirim]' : ''
    return `${idx + 1}. *${g.name}*${grp}${phone}${status}\n   ${guestUrl(invSlug, g.slug)}`
  })
  return `${header}\n${lines.join('\n\n')}`
}
