import { useCallback, useEffect, useRef, useState } from 'react'
import { Check, Disc3, Loader2, Pause, Play, Trash2, Upload, Volume2, X } from 'lucide-react'
import { useInvitation } from '@/components/InvitationContext'
import { PlanGem, PlanLockBanner } from '@/components/PlanGateNotice'
import { useSession } from '@/hooks/useSession'
import { deleteMyMedia, formatBytes, listMyMedia, uploadAudio, type R2MediaItem } from '@/lib/image'
import { MUSIC_PRESETS, normalizeMusicUrl, presetAllowed } from '@/lib/musicPresets'
import { getPlan } from '@/lib/plans'
import { useBuilder } from '@/stores/builderStore'
import type { PropsOf } from '@/types/sections'
import { FieldWrap, TextField } from './fields/Fields'

function pauseOtherAudios(current: HTMLAudioElement) {
  if (typeof document === 'undefined') return
  document.querySelectorAll('audio').forEach((el) => {
    if (el !== current && !el.paused) {
      el.pause()
    }
  })
}

export default function Music({ props }: { props: PropsOf<'music'> }) {
  const { opened, preview } = useInvitation()
  const audioRef = useRef<HTMLAudioElement>(null)
  const wasPlayingRef = useRef(false)
  const [playing, setPlaying] = useState(false)
  const resolvedUrl = normalizeMusicUrl(props.url)

  useEffect(() => {
    const audio = audioRef.current
    if (!audio || !resolvedUrl) return
    if (!preview && opened && props.autoplay) {
      audio
        .play()
        .then(() => setPlaying(true))
        .catch(() => setPlaying(false))
    }
  }, [opened, preview, props.autoplay, resolvedUrl])

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    if (!resolvedUrl) {
      audio.pause()
      setPlaying(false)
      wasPlayingRef.current = false
      return
    }
    if (wasPlayingRef.current) {
      audio
        .play()
        .then(() => setPlaying(true))
        .catch(() => setPlaying(false))
    }
  }, [resolvedUrl])

  useEffect(() => {
    const audio = audioRef.current
    return () => {
      audio?.pause()
    }
  }, [])

  if (!resolvedUrl) return null

  function togglePlay() {
    const audio = audioRef.current
    if (!audio) return
    if (!audio.paused) {
      audio.pause()
      setPlaying(false)
      wasPlayingRef.current = false
    } else {
      pauseOtherAudios(audio)
      audio
        .play()
        .then(() => {
          setPlaying(true)
          wasPlayingRef.current = true
        })
        .catch(() => {
          setPlaying(false)
          wasPlayingRef.current = false
        })
    }
  }

  return (
    <div className={preview ? 'inline-flex' : 'fixed right-5 bottom-5 z-40'}>
      <audio
        ref={audioRef}
        src={resolvedUrl}
        loop
        preload="metadata"
        onPlay={(e) => {
          pauseOtherAudios(e.currentTarget)
          setPlaying(true)
          wasPlayingRef.current = true
        }}
        onPause={() => {
          setPlaying(false)
          wasPlayingRef.current = false
        }}
        onEnded={() => {
          setPlaying(false)
          wasPlayingRef.current = false
        }}
      />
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
  const previewAudioRef = useRef<HTMLAudioElement>(null)

  const [uploading, setUploading] = useState(false)
  const [myAudios, setMyAudios] = useState<R2MediaItem[]>([])
  const [playingUrl, setPlayingUrl] = useState<string | null>(null)
  const [loadingUrl, setLoadingUrl] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const currentUrl = normalizeMusicUrl(props.url)
  const currentUserId = session?.user?.id ?? null

  const loadMyAudios = useCallback(async () => {
    if (!currentUserId) {
      setMyAudios([])
      return
    }
    try {
      const items = await listMyMedia('audio')
      setMyAudios(items)
    } catch {
      setMyAudios([])
    }
  }, [currentUserId])

  useEffect(() => {
    loadMyAudios()
  }, [loadMyAudios])

  useEffect(() => {
    const audio = previewAudioRef.current
    return () => {
      audio?.pause()
    }
  }, [])

  function playOrPauseTrack(targetUrl: string, targetTitle?: string) {
    const normalizedTarget = normalizeMusicUrl(targetUrl)
    if (!normalizedTarget) return
    setError(null)

    if (currentUrl !== normalizedTarget) {
      onChange(
        targetTitle !== undefined
          ? { url: normalizedTarget, title: targetTitle }
          : { url: normalizedTarget },
      )
    }

    const audio = previewAudioRef.current
    if (!audio) return

    if (playingUrl === normalizedTarget && !audio.paused) {
      audio.pause()
      setPlayingUrl(null)
      setLoadingUrl(null)
      return
    }

    pauseOtherAudios(audio)
    if (audio.getAttribute('src') !== normalizedTarget) {
      audio.src = normalizedTarget
      audio.load()
    }
    setLoadingUrl(normalizedTarget)
    audio
      .play()
      .then(() => {
        setPlayingUrl(normalizedTarget)
        setLoadingUrl(null)
      })
      .catch(() => {
        setPlayingUrl(null)
        setLoadingUrl(null)
        setError('Gagal memutar audio. Pastikan koneksi aktif atau URL audio valid.')
      })
  }

  function selectTrack(targetUrl: string, targetTitle: string) {
    const normalizedTarget = normalizeMusicUrl(targetUrl)
    setError(null)
    onChange({ url: normalizedTarget, title: targetTitle })
    const audio = previewAudioRef.current
    if (audio && !audio.paused && playingUrl && playingUrl !== normalizedTarget) {
      audio.src = normalizedTarget
      audio.load()
      setLoadingUrl(normalizedTarget)
      audio
        .play()
        .then(() => {
          setPlayingUrl(normalizedTarget)
          setLoadingUrl(null)
        })
        .catch(() => {
          setPlayingUrl(null)
          setLoadingUrl(null)
        })
    }
  }

  function clearMusic() {
    const audio = previewAudioRef.current
    if (audio) {
      audio.pause()
    }
    setPlayingUrl(null)
    setLoadingUrl(null)
    setError(null)
    onChange({ url: '' })
  }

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
      const nextTitle = file.name.replace(/\.(mp3|m4a|ogg|wav)$/i, '')
      onChange({ url, title: nextTitle })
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
      if (currentUrl === item.url) clearMusic()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus musik')
    }
  }

  return (
    <div className="space-y-4">
      {!entitlement.presetMusic && (
        <PlanLockBanner required="silver" featureName="Musik Latar Undangan" />
      )}

      {/* Pemutar Preview Musik Aktif */}
      <div className={currentUrl ? 'space-y-2 rounded-xl border border-neutral-200 bg-neutral-50 p-3' : 'hidden'}>
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2 text-xs font-semibold text-neutral-800">
            <Volume2 size={14} className="shrink-0 text-emerald-600" />
            <span className="truncate">{props.title || 'Musik Latar Aktif'}</span>
          </div>
          <button
            type="button"
            onClick={clearMusic}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-red-200 bg-white px-2 py-1 text-[11px] font-medium text-red-600 hover:bg-red-50"
          >
            <X size={12} /> Lepas
          </button>
        </div>
        <audio
          ref={previewAudioRef}
          src={currentUrl || undefined}
          controls
          preload="metadata"
          className="h-9 w-full"
          onPlay={(e) => {
            pauseOtherAudios(e.currentTarget)
            setPlayingUrl(currentUrl || e.currentTarget.currentSrc)
            setLoadingUrl(null)
          }}
          onPause={() => {
            setPlayingUrl(null)
            setLoadingUrl(null)
          }}
          onEnded={() => {
            setPlayingUrl(null)
            setLoadingUrl(null)
          }}
        />
      </div>

      {/* Pilihan Musik Preset (Silver: 2 lagu pertama, Gold+: semua lagu) */}
      <FieldWrap label="Pilih Musik Preset Bawaan">
        <div className="grid grid-cols-1 gap-1.5">
          {MUSIC_PRESETS.map((preset) => {
            const active = currentUrl === preset.url
            const isPlaying = playingUrl === preset.url
            const isLoading = loadingUrl === preset.url
            const needsUpgrade = !presetAllowed(preset, entitlement.code)

            return (
              <div
                key={preset.id}
                className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-xs transition ${
                  active
                    ? 'border-neutral-900 bg-neutral-900 text-white'
                    : 'border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50'
                }`}
              >
                <button
                  type="button"
                  onClick={() => playOrPauseTrack(preset.url, preset.title)}
                  aria-label={isPlaying ? `Jeda ${preset.title}` : `Putar ${preset.title}`}
                  title={isPlaying ? 'Jeda preview' : 'Putar preview'}
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition ${
                    active
                      ? 'bg-white/15 text-white hover:bg-white/25'
                      : 'bg-neutral-100 text-neutral-700 hover:bg-emerald-500/15 hover:text-emerald-700'
                  }`}
                >
                  {isLoading ? (
                    <Loader2 size={13} className="animate-spin" />
                  ) : isPlaying ? (
                    <Pause size={13} />
                  ) : (
                    <Play size={13} className="translate-x-[0.5px]" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => selectTrack(preset.url, preset.title)}
                  className="flex min-w-0 flex-1 items-center justify-between gap-2 text-left"
                >
                  <span className="min-w-0 truncate">
                    <span className="font-medium">{preset.title}</span>
                    <span className={`ml-1.5 text-[10px] ${active ? 'text-neutral-300' : 'text-neutral-400'}`}>
                      · {preset.mood}
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-1.5">
                    {needsUpgrade && <PlanGem required={preset.minPlan} size={14} />}
                    {active && <Check size={13} className="shrink-0" />}
                  </span>
                </button>
              </div>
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

      {/* Custom Upload MP3 (Platinum) */}
      <div className="space-y-2 rounded-xl border border-neutral-200 p-3">
        {!entitlement.customMusic && (
          <PlanLockBanner required="platinum" featureName="Upload Custom Musik MP3 Sendiri" />
        )}
        <FieldWrap label="Upload Custom MP3 / URL Sendiri">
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
                disabled={uploading}
                onClick={() => inputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-50 disabled:opacity-45"
              >
                {uploading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                {uploading ? 'Mengunggah…' : 'Upload Musik'}
              </button>
            </div>

            {myAudios.length > 0 && (
              <div className="space-y-1 rounded-lg bg-neutral-50 p-2">
                <p className="text-[10px] font-semibold text-neutral-500">
                  Musik Unggahan Akun Saya ({myAudios.length})
                </p>
                {myAudios.map((aud) => {
                  const active = currentUrl === aud.url
                  const isPlaying = playingUrl === aud.url
                  const cleanName = aud.name.replace(/\.(mp3|m4a|ogg|wav)$/i, '')
                  return (
                    <div
                      key={aud.key}
                      className={`flex items-center justify-between gap-2 rounded-md px-2 py-1.5 text-xs ${
                        active ? 'bg-neutral-900 text-white' : 'bg-white text-neutral-700'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => playOrPauseTrack(aud.url, cleanName)}
                        aria-label={isPlaying ? `Jeda ${aud.name}` : `Putar ${aud.name}`}
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                          active ? 'bg-white/15 text-white' : 'bg-neutral-100 text-neutral-700'
                        }`}
                      >
                        {isPlaying ? <Pause size={11} /> : <Play size={11} className="translate-x-[0.5px]" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => selectTrack(aud.url, cleanName)}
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
              value={props.url}
              onChange={(e) => onChange({ url: e.target.value })}
              placeholder="atau tempel URL MP3"
              className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-xs focus:border-neutral-900 focus:outline-none"
            />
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
