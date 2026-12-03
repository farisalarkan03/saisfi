import { useEffect, useState, type CSSProperties, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowUpRight,
  Award,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Heart,
  Loader2,
  MapPin,
  MessageCircle,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  Zap,
} from 'lucide-react'
import { isSafeHttpOrRelativeUrl, safeYouTubeEmbedUrl } from '@/lib/safeUrl'
import { supabase } from '@/lib/supabase'
import { resolveResponsive, type BuilderWidget, type DeviceMode } from '../types'
import TemplateWidgetsView from './TemplateWidgetsView'

interface FormFieldItem {
  id: string
  type: 'text' | 'email' | 'tel' | 'textarea' | 'select' | 'checkbox' | 'radio'
  label: string
  placeholder?: string
  options?: string
  required?: boolean
}

function safeHref(raw: unknown): string {
  const s = String(raw ?? '').trim()
  if (!s) return '#'
  if (s.startsWith('#')) return s
  if (isSafeHttpOrRelativeUrl(s)) return s
  return '#'
}

function renderSmallIcon(name: string, size = 24) {
  switch (name) {
    case 'heart':
      return <Heart size={size} className="fill-current" />
    case 'check':
      return <CheckCircle2 size={size} />
    case 'shield':
      return <ShieldCheck size={size} />
    case 'zap':
      return <Zap size={size} />
    case 'award':
      return <Award size={size} />
    case 'star':
      return <Star size={size} className="fill-current" />
    default:
      return <Sparkles size={size} />
  }
}

export default function WidgetView({
  widget,
  device = 'desktop',
  pageSlug,
  previewMode = false,
}: {
  widget: BuilderWidget
  device?: DeviceMode
  pageSlug?: string
  previewMode?: boolean
}) {
  const [hovered, setHovered] = useState(false)
  const [openAccIdx, setOpenAccIdx] = useState<number | null>(0)
  const [activeTabIdx, setActiveTabIdx] = useState(0)
  const [nowTick, setNowTick] = useState(() => Date.now())

  // Form state
  const [formValues, setFormValues] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)
  const [formDone, setFormDone] = useState<string | null>(null)
  const [formErr, setFormErr] = useState<string | null>(null)

  useEffect(() => {
    if (widget.type !== 'countdown') return
    const timer = setInterval(() => setNowTick(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [widget.type])

  if (widget.hidden) return null
  if (widget.advanced.hideOn?.[device]) return null

  const { props, style, advanced } = widget
  const align = resolveResponsive(style.textAlign, device, 'left')
  const fontSize = style.fontSize ? resolveResponsive(style.fontSize, device, 16) : undefined
  const padY = resolveResponsive(advanced.paddingY, device, 0)
  const padX = resolveResponsive(advanced.paddingX, device, 0)
  const mt = resolveResponsive(advanced.marginTop, device, 0)
  const mb = resolveResponsive(advanced.marginBottom, device, 0)

  const wrapperStyle: CSSProperties = {
    color: hovered && style.hoverTextColor ? style.hoverTextColor : style.textColor,
    backgroundColor: hovered && style.hoverBgColor ? style.hoverBgColor : style.bgColor,
    fontFamily: style.fontFamily,
    fontWeight: style.fontWeight,
    textAlign: align,
    borderRadius: style.borderRadius,
    borderWidth: style.borderWidth ? `${style.borderWidth}px` : undefined,
    borderStyle: style.borderWidth ? 'solid' : undefined,
    borderColor: style.borderColor,
    boxShadow: style.shadow,
    opacity: typeof style.opacity === 'number' ? style.opacity : undefined,
    paddingTop: padY ? `${padY}px` : undefined,
    paddingBottom: padY ? `${padY}px` : undefined,
    paddingLeft: padX ? `${padX}px` : undefined,
    paddingRight: padX ? `${padX}px` : undefined,
    marginTop: mt ? `${mt}px` : undefined,
    marginBottom: mb ? `${mb}px` : undefined,
    transition: 'background-color 0.2s ease, color 0.2s ease, transform 0.2s ease',
  }

  const animClass =
    advanced.animation === 'fade-up'
      ? 'inv-fade-up'
      : advanced.animation === 'zoom-in'
        ? 'transition-transform duration-500'
        : ''

  const p = props as Record<string, any>

  async function handleFormSubmit(e: FormEvent) {
    e.preventDefault()
    if (previewMode) {
      setFormDone(String(p.successMessage || 'Mode pratinjau: form valid & siap menerima kiriman setelah halaman di-Publish.'))
      return
    }
    setSubmitting(true)
    setFormErr(null)
    try {
      if (p.saveToDatabase !== false && pageSlug) {
        const { error } = await supabase.rpc('submit_builder_form', {
          p_page_slug: pageSlug,
          p_widget_id: widget.id,
          p_form_name: String(p.formName || widget.name || 'Form Kontak'),
          p_payload: formValues,
        })
        if (error) throw new Error(error.message)
      }

      const summaryLines = Object.entries(formValues)
        .filter(([, v]) => String(v).trim() !== '')
        .map(([k, v]) => `• ${k}: ${v}`)
        .join('\n')

      const waPhone = String(p.whatsappNumber || '').replace(/[^0-9]/g, '')
      if (waPhone.length >= 9) {
        const normPhone = waPhone.startsWith('0') ? `62${waPhone.slice(1)}` : waPhone
        const msg = encodeURIComponent(`*${p.formName || 'Pendaftaran Baru'}*\n${summaryLines}`)
        window.open(`https://wa.me/${normPhone}?text=${msg}`, '_blank', 'noopener,noreferrer')
      } else if (p.emailTo && String(p.emailTo).includes('@')) {
        const subj = encodeURIComponent(String(p.formName || 'Form Baru'))
        const body = encodeURIComponent(summaryLines)
        window.location.href = `mailto:${String(p.emailTo).trim()}?subject=${subj}&body=${body}`
      }

      setFormDone(String(p.successMessage || 'Terima kasih! Data Anda telah terkirim.'))
      setFormValues({})
    } catch (err) {
      setFormErr(err instanceof Error ? err.message : 'Gagal mengirim form')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      id={advanced.htmlId || undefined}
      className={`${animClass} ${advanced.cssClass || ''}`.trim() || undefined}
      style={wrapperStyle}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* 1. HEADING */}
      {widget.type === 'heading' && (() => {
        const Tag = (['h1', 'h2', 'h3', 'h4', 'h5', 'h6'].includes(p.tag) ? p.tag : 'h2') as
          | 'h1'
          | 'h2'
          | 'h3'
          | 'h4'
          | 'h5'
          | 'h6'
        const rawText = String(p.text || '')
        const hl = String(p.highlightWord || '').trim()
        const idx = hl ? rawText.toLowerCase().indexOf(hl.toLowerCase()) : -1
        return (
          <Tag
            className="leading-[1.14] tracking-tight whitespace-pre-line"
            style={{ fontSize: fontSize ? `${fontSize}px` : undefined }}
          >
            {idx >= 0 ? (
              <>
                {rawText.slice(0, idx)}
                <span
                  className="italic font-normal"
                  style={{ fontFamily: 'var(--pb-font-serif)' }}
                >
                  {rawText.slice(idx, idx + hl.length)}
                </span>
                {rawText.slice(idx + hl.length)}
              </>
            ) : (
              rawText
            )}
          </Tag>
        )
      })()}

      {/* 2. TEXT */}
      {widget.type === 'text' && (
        <p
          className="leading-relaxed whitespace-pre-line"
          style={{ fontSize: fontSize ? `${fontSize}px` : undefined }}
        >
          {p.floatAvatarUrl && isSafeHttpOrRelativeUrl(String(p.floatAvatarUrl)) && (
            <img
              src={String(p.floatAvatarUrl)}
              alt={String(p.floatAvatarAlt || 'Avatar')}
              loading="lazy"
              className="float-right mb-1.5 ml-3 h-12 w-12 rounded-full border border-[#E5E3DC] bg-[#EAE7DF] object-cover"
            />
          )}
          {String(p.text || '')}
        </p>
      )}

      {/* 3. IMAGE */}
      {widget.type === 'image' && (() => {
        const src = isSafeHttpOrRelativeUrl(String(p.src || '')) ? String(p.src || '') : '/images/couple-ivory.jpg'
        const aspectCls =
          p.aspect === '16:9'
            ? 'aspect-video object-cover'
            : p.aspect === '1:1'
              ? 'aspect-square object-cover'
              : p.aspect === '4:5'
                ? 'aspect-[4/5] object-cover'
                : 'object-cover'
        const imgEl = (
          <img
            src={src}
            alt={String(p.alt || 'Gambar')}
            loading="lazy"
            className={`w-full ${aspectCls}`}
            style={{ borderRadius: style.borderRadius || '20px' }}
          />
        )
        return (
          <figure>
            {p.linkUrl ? (
              <a href={safeHref(p.linkUrl)} target="_blank" rel="noopener noreferrer">
                {imgEl}
              </a>
            ) : (
              imgEl
            )}
            {p.caption && <figcaption className="mt-2 text-xs text-neutral-500">{String(p.caption)}</figcaption>}
          </figure>
        )
      })()}

      {/* 4. BUTTON */}
      {widget.type === 'button' && (() => {
        const variantCls =
          p.variant === 'dev-dark'
            ? 'bg-[#18181B] text-white hover:bg-neutral-800'
            : p.variant === 'dark'
              ? 'bg-[#111315] text-white hover:bg-neutral-800'
              : p.variant === 'blue'
                ? 'bg-gradient-to-r from-[#1E7AD2] to-[#3DA2EC] text-white hover:brightness-105'
                : p.variant === 'outline'
                  ? 'border-2 border-[#111315] bg-transparent text-[#111315] hover:bg-[#111315] hover:text-white'
                  : 'bg-[#D9F95F] text-[#111315] hover:brightness-95'
        return (
          <div style={{ textAlign: align }}>
            <a
              href={previewMode ? undefined : safeHref(p.href)}
              onClick={previewMode ? (e) => e.preventDefault() : undefined}
              target={p.newTab ? '_blank' : undefined}
              rel={p.newTab ? 'noopener noreferrer' : undefined}
              className={`inline-flex items-center justify-center gap-2 px-6 py-3 text-xs font-bold shadow-xs transition sm:text-sm ${
                p.fullWidth ? 'w-full' : ''
              } ${variantCls}`}
              style={{ borderRadius: style.borderRadius || '9999px' }}
            >
              {p.icon === 'mail' && (
                <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4 shrink-0 stroke-current" strokeWidth="1.7">
                  <rect x="2.5" y="4.5" width="15" height="11" rx="2" />
                  <path d="M3 5.5l7 5 7-5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
              <span>{String(p.label || 'Klik di Sini')}</span>
              {!p.hideArrow && <ArrowUpRight size={15} />}
            </a>
          </div>
        )
      })()}

      {/* 5. ICON */}
      {widget.type === 'icon' && (
        <div style={{ textAlign: align }}>
          <span
            className="inline-flex items-center justify-center rounded-2xl p-3.5 text-[#111315] shadow-2xs"
            style={{ backgroundColor: String(p.badgeBg || 'var(--pb-accent)') }}
          >
            {renderSmallIcon(String(p.iconName || 'sparkles'), Number(p.size) || 26)}
          </span>
        </div>
      )}

      {/* 6. DIVIDER */}
      {widget.type === 'divider' && (
        <hr
          className="my-2 w-full border-0"
          style={{
            borderTopWidth: `${Number(p.thickness) || 1}px`,
            borderTopStyle: (p.lineStyle as 'solid' | 'dashed' | 'dotted') || 'solid',
            borderTopColor: String(p.color || '#E5E7EB'),
          }}
        />
      )}

      {/* 7. SPACER */}
      {widget.type === 'spacer' && <div style={{ height: `${Math.max(8, Number(p.height) || 32)}px` }} />}

      {/* 8. VIDEO */}
      {widget.type === 'video' && (() => {
        const rawUrl = String(p.url || '')
        const yt = safeYouTubeEmbedUrl(rawUrl)
        const isMp4 = isSafeHttpOrRelativeUrl(rawUrl) && /\.(mp4|webm)(\?.*)?$/i.test(rawUrl)
        return (
          <div className="overflow-hidden" style={{ borderRadius: style.borderRadius || '24px' }}>
            {yt ? (
              <iframe
                src={yt}
                title={String(p.caption || 'Video')}
                className="aspect-video w-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                loading="lazy"
              />
            ) : isMp4 ? (
              <video src={rawUrl} controls className="aspect-video w-full bg-black" />
            ) : (
              <div className="flex aspect-video items-center justify-center rounded-2xl bg-[#F6F8FB] p-6 text-xs text-neutral-500">
                Tempel URL YouTube atau file video .mp4 di panel pengaturan kanan.
              </div>
            )}
            {p.caption && <p className="mt-2 text-xs text-neutral-500">{String(p.caption)}</p>}
          </div>
        )
      })()}

      {/* 9. ICON LIST */}
      {widget.type === 'icon-list' && (
        <ul className="space-y-2.5 text-left">
          {(Array.isArray(p.items) ? p.items : []).map((it: string, i: number) => (
            <li key={i} className="flex items-start gap-2.5 text-sm text-[#111315]">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#D9F95F] text-[#111315]">
                <Check size={12} strokeWidth={3} />
              </span>
              <span className="leading-relaxed">{it}</span>
            </li>
          ))}
        </ul>
      )}

      {/* 10. ICON BOX */}
      {widget.type === 'icon-box' && (
        <div className="p-6 text-left">
          <div className="flex items-center justify-between gap-2">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#D9F95F] text-[#111315]">
              <Sparkles size={18} />
            </span>
            {p.badge && (
              <span className="rounded-full bg-[#EEF6FE] px-2.5 py-0.5 text-[10px] font-bold text-[#1E7AD2]">
                {String(p.badge)}
              </span>
            )}
          </div>
          <h3 className="mt-4 text-base font-bold text-[#111315]">{String(p.title || '')}</h3>
          <p className="mt-1.5 text-xs leading-relaxed text-neutral-500">{String(p.description || '')}</p>
        </div>
      )}

      {/* 11. CARD */}
      {widget.type === 'card' && (
        p.variant === 'dev-project' ? (
          <div className="overflow-hidden rounded-2xl border border-[#E6E4DD] bg-[#FBFBF9] text-left shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
            {p.imageUrl && isSafeHttpOrRelativeUrl(String(p.imageUrl)) && (
              <img
                src={String(p.imageUrl)}
                alt={String(p.title || 'Project')}
                loading="lazy"
                className="aspect-[3/2] w-full border-b border-[#EAE8E1] object-cover"
              />
            )}
            <div className="space-y-2.5 p-4">
              <h3 className="text-[13px] font-extrabold tracking-wide text-[#18181B] uppercase">
                {String(p.title || '')}
              </h3>
              {(p.tag || p.description) && (
                <div>
                  <span className="inline-block rounded-md bg-[#F0EEE8] px-2.5 py-1 text-[11px] font-medium text-[#52524E]">
                    {String(p.tag || p.description || '')}
                  </span>
                </div>
              )}
              {p.buttonLabel && (
                <div className="pt-1">
                  <a
                    href={previewMode ? undefined : safeHref(p.buttonHref)}
                    onClick={previewMode ? (e) => e.preventDefault() : undefined}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#18181B] transition hover:opacity-70"
                  >
                    {String(p.buttonLabel)} <ArrowUpRight size={13} />
                  </a>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="overflow-hidden p-4 text-left">
            {p.imageUrl && isSafeHttpOrRelativeUrl(String(p.imageUrl)) && (
              <img
                src={String(p.imageUrl)}
                alt={String(p.title || 'Kartu')}
                loading="lazy"
                className="aspect-[16/10] w-full rounded-2xl object-cover"
              />
            )}
            <div className="mt-4 space-y-2 px-1 pb-1">
              {p.tag && (
                <span className="inline-block rounded-full bg-[#D9F95F] px-2.5 py-0.5 text-[10px] font-bold text-[#111315]">
                  {String(p.tag)}
                </span>
              )}
              <h3 className="text-base font-bold text-[#111315]">{String(p.title || '')}</h3>
              <p className="text-xs leading-relaxed text-neutral-500">{String(p.description || '')}</p>
              {p.buttonLabel && (
                <a
                  href={previewMode ? undefined : safeHref(p.buttonHref)}
                  onClick={previewMode ? (e) => e.preventDefault() : undefined}
                  className="inline-flex items-center gap-1 pt-1 text-xs font-bold text-[#1E7AD2] hover:underline"
                >
                  {String(p.buttonLabel)} <ArrowUpRight size={13} />
                </a>
              )}
            </div>
          </div>
        )
      )}

      {/* 12. TESTIMONIAL */}
      {widget.type === 'testimonial' && (
        <div className="p-6 text-left">
          <div className="flex items-center gap-1 text-amber-400">
            {Array.from({ length: Math.min(5, Math.max(1, Number(p.stars) || 5)) }).map((_, i) => (
              <Star key={i} size={14} className="fill-current" />
            ))}
          </div>
          <p className="mt-3 text-sm leading-relaxed text-[#111315]">&ldquo;{String(p.quote || '')}&rdquo;</p>
          <div className="mt-4 flex items-center gap-3">
            {p.avatarUrl && isSafeHttpOrRelativeUrl(String(p.avatarUrl)) && (
              <img
                src={String(p.avatarUrl)}
                alt={String(p.author || 'Klien')}
                className="h-10 w-10 rounded-full object-cover object-top"
              />
            )}
            <div>
              <p className="text-xs font-bold text-[#111315]">{String(p.author || '')}</p>
              <p className="text-[11px] text-neutral-500">{String(p.role || '')}</p>
            </div>
          </div>
        </div>
      )}

      {/* 13. COUNTDOWN */}
      {widget.type === 'countdown' && (() => {
        const target = new Date(String(p.targetDate || '')).getTime()
        const diff = Number.isNaN(target) ? 0 : Math.max(0, target - nowTick)
        const boxes = [
          { l: 'Hari', v: Math.floor(diff / 86400000) },
          { l: 'Jam', v: Math.floor((diff / 3600000) % 24) },
          { l: 'Menit', v: Math.floor((diff / 60000) % 60) },
          { l: 'Detik', v: Math.floor((diff / 1000) % 60) },
        ]
        return (
          <div className="rounded-3xl bg-[#111315] p-6 text-center text-white">
            {p.label && (
              <p className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold text-[#D9F95F]">
                <Clock size={12} /> {String(p.label)}
              </p>
            )}
            <div className="grid grid-cols-4 gap-2.5">
              {boxes.map((b) => (
                <div key={b.l} className="rounded-2xl bg-white/[0.07] py-3">
                  <span className="block text-2xl font-extrabold tabular-nums text-[#D9F95F] sm:text-3xl">
                    {String(b.v).padStart(2, '0')}
                  </span>
                  <span className="mt-0.5 block text-[10px] tracking-wider text-white/70 uppercase">{b.l}</span>
                </div>
              ))}
            </div>
          </div>
        )
      })()}

      {/* 14. COUNTER */}
      {widget.type === 'counter' && (
        <div className="rounded-3xl border border-black/[0.04] bg-white p-6 shadow-[0_2px_14px_rgba(17,19,21,0.04)]">
          <p className="text-3xl font-extrabold tracking-tight text-[#1E7AD2] sm:text-4xl">{String(p.value || '100+')}</p>
          <p className="mt-1 text-sm font-bold text-[#111315]">{String(p.label || '')}</p>
          {p.subtext && <p className="mt-0.5 text-xs text-neutral-500">{String(p.subtext)}</p>}
        </div>
      )}

      {/* 15. PROGRESS */}
      {widget.type === 'progress' && (() => {
        const pct = Math.max(0, Math.min(100, Number(p.percentage) || 0))
        return (
          <div className="rounded-2xl bg-white p-4 shadow-[0_2px_14px_rgba(17,19,21,0.04)]">
            <div className="flex items-center justify-between text-xs font-bold text-[#111315]">
              <span>{String(p.label || 'Progres')}</span>
              <span className="text-[#1E7AD2]">{pct}%</span>
            </div>
            <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-neutral-200">
              <div className="h-full rounded-full bg-[#D9F95F] transition-all duration-500" style={{ width: `${pct}%` }} />
            </div>
          </div>
        )
      })()}

      {/* 16. RATING */}
      {widget.type === 'rating' && (
        <div className="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white px-4 py-2 text-xs shadow-2xs">
          <span className="flex items-center gap-0.5 text-amber-400">
            {Array.from({ length: 5 }).map((_, i) => (
              <Star key={i} size={13} className="fill-current" />
            ))}
          </span>
          <span className="font-semibold text-[#111315]">{String(p.reviewText || '4.9/5')}</span>
        </div>
      )}

      {/* 17. ACCORDION / FAQ */}
      {widget.type === 'accordion' && (
        <div className="space-y-2.5 text-left">
          {(Array.isArray(p.items) ? p.items : []).map((it: { q: string; a: string }, idx: number) => {
            const open = openAccIdx === idx
            return (
              <div key={idx} className="rounded-2xl border border-neutral-200/80 bg-[#F6F8FB] px-5 py-4">
                <button
                  type="button"
                  onClick={() => setOpenAccIdx(open ? null : idx)}
                  className="flex w-full items-center justify-between gap-3 text-left text-sm font-bold text-[#111315]"
                >
                  <span>{it.q}</span>
                  <ChevronDown size={16} className={`shrink-0 transition ${open ? 'rotate-180 text-[#1E7AD2]' : ''}`} />
                </button>
                {open && <p className="mt-2.5 text-xs leading-relaxed text-neutral-600">{it.a}</p>}
              </div>
            )
          })}
        </div>
      )}

      {/* 18. TABS */}
      {widget.type === 'tabs' && (() => {
        const tabs: { title: string; content: string }[] = Array.isArray(p.tabs) ? p.tabs : []
        const current = tabs[activeTabIdx] ?? tabs[0]
        return (
          <div className="rounded-3xl border border-neutral-200/80 bg-white p-5 text-left">
            <div className="flex flex-wrap gap-1.5 rounded-2xl bg-[#F6F8FB] p-1.5">
              {tabs.map((t, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveTabIdx(idx)}
                  className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                    activeTabIdx === idx ? 'bg-[#D9F95F] text-[#111315] shadow-2xs' : 'text-neutral-500 hover:text-[#111315]'
                  }`}
                >
                  {t.title}
                </button>
              ))}
            </div>
            {current && <p className="mt-4 px-1 text-sm leading-relaxed text-neutral-600">{current.content}</p>}
          </div>
        )
      })()}

      {/* 19. GALLERY */}
      {widget.type === 'gallery' && (() => {
        const cols = Number(p.columns) === 2 ? 'sm:grid-cols-2' : Number(p.columns) === 4 ? 'sm:grid-cols-4' : 'sm:grid-cols-3'
        const imgs: { url: string; alt?: string }[] = Array.isArray(p.images) ? p.images : []
        return (
          <div className={`grid grid-cols-2 gap-3 ${cols}`}>
            {imgs.map((img, idx) => (
              <img
                key={idx}
                src={isSafeHttpOrRelativeUrl(img.url) ? img.url : '/images/couple-ivory.jpg'}
                alt={img.alt || `Galeri ${idx + 1}`}
                loading="lazy"
                className="aspect-square w-full rounded-2xl object-cover shadow-2xs"
              />
            ))}
          </div>
        )
      })()}

      {/* 20. PRICING */}
      {widget.type === 'pricing' && (
        <div
          className={`flex flex-col justify-between rounded-[28px] border p-6 text-left ${
            p.highlighted
              ? 'border-[#111315] bg-white ring-2 ring-[#D9F95F] shadow-lg'
              : 'border-neutral-200 bg-white shadow-xs'
          }`}
        >
          <div>
            {p.badge && (
              <span className="inline-block rounded-full bg-[#D9F95F] px-3 py-0.5 text-[10px] font-bold text-[#111315]">
                {String(p.badge)}
              </span>
            )}
            <h3 className="mt-3 text-lg font-bold text-[#111315]">{String(p.planName || 'Paket')}</h3>
            <p className="mt-2 text-3xl font-extrabold text-[#111315]">{String(p.price || 'Rp 99.000')}</p>
            {p.period && <p className="mt-0.5 text-xs text-neutral-500">{String(p.period)}</p>}
            <ul className="mt-5 space-y-2.5 text-xs text-neutral-700">
              {(Array.isArray(p.features) ? p.features : []).map((f: string, idx: number) => (
                <li key={idx} className="flex items-start gap-2">
                  <Check size={14} className="mt-0.5 shrink-0 text-emerald-600" />
                  <span>{f}</span>
                </li>
              ))}
            </ul>
          </div>
          <a
            href={previewMode ? undefined : safeHref(p.buttonHref)}
            onClick={previewMode ? (e) => e.preventDefault() : undefined}
            className={`mt-6 inline-flex w-full items-center justify-center gap-1.5 rounded-full py-3 text-xs font-bold transition ${
              p.highlighted
                ? 'bg-[#D9F95F] text-[#111315] hover:brightness-95'
                : 'bg-[#111315] text-white hover:bg-neutral-800'
            }`}
          >
            {String(p.buttonLabel || 'Pilih Paket')} <ArrowUpRight size={14} />
          </a>
        </div>
      )}

      {/* 21. LOGOS */}
      {widget.type === 'logos' && (
        <div className="py-2 text-center">
          {p.heading && (
            <p className="text-[11px] font-semibold tracking-[0.16em] text-neutral-400 uppercase">{String(p.heading)}</p>
          )}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-x-8 gap-y-4">
            {(Array.isArray(p.logos) ? p.logos : []).map((lg: { name: string; url: string }, idx: number) => (
              <img
                key={idx}
                src={isSafeHttpOrRelativeUrl(lg.url) ? lg.url : ''}
                alt={lg.name || 'Logo'}
                loading="lazy"
                className={`h-5 w-auto object-contain transition ${
                  p.grayscale !== false ? 'grayscale contrast-125 opacity-50 hover:opacity-85' : ''
                }`}
              />
            ))}
          </div>
        </div>
      )}

      {/* 22. FORM INTERAKTIF */}
      {widget.type === 'form' && (() => {
        const fields: FormFieldItem[] = Array.isArray(p.fields) ? p.fields : []
        return (
          <form onSubmit={handleFormSubmit} className="space-y-4 p-6 text-left">
            {p.formName && <h3 className="text-base font-bold text-[#111315]">{String(p.formName)}</h3>}
            {fields.map((f) => {
              const key = f.label || f.id
              const val = formValues[key] ?? ''
              return (
                <div key={f.id} className="space-y-1">
                  <label className="block text-xs font-semibold text-neutral-700">
                    {f.label} {f.required && <span className="text-rose-500">*</span>}
                  </label>
                  {f.type === 'textarea' ? (
                    <textarea
                      rows={3}
                      required={f.required}
                      value={val}
                      onChange={(e) => setFormValues((s) => ({ ...s, [key]: e.target.value }))}
                      placeholder={f.placeholder}
                      className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-xs text-[#111315] focus:border-[#1E7AD2] focus:outline-none"
                    />
                  ) : f.type === 'select' ? (
                    <select
                      required={f.required}
                      value={val}
                      onChange={(e) => setFormValues((s) => ({ ...s, [key]: e.target.value }))}
                      className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-xs text-[#111315] focus:border-[#1E7AD2] focus:outline-none"
                    >
                      <option value="">{f.placeholder || 'Pilih…'}</option>
                      {String(f.options || '')
                        .split(',')
                        .map((o) => o.trim())
                        .filter(Boolean)
                        .map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                    </select>
                  ) : f.type === 'checkbox' ? (
                    <label className="flex items-center gap-2 text-xs text-neutral-700">
                      <input
                        type="checkbox"
                        required={f.required}
                        checked={val === 'Ya'}
                        onChange={(e) => setFormValues((s) => ({ ...s, [key]: e.target.checked ? 'Ya' : '' }))}
                        className="h-4 w-4 rounded accent-[#1E7AD2]"
                      />
                      <span>{f.placeholder || f.label}</span>
                    </label>
                  ) : (
                    <input
                      type={f.type === 'email' ? 'email' : f.type === 'tel' ? 'tel' : 'text'}
                      required={f.required}
                      value={val}
                      onChange={(e) => setFormValues((s) => ({ ...s, [key]: e.target.value }))}
                      placeholder={f.placeholder}
                      className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-xs text-[#111315] focus:border-[#1E7AD2] focus:outline-none"
                    />
                  )}
                </div>
              )
            })}

            {formErr && <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700">{formErr}</p>}
            {formDone && (
              <p className="flex items-center gap-1.5 rounded-xl bg-[#F3FDD0] px-3.5 py-2.5 text-xs font-semibold text-[#3D5200]">
                <CheckCircle2 size={14} className="shrink-0 text-emerald-600" /> {formDone}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#D9F95F] py-3 text-xs font-bold text-[#111315] shadow-xs transition hover:brightness-95 disabled:opacity-60 sm:text-sm"
            >
              {submitting ? <Loader2 size={15} className="animate-spin" /> : <Send size={14} />}
              {submitting ? 'Mengirim…' : String(p.submitLabel || 'Kirim')}
            </button>
          </form>
        )
      })()}

      {/* 23. WA BUTTON / FLOATING */}
      {widget.type === 'wa-float' && (() => {
        const cleanPhone = String(p.phone || '').replace(/[^0-9]/g, '')
        const norm = cleanPhone.startsWith('0') ? `62${cleanPhone.slice(1)}` : cleanPhone
        const href = `https://wa.me/${norm}?text=${encodeURIComponent(String(p.prefillText || ''))}`
        const btnCls =
          p.floating && !previewMode
            ? 'fixed right-5 bottom-5 z-40 inline-flex items-center gap-2 rounded-full bg-emerald-600 px-5 py-3 text-xs font-bold text-white shadow-xl hover:bg-emerald-700'
            : 'inline-flex items-center gap-2 rounded-full bg-emerald-600 px-5 py-3 text-xs font-bold text-white shadow-sm hover:bg-emerald-700'
        return (
          <div style={{ textAlign: align }}>
            <a
              href={previewMode ? undefined : href}
              onClick={previewMode ? (e) => e.preventDefault() : undefined}
              target="_blank"
              rel="noopener noreferrer"
              className={btnCls}
            >
              <MessageCircle size={16} /> {String(p.label || 'Chat WhatsApp')}
            </a>
          </div>
        )
      })()}

      {/* 24. GOOGLE MAPS EMBED */}
      {widget.type === 'map' && (() => {
        const raw = String(p.embedUrl || '')
        const safeMap = raw.startsWith('https://www.google.com/maps/embed') ? raw : ''
        return (
          <div className="overflow-hidden rounded-3xl border border-neutral-200 bg-white p-4 text-left">
            <div className="mb-3 flex items-center gap-2">
              <MapPin size={16} className="text-[#1E7AD2]" />
              <div>
                <p className="text-sm font-bold text-[#111315]">{String(p.title || 'Lokasi')}</p>
                {p.address && <p className="text-xs text-neutral-500">{String(p.address)}</p>}
              </div>
            </div>
            {safeMap ? (
              <iframe
                src={safeMap}
                title={String(p.title || 'Peta')}
                className="h-60 w-full rounded-2xl border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            ) : (
              <p className="rounded-2xl bg-[#F6F8FB] p-6 text-center text-xs text-neutral-500">
                Masukkan URL embed Google Maps (diawali https://www.google.com/maps/embed).
              </p>
            )}
          </div>
        )
      })()}

      {/* 25. ANCHOR NAV */}
      {widget.type === 'anchor-nav' && (
        <nav className="flex flex-wrap items-center justify-center gap-2 rounded-full border border-black/[0.04] bg-white px-4 py-2 shadow-2xs">
          {(Array.isArray(p.links) ? p.links : []).map((lk: { label: string; href: string }, idx: number) => (
            <a
              key={idx}
              href={previewMode ? undefined : safeHref(lk.href)}
              onClick={previewMode ? (e) => e.preventDefault() : undefined}
              className="rounded-full px-3.5 py-1.5 text-xs font-semibold text-neutral-600 transition hover:bg-[#F6F8FB] hover:text-[#111315]"
            >
              {lk.label}
            </a>
          ))}
        </nav>
      )}

      {/* 26. KOMPONEN SAISFI: NAVBAR */}
      {widget.type === 'saisfi-navbar' && (
        <div className="flex items-center justify-between rounded-2xl border border-black/[0.04] bg-white px-4 py-2.5 shadow-[0_2px_14px_rgba(17,19,21,0.04)]">
          <Link to="/" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#D9F95F] text-[#111315]">
              <Heart size={15} className="fill-[#111315]" />
            </span>
            <span className="text-base font-extrabold tracking-tight text-[#111315]">
              {String(p.brandText || 'SAISFI')}
            </span>
          </Link>
          <a
            href={previewMode ? undefined : safeHref(p.ctaHref)}
            onClick={previewMode ? (e) => e.preventDefault() : undefined}
            className="rounded-xl bg-[#111315] px-4 py-2 text-xs font-semibold text-white hover:bg-neutral-800"
          >
            {String(p.ctaLabel || 'Mulai Gratis')}
          </a>
        </div>
      )}

      {/* 27. KOMPONEN SAISFI: BANNER CTA BIRU & STABILO */}
      {widget.type === 'saisfi-cta' && (
        <div className="relative overflow-hidden rounded-[32px] bg-gradient-to-br from-[#1E7AD2] to-[#3DA2EC] px-6 py-12 text-center text-white shadow-lg sm:px-12">
          <span className="pointer-events-none absolute -top-12 -right-12 h-44 w-44 rounded-full bg-[#D9F95F]/25" />
          {p.badge && (
            <span className="relative inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3.5 py-1 text-[11px] font-bold text-[#111315]">
              <Sparkles size={12} className="text-[#1E7AD2]" /> {String(p.badge)}
            </span>
          )}
          <h2 className="relative mx-auto mt-4 max-w-2xl text-2xl font-bold tracking-tight sm:text-4xl">
            {String(p.heading || '')}
          </h2>
          {p.subheading && (
            <p className="relative mx-auto mt-3 max-w-xl text-xs leading-relaxed text-white/90 sm:text-sm">
              {String(p.subheading)}
            </p>
          )}
          <a
            href={previewMode ? undefined : safeHref(p.primaryHref)}
            onClick={previewMode ? (e) => e.preventDefault() : undefined}
            className="relative mt-6 inline-flex items-center gap-1.5 rounded-full bg-[#D9F95F] px-6 py-3 text-xs font-bold text-[#111315] shadow-md transition hover:brightness-95 sm:text-sm"
          >
            {String(p.primaryLabel || 'Mulai Sekarang')} <ArrowUpRight size={15} />
          </a>
        </div>
      )}

      {/* 28. KOMPONEN SAISFI: FOOTER */}
      {widget.type === 'saisfi-footer' && (
        <footer className="rounded-3xl border border-neutral-100 bg-white px-6 py-6 text-center text-xs text-neutral-500">
          <div className="mb-2 flex items-center justify-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#D9F95F] text-[#111315]">
              <Heart size={13} className="fill-[#111315]" />
            </span>
            <span className="text-sm font-extrabold text-[#111315]">SAISFI</span>
          </div>
          <p>© {new Date().getFullYear()} {String(p.copyrightText || 'SAISFI')}</p>
        </footer>
      )}

      {/* 29+. KOMPONEN TEMPLATE KUSTOM (DEVELOPER, CREATIX, UGC) */}
      <TemplateWidgetsView widget={widget} device={device} pageSlug={pageSlug} previewMode={previewMode} />
    </div>
  )
}
