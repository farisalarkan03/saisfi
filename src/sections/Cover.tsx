import { useEffect, useState } from 'react'
import { MailOpen } from 'lucide-react'
import { useInvitation } from '@/components/InvitationContext'
import {
  CornerIllustration,
  CoverDecorations,
  MonogramCrest,
} from '@/components/TemplateIllustrations'
import { styleOf } from '@/templates'
import type { PropsOf } from '@/types/sections'
import { DateField, SelectField, TextField } from './fields/Fields'
import { ImageField } from './fields/ImageField'

function formatFullDate(dateStr: string): string {
  const d = new Date(dateStr)
  if (Number.isNaN(d.getTime())) return dateStr
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  }).format(d)
}

function getDateParts(dateStr: string) {
  const d = new Date(dateStr)
  if (Number.isNaN(d.getTime())) {
    return { weekday: 'Hari', day: '01', month: 'Januari', year: '2027', time: '08.00 WIB' }
  }
  const weekday = new Intl.DateTimeFormat('id-ID', { weekday: 'long', timeZone: 'Asia/Jakarta' }).format(d)
  const day = new Intl.DateTimeFormat('id-ID', { day: 'numeric', timeZone: 'Asia/Jakarta' }).format(d)
  const month = new Intl.DateTimeFormat('id-ID', { month: 'long', timeZone: 'Asia/Jakarta' }).format(d)
  const year = new Intl.DateTimeFormat('id-ID', { year: 'numeric', timeZone: 'Asia/Jakarta' }).format(d)
  const time = new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Jakarta',
  }).format(d)
  return { weekday, day, month, year, time: `${time} WIB` }
}

function splitCoupleNames(title: string): [string, string] | null {
  const parts = title.split(/\s*(?:&|dan|\+)\s*/i).filter(Boolean)
  if (parts.length === 2) return [parts[0], parts[1]]
  return null
}

export default function Cover({ props }: { props: PropsOf<'cover'> }) {
  const { guestName, open, opened, preview, templateId } = useInvitation()
  const variant = props.variant ?? styleOf(templateId).variants.cover ?? 'center'
  const hasPhoto = Boolean(props.photoUrl)
  const [curtainGone, setCurtainGone] = useState(opened)

  useEffect(() => {
    if (!opened) return
    const timer = setTimeout(() => setCurtainGone(true), 1400)
    return () => clearTimeout(timer)
  }, [opened])

  const names = splitCoupleNames(props.title)
  const dateParts = getDateParts(props.date)

  const coverGateContent = (
    <div className="relative z-[3] flex w-full max-w-[360px] flex-col items-center px-4 text-center">
      <MonogramCrest title={props.title} className="mb-3 w-20" />
      {props.subtitle && (
        <p className="inv-sc opacity-85" style={{ color: 'var(--c-text)' }}>
          {props.subtitle}
        </p>
      )}
      <p className="mt-1 text-xs italic opacity-75">Kepada keluarga dan sahabat tercinta</p>

      {names ? (
        <div className="my-3 w-full">
          <h1 className="inv-heading text-5xl leading-tight" style={{ color: 'var(--c-primary)' }}>
            {names[0]}
          </h1>
          <div className="my-1 flex items-center justify-center gap-3 text-sm italic opacity-75">
            <span className="h-px w-14 opacity-40" style={{ backgroundColor: 'var(--c-primary)' }} />
            <span>dan</span>
            <span className="h-px w-14 opacity-40" style={{ backgroundColor: 'var(--c-primary)' }} />
          </div>
          <h1 className="inv-heading text-5xl leading-tight" style={{ color: 'var(--c-primary)' }}>
            {names[1]}
          </h1>
        </div>
      ) : (
        <h1 className="inv-heading my-4 text-5xl leading-tight" style={{ color: 'var(--c-primary)' }}>
          {props.title}
        </h1>
      )}

      <p className="inv-sc text-[11px] opacity-80">{formatFullDate(props.date)}</p>

      {guestName && (
        <div
          className="mt-5 w-full rounded-xl px-4 py-3 shadow-xs"
          style={{
            backgroundColor: hasPhoto ? 'rgba(0,0,0,0.35)' : 'var(--c-surface)',
            border: '1px solid color-mix(in srgb, var(--c-primary) 25%, transparent)',
          }}
        >
          <p className="inv-sc text-[10px] opacity-75">Kepada Yth.</p>
          <p className="mt-0.5 text-lg font-semibold italic">{guestName}</p>
        </div>
      )}

      {!preview && (
        <button
          type="button"
          onClick={open}
          className="inv-btn mt-6 inline-flex items-center gap-2 px-7 py-3 text-xs font-semibold tracking-[0.2em] uppercase shadow-md"
        >
          <MailOpen size={15} />
          Buka Undangan
        </button>
      )}
    </div>
  )

  return (
    <>
      {/* 1. GERBANG COVER SLIDE-UP (hanya tampil di halaman publik sebelum & saat dibuka) */}
      {!preview && !curtainGone && (
        <div
          className={`inv-cover-curtain fixed inset-0 z-50 mx-auto flex max-w-[480px] flex-col items-center justify-center overflow-hidden p-6 ${
            opened ? 'is-open' : ''
          } ${hasPhoto ? 'text-white' : ''}`}
          style={
            hasPhoto
              ? {
                  backgroundImage: `linear-gradient(rgba(0,0,0,0.48), rgba(0,0,0,0.62)), url(${props.photoUrl})`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                }
              : {
                  background:
                    'radial-gradient(ellipse at 50% 40%, #FAF6EC 0%, var(--c-background, #F4EFE4) 75%)',
                  boxShadow: '0 12px 40px rgba(0,0,0,0.18)',
                }
          }
          data-variant={variant}
        >
          {!hasPhoto && (
            <>
              <CornerIllustration position="tl" />
              <CornerIllustration position="br" />
              <CoverDecorations />
            </>
          )}
          <div className={`transition-opacity duration-500 ${opened ? 'opacity-0' : 'opacity-100'}`}>
            {coverGateContent}
          </div>
        </div>
      )}

      {/* 2. HERO SECTION (terlihat di preview builder & setelah tirai cover terbuka) */}
      <section
        className={`relative flex min-h-dvh flex-col items-center justify-center overflow-hidden px-6 py-16 text-center ${
          hasPhoto && variant === 'fullbleed' ? 'justify-end pb-14 text-white' : ''
        }`}
        style={
          hasPhoto && variant !== 'split'
            ? {
                backgroundImage:
                  variant === 'fullbleed'
                    ? `linear-gradient(to top, rgba(0,0,0,0.78) 12%, rgba(0,0,0,0.25) 65%, rgba(0,0,0,0.35)), url(${props.photoUrl})`
                    : `linear-gradient(rgba(0,0,0,0.45), rgba(0,0,0,0.58)), url(${props.photoUrl})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                color: '#ffffff',
              }
            : undefined
        }
        data-variant={variant}
      >
        {/* Inner hairline frame */}
        <i
          aria-hidden="true"
          className="pointer-events-none absolute inset-3.5 z-[2] border"
          style={{ borderColor: 'color-mix(in srgb, var(--c-primary) 35%, transparent)' }}
        />

        {(!hasPhoto || variant === 'split') && (
          <>
            <CornerIllustration position="tl" />
            <CornerIllustration position="br" />
          </>
        )}

        <div className="inv-fade-up relative z-[3] flex w-full max-w-[360px] flex-col items-center">
          <MonogramCrest title={props.title} className="mb-3 w-20" />

          <p className="inv-arabic mb-2 text-2xl" style={{ color: hasPhoto && variant !== 'split' ? '#fff' : 'var(--c-primary)' }}>
            بِسْمِ اللهِ الرَّحْمٰنِ الرَّحِيْمِ
          </p>

          <p className="inv-sc text-[11px] opacity-80">Bersama keluarga, kami mengundang Anda</p>
          <p className="text-sm italic opacity-75">ke acara pernikahan</p>

          {variant === 'split' && hasPhoto && (
            <div className="my-4 w-56 overflow-hidden border border-black/10 shadow-sm" style={{ borderRadius: 'var(--radius)' }}>
              <img src={props.photoUrl} alt={props.title} className="aspect-[4/5] w-full object-cover" />
            </div>
          )}

          {names ? (
            <div className="my-4">
              <h2
                className="inv-heading text-5xl leading-tight"
                style={{ color: hasPhoto && variant !== 'split' ? '#fff' : 'var(--c-primary)' }}
              >
                {names[0]}
              </h2>
              <div className="my-1 flex items-center justify-center gap-3 text-sm italic opacity-80">
                <span className="h-px w-14 bg-current opacity-40" />
                <span>dan</span>
                <span className="h-px w-14 bg-current opacity-40" />
              </div>
              <h2
                className="inv-heading text-5xl leading-tight"
                style={{ color: hasPhoto && variant !== 'split' ? '#fff' : 'var(--c-primary)' }}
              >
                {names[1]}
              </h2>
            </div>
          ) : (
            <h2
              className="inv-heading my-4 text-5xl leading-tight"
              style={{ color: hasPhoto && variant !== 'split' ? '#fff' : 'var(--c-primary)' }}
            >
              {props.title}
            </h2>
          )}

          {/* Grid Tanggal 3 Kolom (gaya Rizka & Aal) */}
          <div className="my-4 grid w-full max-w-[340px] grid-cols-[1fr_1.15fr_1fr] items-center">
            <div className="inv-sc px-1 text-[11px]">{dateParts.weekday}</div>
            <div
              className="border-x px-2 py-1"
              style={{ borderColor: 'color-mix(in srgb, var(--c-primary) 38%, transparent)' }}
            >
              <span className="inv-sc block text-[10px]">{dateParts.month}</span>
              <b className="block text-4xl leading-none font-medium">{dateParts.day}</b>
              <span className="inv-sc block text-[10px]">{dateParts.year}</span>
            </div>
            <div className="inv-sc px-1 text-[11px]">
              Akad
              <br />
              {dateParts.time}
            </div>
          </div>

          {guestName && preview && (
            <div
              className="mt-3 rounded-xl px-4 py-2 text-xs"
              style={{
                backgroundColor: 'var(--c-surface)',
                color: 'var(--c-text)',
                border: '1px solid color-mix(in srgb, var(--c-primary) 22%, transparent)',
              }}
            >
              <span className="opacity-70">Kepada Yth. </span>
              <strong>{guestName}</strong>
            </div>
          )}

          <span className="inv-bob mt-4 inline-block text-xl opacity-70" aria-hidden="true">
            ⌄
          </span>
        </div>
      </section>
    </>
  )
}

export function CoverEditor({
  props,
  onChange,
}: {
  props: PropsOf<'cover'>
  onChange: (patch: Partial<PropsOf<'cover'>>) => void
}) {
  return (
    <div className="space-y-4">
      <TextField label="Subjudul" value={props.subtitle} onChange={(subtitle) => onChange({ subtitle })} />
      <TextField
        label="Judul / Nama Pasangan"
        value={props.title}
        onChange={(title) => onChange({ title })}
        hint="Gunakan '&' atau 'dan' agar tampil bertingkat (contoh: Rizka & Aal)"
      />
      <DateField
        label="Tanggal Acara"
        mode="datetime"
        value={props.date}
        onChange={(date) => onChange({ date })}
      />
      <SelectField
        label="Varian Tampilan"
        value={props.variant}
        onChange={(variant) => onChange({ variant })}
        options={[
          { value: 'center', label: 'Tengah (Klasik Botani)' },
          { value: 'split', label: 'Bingkai Foto (Split)' },
          { value: 'fullbleed', label: 'Layar Penuh (Bawah)' },
        ]}
      />
      <ImageField label="Foto Sampul (opsional)" value={props.photoUrl} onChange={(photoUrl) => onChange({ photoUrl })} />
    </div>
  )
}
