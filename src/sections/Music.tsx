import { useCallback, useEffect, useRef, useState } from 'react'
import { Check, Disc3, Loader2, Music2, Pause, Play, Trash2, Upload, X } from 'lucide-react'
import { useInvitation } from '@/components/InvitationContext'
import { PlanLockBanner } from '@/components/PlanGateNotice'
import { useSession } from '@/hooks/useSession'
import { deleteMyMedia, formatBytes, listMyMedia, uploadAudio, type R2MediaItem } from '@/lib/image'
import { MUSIC_PRESETS, presetAllowed } from '@/lib/musicPresets'
import { getPlan } from '@/lib/plans'
import { useBuilder } from '@/stores/builderStore'
import type { PropsOf } from '@/types/sections'
import { FieldWrap, TextField } from './fields/Fields'

export default function Music({ props }: { props: PropsOf<'music'> }) {
  const { opened, preview } = useInvitation()
  const audioRef = useRef<HTMLAudioElement>(null)
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    const audio = audioRef.current
    if (!audio || !props.url) return
    if (!preview && opened && props.autoplay) {
      audio
        .play()
        .then(() => setPlaying(true))
        .catch(() => setPlaying(false))
    }
  }, [opened, preview, props.autoplay, props.url])

  if (!props.url) return null

  function togglePlay() {
    const audio = audioRef.current
    if (!audio) return
    if (playing) {
      audio.pause()
      setPlaying(false)
    } else {
      audio
        .play()
        .then(() => setPlaying(true))
        .catch(() => setPlaying(false))
    }
  }

  return (
    <div className={preview ? 'sticky bottom-4 z-30 flex justify-end px-4 pb-4' : 'fixed right-5 bottom-5 z-40'}>
      <audio ref={audioRef} src={props.url} loop preload="none" />
      <button
        type="button"
        onClick={togglePlay}
        title={props.title || 'Musik Latar'}
        aria-label={playing ? 'Jeda musik' : 'Putar musik'}
        className="inv-btn flex items-center gap-2 rounded-full px-3.5 py-2.5 text-xs font-medium shadow-lg"
      >
        <Disc3 size={16} className={playing ? 'animate-spin' : ''} />
        {playing ? <Pause size={14} /> : <Play size={14} />}
        {props.title && <span className="max-w-[110px] truncate">{props.title}</span>}
      </button>
    </div>
  )
}

export function MusicEditor({
  props,
  onChange,
}: {
  props: PropsOf<'music'>
  onChange: (patch: Partial<PropsOf<'music'>>) => void
}) {
  const { session } = useSession()
  const invitationId = useBuilder((s) => s.draft?.id)
  const planCode = useBuilder((s) => s.draft?.plan_code)
  const entitlement = getPlan(planCode)
  const inputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [myAudios, setMyAudios] = useState<R2MediaItem[]>([])
  const [error, setError] = useState<string | null>(null)

  const currentUserId = session?.user?.id ?? null

  const loadMyAudios = useCallback(async () => {
    if (!currentUserId || !entitlement.customMusic) {
      setMyAudios([])
      return
    }
    try {
      const items = await listMyMedia('audio')
      setMyAudios(items)
    } catch {
      setMyAudios([])
    }
  }, [currentUserId, entitlement.customMusic])

  useEffect(() => {
    loadMyAudios()
  }, [loadMyAudios])

  async function handleFile(file: File | undefined) {
    if (!file) return
    if (!session?.user.id || !invitationId) {
      setError('Sesi admin tidak ditemukan')
      return
    }
    setUploading(true)
    setError(null)
    try {
      const url = await uploadAudio(session.user.id, invitationId, file)
      onChange({ url, title: props.title || file.name.replace(/\.(mp3|m4a|ogg|wav)$/i, '') })
      await loadMyAudios()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengunggah audio')
    } finally {
      setUploading(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  async function handleDeleteAudio(item: R2MediaItem) {
    if (!window.confirm(`Hapus musik "${item.name}" dari penyimpanan akun Anda?`)) return
    try {
      await deleteMyMedia(item.key)
      setMyAudios((prev) => prev.filter((x) => x.key !== item.key))
      if (props.url === item.url) onChange({ url: '' })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus musik')
    }
  }

  return (
    <div className="space-y-4">
      {!entitlement.presetMusic && (
        <PlanLockBanner required="silver" featureName="Musik Latar Undangan" />
      )}

      {/* Pilihan Musik Preset (Silver, Gold, Platinum) */}
      <FieldWrap label="Pilih Musik Preset Bawaan (Silver: 2 lagu · Gold+: semua)">
        <div className="grid grid-cols-1 gap-1.5">
          {MUSIC_PRESETS.map((preset) => {
            const active = props.url === preset.url
            const locked = !presetAllowed(preset, entitlement.code)
            return (
              <button
                key={preset.id}
                type="button"
                disabled={locked}
                onClick={() => onChange({ url: preset.url, title: preset.title })}
                className={`flex items-center justify-between rounded-lg border px-3 py-2 text-left text-xs transition disabled:cursor-not-allowed disabled:opacity-50 ${
                  active
                    ? 'border-neutral-900 bg-neutral-900 text-white'
                    : 'border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Music2 size={13} />
                  <span>
                    <span className="font-medium">{preset.title}</span>
                    <span className={`ml-1.5 text-[10px] ${active ? 'text-neutral-300' : 'text-neutral-400'}`}>
                      · {preset.mood}
                    </span>
                  </span>
                </span>
                {locked ? (
                  <span className="text-[10px] font-semibold uppercase text-neutral-400">{preset.minPlan}</span>
                ) : (
                  active && <Check size={13} />
                )}
              </button>
            )
          })}
        </div>
      </FieldWrap>

      <TextField
        label="Judul Lagu"
        value={props.title}
        onChange={(title) => onChange({ title })}
        placeholder="contoh: Barakah Harmony"
      />

      {/* Custom Upload MP3 (khusus Platinum) */}
      <div className="space-y-2 rounded-xl border border-neutral-200 p-3">
        {!entitlement.customMusic && (
          <PlanLockBanner required="platinum" featureName="Upload Custom Musik MP3 Sendiri" />
        )}
        <FieldWrap label="Upload Custom MP3 / URL Sendiri (Platinum)">
          <div className="space-y-2">
            <input
              ref={inputRef}
              type="file"
              accept="audio/mpeg,audio/mp4,audio/x-m4a,audio/ogg,audio/wav,.mp3,.m4a,.ogg,.wav"
              onChange={(e) => handleFile(e.target.files?.[0])}
              className="hidden"
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={uploading || !entitlement.customMusic}
                onClick={() => inputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-50 disabled:opacity-45"
              >
                {uploading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                {uploading ? 'Mengunggah…' : 'Upload Musik'}
              </button>
              {props.url && (
                <button
                  type="button"
                  onClick={() => onChange({ url: '' })}
                  className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-xs text-red-600 hover:bg-red-50"
                >
                  <X size={13} /> Lepas
                </button>
              )}
            </div>

            {entitlement.customMusic && myAudios.length > 0 && (
              <div className="space-y-1 rounded-lg bg-neutral-50 p-2">
                <p className="text-[10px] font-semibold text-neutral-500">
                  Musik Unggahan Akun Saya ({myAudios.length})
                </p>
                {myAudios.map((aud) => {
                  const active = props.url === aud.url
                  return (
                    <div
                      key={aud.key}
                      className={`flex items-center justify-between gap-2 rounded-md px-2 py-1.5 text-xs ${
                        active ? 'bg-neutral-900 text-white' : 'bg-white text-neutral-700'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          onChange({
                            url: aud.url,
                            title: props.title || aud.name.replace(/\.(mp3|m4a|ogg|wav)$/i, ''),
                          })
                        }
                        className="min-w-0 flex-1 truncate text-left"
                      >
                        {aud.name} <span className="opacity-60">({formatBytes(aud.size)})</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteAudio(aud)}
                        title="Hapus musik dari akun saya"
                        className={`shrink-0 rounded p-1 ${
                          active ? 'text-rose-300 hover:text-white' : 'text-rose-500 hover:bg-rose-50'
                        }`}
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  )
                })}
              </div>
            )}
            <input
              type="url"
              disabled={!entitlement.customMusic}
              value={props.url}
              onChange={(e) => onChange({ url: e.target.value })}
              placeholder="atau tempel URL MP3"
              className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-xs focus:border-neutral-900 focus:outline-none disabled:bg-neutral-100 disabled:opacity-60"
            />
            {props.url && <audio src={props.url} controls className="w-full" />}
            {error && <p className="text-xs text-red-600">{error}</p>}
          </div>
        </FieldWrap>
      </div>

      <label className="flex items-center gap-2 text-xs text-neutral-700">
        <input
          type="checkbox"
          checked={props.autoplay}
          onChange={(e) => onChange({ autoplay: e.target.checked })}
          className="h-4 w-4 rounded border-neutral-300"
        />
        Putar otomatis setelah tombol &ldquo;Buka Undangan&rdquo; diklik
      </label>
    </div>
  )
}
