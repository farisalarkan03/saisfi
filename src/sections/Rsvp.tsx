import { useEffect, useState, type FormEvent } from 'react'
import { Check, CheckCircle2, Loader2, MessageSquareHeart, Reply, Send, Users } from 'lucide-react'
import { OrnamentDivider, useInvitation } from '@/components/InvitationContext'
import { PlanLockBanner } from '@/components/PlanGateNotice'
import { getPlan } from '@/lib/plans'
import { GREETING_STICKERS, getSticker } from '@/lib/stickers'
import { supabase } from '@/lib/supabase'
import { useBuilder } from '@/stores/builderStore'
import type { RsvpRow } from '@/types/db'
import type { PropsOf } from '@/types/sections'
import { TextAreaField, TextField } from './fields/Fields'

interface RsvpResponsePayload {
  items: RsvpRow[]
  attending_count: number
  absent_count: number
  total_pax: number
}

export default function Rsvp({ props }: { props: PropsOf<'rsvp'> }) {
  const { invSlug, guestSlug, guestName, preview, planCode } = useInvitation()
  const canSeeReplies = preview || getPlan(planCode).replyRsvp

  const [name, setName] = useState(guestName ?? '')
  const [attending, setAttending] = useState(true)
  const [pax, setPax] = useState(1)
  const [message, setMessage] = useState('')
  const [stickerId, setStickerId] = useState<string | null>(
    props.enableStickers ? GREETING_STICKERS[0].id : null,
  )

  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [data, setData] = useState<RsvpResponsePayload>({
    items: [],
    attending_count: 0,
    absent_count: 0,
    total_pax: 0,
  })

  useEffect(() => {
    if (guestName && !name) setName(guestName)
  }, [guestName, name])

  async function loadRsvps() {
    if (!invSlug) return
    const { data: res } = await supabase.rpc('get_public_rsvps', { p_slug: invSlug, p_limit: 50 })
    if (res) setData(res as RsvpResponsePayload)
  }

  useEffect(() => {
    if (!preview && invSlug) loadRsvps()
  }, [invSlug, preview])

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (preview) {
      setSubmitted(true)
      setTimeout(() => setSubmitted(false), 2500)
      return
    }
    if (!invSlug) return
    if (!name.trim()) {
      setError('Mohon isi nama Anda terlebih dahulu')
      return
    }

    setSubmitting(true)
    setError(null)
    const { data: created, error: err } = await supabase.rpc('submit_rsvp', {
      p_slug: invSlug,
      p_guest_slug: guestSlug ?? null,
      p_guest_name: name.trim(),
      p_attending: attending,
      p_pax: attending ? pax : 0,
      p_message: message.trim(),
      p_sticker_id: props.enableStickers ? stickerId : null,
    })

    setSubmitting(false)
    if (err) {
      setError(err.message)
      return
    }

    setSubmitted(true)
    setMessage('')
    if (created) {
      await loadRsvps()
    }
  }

  return (
    <section className="px-6 py-12">
      <div className="text-center">
        <p className="text-xs tracking-[0.25em] uppercase opacity-70">Buku Tamu</p>
        <h2 className="inv-heading mt-2 text-3xl font-semibold">{props.title}</h2>
        <OrnamentDivider />
        {props.subtitle && <p className="mt-2 text-xs leading-relaxed opacity-80">{props.subtitle}</p>}
      </div>

      {/* Ringkasan Kehadiran */}
      <div className="mt-6 grid grid-cols-3 gap-2 text-center">
        <div
          className="inv-surface p-3"
          style={{ border: '1px solid color-mix(in srgb, var(--c-primary) 18%, transparent)' }}
        >
          <p className="text-lg font-bold tabular-nums" style={{ color: 'var(--c-primary)' }}>
            {preview ? 18 : data.attending_count}
          </p>
          <p className="text-[11px] opacity-70">Hadir</p>
        </div>
        <div
          className="inv-surface p-3"
          style={{ border: '1px solid color-mix(in srgb, var(--c-primary) 18%, transparent)' }}
        >
          <p className="text-lg font-bold tabular-nums opacity-75">
            {preview ? 3 : data.absent_count}
          </p>
          <p className="text-[11px] opacity-70">Berhalangan</p>
        </div>
        <div
          className="inv-surface p-3"
          style={{ border: '1px solid color-mix(in srgb, var(--c-primary) 18%, transparent)' }}
        >
          <p className="text-lg font-bold tabular-nums" style={{ color: 'var(--c-primary)' }}>
            {preview ? 32 : data.total_pax}
          </p>
          <p className="text-[11px] opacity-70">Total Tamu</p>
        </div>
      </div>

      {/* Form RSVP */}
      <form
        onSubmit={handleSubmit}
        className="inv-surface mt-5 space-y-3.5 p-5 shadow-xs"
        style={{ border: '1px solid color-mix(in srgb, var(--c-primary) 20%, transparent)' }}
      >
        <div>
          <label className="mb-1 block text-xs font-medium opacity-80">Nama Anda</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Masukkan nama Anda"
            required
            className="w-full rounded-lg border border-black/15 bg-white px-3 py-2 text-xs text-neutral-900 placeholder:text-neutral-400 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setAttending(true)}
            className="rounded-lg border px-3 py-2 text-xs font-medium transition"
            style={
              attending
                ? { backgroundColor: 'var(--c-primary)', color: 'var(--c-on-primary, #fff)', borderColor: 'var(--c-primary)' }
                : { borderColor: 'color-mix(in srgb, var(--c-primary) 28%, transparent)' }
            }
          >
            InsyaAllah Hadir
          </button>
          <button
            type="button"
            onClick={() => setAttending(false)}
            className="rounded-lg border px-3 py-2 text-xs font-medium transition"
            style={
              !attending
                ? { backgroundColor: 'var(--c-primary)', color: 'var(--c-on-primary, #fff)', borderColor: 'var(--c-primary)' }
                : { borderColor: 'color-mix(in srgb, var(--c-primary) 28%, transparent)' }
            }
          >
            Maaf Berhalangan
          </button>
        </div>

        {attending && (
          <div>
            <label className="mb-1 block text-xs font-medium opacity-80">Jumlah Tamu</label>
            <select
              value={pax}
              onChange={(e) => setPax(Number(e.target.value))}
              className="w-full rounded-lg border border-black/15 bg-white px-3 py-2 text-xs text-neutral-900 placeholder:text-neutral-400 focus:outline-none"
            >
              {Array.from({ length: props.maxPax || 5 }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>
                  {n} Orang
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label className="mb-1 block text-xs font-medium opacity-80">Ucapan &amp; Doa</label>
          <textarea
            rows={3}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Tulis doa dan ucapan terbaik untuk kedua mempelai…"
            maxLength={500}
            className="w-full rounded-lg border border-black/15 bg-white px-3 py-2 text-xs text-neutral-900 placeholder:text-neutral-400 focus:outline-none"
          />
        </div>

        {props.enableStickers && (
          <div>
            <label className="mb-1.5 block text-xs font-medium opacity-80">Pilih Stiker Ucapan</label>
            <div className="grid grid-cols-3 gap-1.5">
              {GREETING_STICKERS.map((st) => {
                const active = stickerId === st.id
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setStickerId(active ? null : st.id)}
                    className="flex flex-col items-center rounded-lg border px-2 py-2 text-[10px] transition"
                    style={{
                      backgroundColor: active ? st.bg : 'transparent',
                      color: active ? '#1F2937' : 'var(--c-text)',
                      borderColor: active ? 'var(--c-primary)' : 'color-mix(in srgb, var(--c-primary) 22%, transparent)',
                    }}
                  >
                    <span className="text-base leading-none">{st.emoji}</span>
                    <span className="mt-1 truncate font-medium">{st.label}</span>
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {error && <p className="text-xs text-red-600">{error}</p>}
        {submitted && (
          <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
            <CheckCircle2 size={14} /> Terima kasih, konfirmasi &amp; doa Anda sudah tersimpan!
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="inv-btn flex w-full items-center justify-center gap-2 py-2.5 text-xs font-medium disabled:opacity-60"
        >
          {submitting ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
          {submitting ? 'Mengirim…' : 'Kirim Konfirmasi & Ucapan'}
        </button>
      </form>

      {/* Daftar Ucapan */}
      <div className="mt-6 space-y-3">
        {(preview
          ? [
              {
                id: 'demo-1',
                guest_name: 'Ahmad & Keluarga',
                attending: true,
                pax: 2,
                message: 'Barakallahu lakuma wa baraka alaikuma. Semoga menjadi keluarga sakinah mawaddah warahmah!',
                sticker_id: 'barakallah',
                owner_reply: 'Aamiin, terima kasih banyak Mas Ahmad!',
                owner_replied_at: new Date().toISOString(),
                created_at: new Date().toISOString(),
              },
            ]
          : data.items
        ).map((item) => {
          const st = getSticker(item.sticker_id)
          return (
            <div
              key={item.id}
              className="inv-surface p-4 text-left shadow-xs"
              style={{ border: '1px solid color-mix(in srgb, var(--c-primary) 15%, transparent)' }}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-bold">{item.guest_name}</p>
                  <span className="mt-0.5 inline-flex items-center gap-1 text-[10px] opacity-70">
                    <Users size={10} />
                    {item.attending ? `Hadir (${item.pax} org)` : 'Berhalangan hadir'}
                  </span>
                </div>
                {st && (
                  <span
                    className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium text-neutral-800"
                    style={{ backgroundColor: st.bg }}
                  >
                    <span>{st.emoji}</span>
                    <span>{st.label}</span>
                  </span>
                )}
              </div>

              {item.message && <p className="mt-2 text-xs leading-relaxed opacity-85">{item.message}</p>}

              {canSeeReplies && item.owner_reply && (
                <div
                  className="mt-2.5 rounded-lg p-2.5 text-[11px]"
                  style={{ backgroundColor: 'color-mix(in srgb, var(--c-primary) 10%, transparent)' }}
                >
                  <p className="flex items-center gap-1 font-semibold" style={{ color: 'var(--c-primary)' }}>
                    <Reply size={11} /> Balasan Mempelai
                  </p>
                  <p className="mt-0.5 opacity-85">{item.owner_reply}</p>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </section>
  )
}

export function RsvpEditor({
  props,
  onChange,
}: {
  props: PropsOf<'rsvp'>
  onChange: (patch: Partial<PropsOf<'rsvp'>>) => void
}) {
  const invitationId = useBuilder((s) => s.draft?.id)
  const planCode = useBuilder((s) => s.draft?.plan_code)
  const canReply = getPlan(planCode).replyRsvp

  const [items, setItems] = useState<RsvpRow[]>([])
  const [loadingList, setLoadingList] = useState(false)
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({})
  const [savingId, setSavingId] = useState<string | null>(null)
  const [savedId, setSavedId] = useState<string | null>(null)
  const [replyErr, setReplyErr] = useState<string | null>(null)

  async function loadAdminRsvps() {
    if (!invitationId) return
    setLoadingList(true)
    const { data } = await supabase
      .from('rsvps')
      .select('*')
      .eq('invitation_id', invitationId)
      .order('created_at', { ascending: false })
      .limit(40)
    const rows = (data ?? []) as RsvpRow[]
    setItems(rows)
    setReplyDrafts(Object.fromEntries(rows.map((r) => [r.id, r.owner_reply ?? ''])))
    setLoadingList(false)
  }

  useEffect(() => {
    loadAdminRsvps()
  }, [invitationId])

  async function sendReply(rsvpId: string) {
    setSavingId(rsvpId)
    setReplyErr(null)
    const text = (replyDrafts[rsvpId] ?? '').trim()
    const { error } = await supabase.rpc('reply_rsvp', { p_rsvp_id: rsvpId, p_reply: text })
    setSavingId(null)
    if (error) {
      setReplyErr(error.message)
      return
    }
    setItems((prev) => prev.map((x) => (x.id === rsvpId ? { ...x, owner_reply: text } : x)))
    setSavedId(rsvpId)
    setTimeout(() => setSavedId(null), 1800)
  }

  return (
    <div className="space-y-4">
      <TextField label="Judul Section" value={props.title} onChange={(title) => onChange({ title })} />
      <TextAreaField
        label="Subjudul / Pengantar"
        value={props.subtitle}
        onChange={(subtitle) => onChange({ subtitle })}
        rows={2}
      />

      <label className="flex items-center gap-2 text-xs text-neutral-700">
        <input
          type="checkbox"
          checked={props.enableStickers}
          onChange={(e) => onChange({ enableStickers: e.target.checked })}
          className="h-4 w-4 rounded border-neutral-300"
        />
        Aktifkan pilihan Stiker Ucapan
      </label>

      <label className="block space-y-1">
        <span className="text-xs font-medium text-neutral-700">Maksimal Jumlah Tamu per Konfirmasi</span>
        <input
          type="number"
          min={1}
          max={20}
          value={props.maxPax}
          onChange={(e) => onChange({ maxPax: Math.max(1, Math.min(20, Number(e.target.value) || 1)) })}
          className="w-full rounded-lg border border-neutral-300 px-3 py-1.5 text-xs"
        />
      </label>

      <hr className="border-neutral-200" />
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-neutral-800">
            <MessageSquareHeart size={14} /> Ucapan Masuk ({items.length})
          </p>
          <button
            type="button"
            onClick={loadAdminRsvps}
            className="text-[11px] font-medium text-neutral-600 hover:underline"
          >
            Muat ulang
          </button>
        </div>

        {!canReply && <PlanLockBanner required="platinum" featureName="Balas Ucapan Tamu" />}
        {replyErr && <p className="text-xs text-red-600">{replyErr}</p>}

        {loadingList ? (
          <p className="py-4 text-center text-xs text-neutral-400">Memuat ucapan…</p>
        ) : items.length === 0 ? (
          <p className="rounded-lg border border-dashed border-neutral-200 p-4 text-center text-[11px] text-neutral-500">
            Belum ada ucapan masuk dari tamu.
          </p>
        ) : (
          <div className="max-h-80 space-y-2.5 overflow-y-auto pr-1">
            {items.map((item) => {
              const st = getSticker(item.sticker_id)
              return (
                <div key={item.id} className="rounded-xl border border-neutral-200 bg-neutral-50 p-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-neutral-900">{item.guest_name}</span>
                    <span className="text-[10px] text-neutral-500">
                      {item.attending ? `Hadir (${item.pax})` : 'Tidak hadir'}
                    </span>
                  </div>
                  {st && (
                    <span className="mt-1 inline-block rounded-full bg-white px-2 py-0.5 text-[10px]">
                      {st.emoji} {st.label}
                    </span>
                  )}
                  {item.message && <p className="mt-1.5 text-[11px] text-neutral-700">{item.message}</p>}

                  {canReply && (
                    <div className="mt-2 flex gap-1.5">
                      <input
                        type="text"
                        value={replyDrafts[item.id] ?? ''}
                        onChange={(e) =>
                          setReplyDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))
                        }
                        placeholder="Tulis balasan…"
                        className="min-w-0 flex-1 rounded-lg border border-neutral-300 bg-white px-2.5 py-1 text-[11px] focus:border-neutral-900 focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={savingId === item.id}
                        onClick={() => sendReply(item.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-neutral-900 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-neutral-800 disabled:opacity-50"
                      >
                        {savedId === item.id ? <Check size={11} /> : <Reply size={11} />}
                        {savedId === item.id ? 'Tersimpan' : 'Balas'}
                      </button>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
