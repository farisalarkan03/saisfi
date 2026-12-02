import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { supabase } from '@/lib/supabase'
import { SectionSchema, ThemeSchema } from '@/types/sections'
import type { PublicInvitation } from '@/types/db'
import InvitationRenderer from '@/components/InvitationRenderer'
import NotFound from '@/pages/NotFound'

export default function InvitationPage() {
  const { invSlug, guestSlug } = useParams()
  const [inv, setInv] = useState<PublicInvitation | null | undefined>(undefined)

  useEffect(() => {
    if (!invSlug) return
    let active = true
    setInv(undefined)

    supabase
      .rpc('get_public_invitation', { p_slug: invSlug, p_guest_slug: guestSlug ?? null })
      .then(({ data, error }) => {
        if (!active) return
        if (error || !data) return setInv(null)
        // Validasi section; yang rusak dibuang agar halaman tidak crash
        const rawSections = Array.isArray(data.sections) ? (data.sections as unknown[]) : []
        const sections = rawSections.flatMap((s) => {
          const r = SectionSchema.safeParse(s)
          return r.success ? [r.data] : []
        })
        const themeParsed = ThemeSchema.safeParse(data.theme)
        if (!themeParsed.success) return setInv(null)

        setInv({ ...data, theme: themeParsed.data, sections })
      })

    return () => {
      active = false
    }
  }, [invSlug, guestSlug])

  // Tandai tamu membuka undangan (sekali per sesi tab)
  useEffect(() => {
    if (!inv || !invSlug || !guestSlug || !inv.guest_name) return
    const key = `opened:${invSlug}:${guestSlug}`
    if (sessionStorage.getItem(key)) return
    sessionStorage.setItem(key, '1')
    supabase.rpc('mark_guest_opened', { p_slug: invSlug, p_guest_slug: guestSlug })
  }, [inv, invSlug, guestSlug])

  if (inv === undefined) {
    return <div className="flex min-h-dvh items-center justify-center p-8 text-sm text-neutral-500">Memuat undangan…</div>
  }
  if (inv === null) {
    return <NotFound message="Undangan tidak ditemukan atau belum dipublikasikan." />
  }

  return (
    <InvitationRenderer
      invSlug={inv.slug}
      guestSlug={guestSlug ?? null}
      templateId={inv.template_id}
      theme={inv.theme}
      sections={inv.sections}
      coupleTitle={inv.title}
      guestName={inv.guest_name}
      planCode={inv.plan_code ?? 'silver'}
      autoScroll={inv.auto_scroll ?? false}
      autoScrollSpeed={inv.auto_scroll_speed ?? 'slow'}
      qrCheckinEnabled={inv.qr_checkin_enabled ?? false}
      guestQrToken={inv.guest_qr_token ?? null}
      guestCheckedInAt={inv.guest_checked_in_at ?? null}
    />
  )
}
