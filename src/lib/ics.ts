import type { EventItem } from '@/types/sections'

const TZ_OFFSET: Record<EventItem['tz'], string> = {
  WIB: '+07:00',
  WITA: '+08:00',
  WIT: '+09:00',
}

function toIcsUtc(date: string, time: string, tz: EventItem['tz']): string {
  const iso = `${date}T${time || '08:00'}:00${TZ_OFFSET[tz]}`
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) {
    return new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')
  }
  return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')
}

function escapeIcs(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n')
}

export function buildIcsContent(ev: EventItem, coupleTitle: string): string {
  const dtStart = toIcsUtc(ev.date, ev.timeStart, ev.tz)
  let dtEnd = toIcsUtc(ev.date, ev.timeEnd || ev.timeStart, ev.tz)
  if (!ev.timeEnd) {
    // Default durasi 2 jam jika timeEnd kosong
    const startMs = new Date(`${ev.date}T${ev.timeStart || '08:00'}:00${TZ_OFFSET[ev.tz]}`).getTime()
    if (!Number.isNaN(startMs)) {
      dtEnd = new Date(startMs + 2 * 60 * 60 * 1000)
        .toISOString()
        .replace(/[-:]/g, '')
        .replace(/\.\d{3}Z$/, 'Z')
    }
  }

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Wedding Invite//ID',
    'BEGIN:VEVENT',
    `UID:${ev.id}-${ev.date}@wedding-invite`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')}`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `SUMMARY:${escapeIcs(`${ev.label} - ${coupleTitle}`)}`,
    `LOCATION:${escapeIcs([ev.venue, ev.address].filter(Boolean).join(', '))}`,
    `DESCRIPTION:${escapeIcs(`Acara ${ev.label} ${coupleTitle} di ${ev.venue}`)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ]
  return lines.join('\r\n')
}

export function downloadEventIcs(ev: EventItem, coupleTitle: string) {
  const content = buildIcsContent(ev, coupleTitle)
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${ev.label.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'acara'}.ics`
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}
