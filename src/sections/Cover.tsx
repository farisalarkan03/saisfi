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
  const isFullbleedPhoto = hasPhoto && variant === 'fullbleed'
  const [curtainGone, setCurtainGone] = useState(opened)

  useEffect(() => {
    if (!opened) return
    const timer = setTimeout(() => setCurtainGone(true), 1400)
    return () => clearTimeout(timer)
  }, [opened])

  const names = splitCoupleNames(props.title)
  const dateParts = getDateParts(props.date)

  // Gerbang Cover Pembuka: foto tampil rapi dalam bingkai Arch (atau layar penuh bawah pada fullbleed)
  // sehingga wajah pasangan tidak pernah ketutup teks & kontras teks 100% tajam
  const coverGateContent = (
    <div
      className={`relative z-[3] flex w-full max-w-[330px] flex-col items-center px-3 text-center ${
        isFullbleedPhoto ? 'text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)]' : ''
      }`}
    >
      {hasPhoto && !isFullbleedPhoto ? (
        <div
          className="mb-4 h-40 w-32 overflow-hidden rounded-t-full p-1 shadow-sm"
          style={{
            backgroundColor: 'var(--c-surface)',
            border: '1px solid color-mix(in srgb, var(--c-primary) 28%, transparent)',
          }}
        >
          <img
            src={props.photoUrl}
            alt={props.title}
            className="h-full w-full rounded-t-full object-cover object-top"
          />
        </div>
      ) : (
        <MonogramCrest
          title={props.title}
          color={isFullbleedPhoto ? '#F8EFE2' : 'var(--c-primary)'}
          accent={isFullbleedPhoto ? 'rgba(255,255,255,0.65)' : 'var(--c-secondary)'}
          className="mb-3 w-16"
        />
      )}

      {props.subtitle && (
        <p
          className="inv-sc text-[10px] tracking-[0.24em]"
          style={{ color: isFullbleedPhoto ? 'rgba(255,255,255,0.9)' : 'var(--c-text)' }}
        >
          {props.subtitle}
        </p>
      )}

      {names ? (
        <div className="my-3 w-full space-y-1">
          <h1
            className="inv-heading py-0.5 text-4xl leading-[1.2] sm:text-[42px]"
            style={{ color: isFullbleedPhoto ? '#FFFFFF' : 'var(--c-primary)' }}
          >
            {names[0]}
          </h1>
          <div className="flex items-center justify-center gap-3 text-xs italic opacity-80">
            <span
              className="h-px w-12 opacity-45"
              style={{ backgroundColor: isFullbleedPhoto ? '#FFFFFF' : 'var(--c-primary)' }}
            />
            <span>dan</span>
            <span
              className="h-px w-12 opacity-45"
              style={{ backgroundColor: isFullbleedPhoto ? '#FFFFFF' : 'var(--c-primary)' }}
            />
          </div>
          <h1
            className="inv-heading py-0.5 text-4xl leading-[1.2] sm:text-[42px]"
            style={{ color: isFullbleedPhoto ? '#FFFFFF' : 'var(--c-primary)' }}
          >
            {names[1]}
          </h1>
        </div>
      ) : (
        <h1
          className="inv-heading my-3 py-0.5 text-4xl leading-[1.2] sm:text-[42px]"
          style={{ color: isFullbleedPhoto ? '#FFFFFF' : 'var(--c-primary)' }}
        >
          {props.title}
        </h1>
      )}

      <p className="inv-sc text-[10px] opacity-85">{formatFullDate(props.date)}</p>

      {guestName && (
        <div
          className="mt-4 w-full rounded-xl px-4 py-2.5 backdrop-blur-sm"
          style={
            isFullbleedPhoto
              ? {
                  backgroundColor: 'rgba(15, 12, 14, 0.58)',
                  border: '1px solid rgba(255, 255, 255, 0.28)',
                  color: '#FFFFFF',
                }
              : {
                  backgroundColor: 'var(--c-surface)',
                  color: 'var(--c-text)',
                  border: '1px solid color-mix(in srgb, var(--c-primary) 24%, transparent)',
                }
          }
        >
          <p className="inv-sc text-[9px] opacity-75">Kepada Yth.</p>
          <p className="mt-0.5 truncate text-base font-semibold">{guestName}</p>
        </div>
      )}

      {!preview && (
        <button
          type="button"
          onClick={open}
          className="inv-btn mt-5 inline-flex items-center gap-2 px-6 py-3 text-[11px] font-semibold tracking-[0.18em] uppercase shadow-md"
        >
          <MailOpen size={14} />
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
          className={`inv-cover-curtain fixed inset-0 z-50 mx-auto flex max-w-[480px] flex-col items-center overflow-y-auto px-6 pt-24 pb-24 ${
            isFullbleedPhoto ? 'justify-end' : 'justify-center'
          } ${opened ? 'is-open' : ''}`}
          style={
            isFullbleedPhoto
              ? {
                  backgroundImage: `linear-gradient(to top, rgba(12,10,12,0.92) 0%, rgba(12,10,12,0.68) 45%, rgba(12,10,12,0.12) 78%, rgba(12,10,12,0.25) 100%), url(${props.photoUrl})`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center 20%',
                }
              : {
                  backgroundColor: 'var(--c-background, #F4EFE4)',
                  color: 'var(--c-text)',
                  boxShadow: '0 12px 40px rgba(0,0,0,0.18)',
                }
          }
          data-variant={variant}
        >
          {!isFullbleedPhoto && (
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
        className={`relative flex min-h-[680px] flex-col items-center overflow-hidden px-7 text-center ${
          isFullbleedPhoto ? 'justify-end pt-48 pb-14 text-white' : 'justify-center pt-28 pb-28'
        }`}
        style={
          isFullbleedPhoto
            ? {
                backgroundImage: `linear-gradient(to top, rgba(12,10,12,0.92) 0%, rgba(12,10,12,0.72) 44%, rgba(12,10,12,0.10) 76%, rgba(12,10,12,0.22) 100%), url(${props.photoUrl})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center 20%',
                color: '#FFFFFF',
              }
            : undefined
        }
        data-variant={variant}
      >
        {/* Inner hairline frame */}
        <i
          aria-hidden="true"
          className="pointer-events-none absolute inset-3.5 z-[2] border"
          style={{
            borderColor: isFullbleedPhoto
              ? 'rgba(248, 239, 226, 0.35)'
              : 'color-mix(in srgb, var(--c-primary) 28%, transparent)',
          }}
        />

        {!isFullbleedPhoto && (
          <>
            <CornerIllustration position="tl" />
            <CornerIllustration position="br" />
          </>
        )}

        <div
          className={`inv-fade-up relative z-[3] flex w-full max-w-[330px] flex-col items-center ${
            isFullbleedPhoto ? 'drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)]' : ''
          }`}
        >
          {/* Jika tanpa foto atau mode fullbleed, tampilkan Monogram; jika ada foto di center/split, tampilkan bingkai foto bersih */}
          {(!hasPhoto || isFullbleedPhoto) && (
            <MonogramCrest
              title={props.title}
              color={isFullbleedPhoto ? '#F8EFE2' : 'var(--c-primary)'}
              accent={isFullbleedPhoto ? 'rgba(255,255,255,0.65)' : 'var(--c-secondary)'}
              className="mb-3 w-16"
            />
          )}

          <p
            className="inv-arabic mb-1.5 text-xl leading-relaxed"
            style={{ color: isFullbleedPhoto ? '#F8EFE2' : 'var(--c-primary)' }}
          >
            بِسْمِ اللهِ الرَّحْمٰنِ الرَّحِيْمِ
          </p>

          <p className="inv-sc text-[10px] opacity-85">
            {props.subtitle || 'The Wedding of'}
          </p>

          {/* Foto terbingkai elegan: Arch Cameo untuk 'center', Portrait Frame untuk 'split' */}
          {hasPhoto && !isFullbleedPhoto && (
            <div
              className={`my-4 overflow-hidden p-1.5 shadow-sm ${
                variant === 'split' ? 'w-52' : 'w-44 rounded-t-full'
              }`}
              style={{
                backgroundColor: 'var(--c-surface)',
                border: '1px solid color-mix(in srgb, var(--c-primary) 26%, transparent)',
                borderRadius: variant === 'split' ? 'var(--radius)' : undefined,
              }}
            >
              <img
                src={props.photoUrl}
                alt={props.title}
                className={`aspect-[4/5] w-full object-cover object-top ${
                  variant === 'split' ? '' : 'rounded-t-full'
                }`}
                style={{ borderRadius: variant === 'split' ? 'calc(var(--radius) - 2px)' : undefined }}
              />
            </div>
          )}

          {names ? (
            <div className="my-3 w-full space-y-1">
              <h2
                className="inv-heading py-0.5 text-4xl leading-[1.2] sm:text-[44px]"
                style={{ color: isFullbleedPhoto ? '#FFFFFF' : 'var(--c-primary)' }}
              >
                {names[0]}
              </h2>
              <div className="flex items-center justify-center gap-3 text-xs italic opacity-80">
                <span className="h-px w-12 bg-current opacity-40" />
                <span>dan</span>
                <span className="h-px w-12 bg-current opacity-40" />
              </div>
              <h2
                className="inv-heading py-0.5 text-4xl leading-[1.2] sm:text-[44px]"
                style={{ color: isFullbleedPhoto ? '#FFFFFF' : 'var(--c-primary)' }}
              >
                {names[1]}
              </h2>
            </div>
          ) : (
            <h2
              className="inv-heading my-3 py-0.5 text-4xl leading-[1.2] sm:text-[44px]"
              style={{ color: isFullbleedPhoto ? '#FFFFFF' : 'var(--c-primary)' }}
            >
              {props.title}
            </h2>
          )}

          {/* Grid Tanggal 3 Kolom */}
          <div className="my-3 grid w-full max-w-[310px] grid-cols-[1fr_1.15fr_1fr] items-center">
            <div className="inv-sc px-1 text-[10px]">{dateParts.weekday}</div>
            <div
              className="border-x px-2 py-1"
              style={{
                borderColor: isFullbleedPhoto
                  ? 'rgba(248, 239, 226, 0.45)'
                  : 'color-mix(in srgb, var(--c-primary) 35%, transparent)',
              }}
            >
              <span className="inv-sc block text-[9px] opacity-85">{dateParts.month}</span>
              <b
                className="my-0.5 block text-3xl leading-none font-semibold"
                style={{ color: isFullbleedPhoto ? '#F8EFE2' : 'var(--c-primary)' }}
              >
                {dateParts.day}
              </b>
              <span className="inv-sc block text-[9px] opacity-85">{dateParts.year}</span>
            </div>
            <div className="inv-sc px-1 text-[10px] leading-snug">
              Akad
              <br />
              {dateParts.time}
            </div>
          </div>

          {guestName && preview && (
            <div
              className="mt-2.5 w-full max-w-[260px] rounded-xl px-4 py-2 text-xs backdrop-blur-sm"
              style={
                isFullbleedPhoto
                  ? {
                      backgroundColor: 'rgba(15, 12, 14, 0.58)',
                      color: '#FFFFFF',
                      border: '1px solid rgba(255, 255, 255, 0.25)',
                    }
                  : {
                      backgroundColor: 'var(--c-surface)',
                      color: 'var(--c-text)',
                      border: '1px solid color-mix(in srgb, var(--c-primary) 22%, transparent)',
                    }
              }
            >
              <span className="opacity-75">Kepada Yth. </span>
              <strong className="font-semibold">{guestName}</strong>
            </div>
          )}

          <span className="inv-bob mt-3 inline-block text-lg opacity-65" aria-hidden="true">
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
        hint="Gunakan '&' atau 'dan' agar tampil bertingkat (contoh: Angel & Anton)"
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
          { value: 'center', label: 'Arch Cameo (Klasik Botani)' },
          { value: 'split', label: 'Bingkai Potret (Editorial)' },
          { value: 'fullbleed', label: 'Layar Penuh Foto (Bawah)' },
        ]}
      />
      <ImageField label="Foto Sampul (opsional)" value={props.photoUrl} onChange={(photoUrl) => onChange({ photoUrl })} />
    </div>
  )
}
