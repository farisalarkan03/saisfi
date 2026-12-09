import { useState, type FormEvent } from 'react'
import {
  Aperture,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Calendar,
  Camera,
  CheckCircle2,
  Globe,
  Instagram,
  Loader2,
  Mail,
  MapPin,
  Maximize2,
  Phone,
  Star,
  X,
  Youtube,
} from 'lucide-react'
import { isSafeHttpOrRelativeUrl } from '@/lib/safeUrl'
import { supabase } from '@/lib/supabase'
import type { BuilderWidget, DeviceMode } from '../types'

function safeHref(raw: unknown): string {
  const s = String(raw ?? '').trim()
  if (!s) return '#'
  if (s.startsWith('#') || s.startsWith('mailto:') || s.startsWith('tel:')) return s
  if (isSafeHttpOrRelativeUrl(s)) return s
  return '#'
}

function safeImg(raw: unknown, fallback = '/images/couple-ivory.jpg'): string {
  const s = String(raw ?? '').trim()
  return s && isSafeHttpOrRelativeUrl(s) ? s : fallback
}

function GithubOctocat({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
      />
    </svg>
  )
}

function TechBadgeIcon({ kind }: { kind: string }) {
  const k = kind.toLowerCase()
  if (k === 'js' || k === 'javascript') {
    return (
      <span className="inline-flex h-4 w-4 items-center justify-center rounded-[3px] bg-[#F7DF1E] text-[8px] font-black text-[#18181B]">
        JS
      </span>
    )
  }
  if (k === 'ts' || k === 'typescript') {
    return (
      <span className="inline-flex h-4 w-4 items-center justify-center rounded-[3px] bg-[#3178C6] text-[8px] font-black text-white">
        TS
      </span>
    )
  }
  if (k === 'node' || k === 'nodejs' || k === 'node.js') {
    return (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M12 2l8.5 4.9v9.8L12 21.6l-8.5-4.9V6.9L12 2z" fill="#5FA04E" fillOpacity="0.18" stroke="#5FA04E" strokeWidth="2" />
        <text x="12" y="15" textAnchor="middle" fontSize="8" fontWeight="800" fill="#3F7E31">JS</text>
      </svg>
    )
  }
  if (k === 'react') {
    return (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="2.1" fill="#0891B2" />
        <ellipse cx="12" cy="12" rx="9" ry="3.8" stroke="#06B6D4" strokeWidth="1.5" />
        <ellipse cx="12" cy="12" rx="9" ry="3.8" stroke="#06B6D4" strokeWidth="1.5" transform="rotate(60 12 12)" />
        <ellipse cx="12" cy="12" rx="9" ry="3.8" stroke="#06B6D4" strokeWidth="1.5" transform="rotate(120 12 12)" />
      </svg>
    )
  }
  if (k === 'postgres' || k === 'postgresql') {
    return (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <ellipse cx="12" cy="6" rx="7" ry="3.2" fill="#336791" />
        <path d="M5 6v6c0 1.8 3.1 3.2 7 3.2s7-1.4 7-3.2V6" stroke="#336791" strokeWidth="1.8" />
        <path d="M5 12v6c0 1.8 3.1 3.2 7 3.2s7-1.4 7-3.2v-6" stroke="#336791" strokeWidth="1.8" />
      </svg>
    )
  }
  if (k === 'docker') {
    return (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="5" y="9" width="3" height="2.6" rx="0.5" fill="#0EA5E9" />
        <rect x="8.8" y="9" width="3" height="2.6" rx="0.5" fill="#0EA5E9" />
        <rect x="12.6" y="9" width="3" height="2.6" rx="0.5" fill="#0EA5E9" />
        <rect x="8.8" y="5.8" width="3" height="2.6" rx="0.5" fill="#38BDF8" />
        <path d="M3 12.6h14.5c1.2 0 2.5-.6 3.2-1.8.6 1.4.4 3.2-.8 4.4-1.8 2.6-5.3 4.2-9.8 4.2-5 0-7.6-2.5-7.1-6.8z" fill="#0284C7" />
      </svg>
    )
  }
  if (k === 'git') {
    return (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="12" y="2.2" width="13.8" height="13.8" rx="2.2" transform="rotate(45 12 2.2)" fill="#F05032" />
        <circle cx="12" cy="9" r="1.6" fill="#FFFFFF" />
        <circle cx="12" cy="15" r="1.6" fill="#FFFFFF" />
        <circle cx="15.5" cy="12" r="1.6" fill="#FFFFFF" />
        <path d="M12 9v6M12 9l3.5 3" stroke="#FFFFFF" strokeWidth="1.4" />
      </svg>
    )
  }
  return <span className="h-2.5 w-2.5 rounded-full bg-neutral-400" />
}

function FluffyCloud({ className = '', color = '#FFFFFF' }: { className?: string; color?: string }) {
  return (
    <svg viewBox="0 0 240 110" fill="none" className={className} aria-hidden="true">
      <path
        d="M42 98h158c19.8 0 34-13.2 34-31 0-15.9-11.8-28.8-27.4-30.7C201.3 15.8 182.6 2 159.5 2c-18.8 0-35 10.4-42.6 25.9A37.5 37.5 0 0093 20c-19.9 0-36.2 15.4-37.7 34.9C38.6 56.8 26 70.2 26 86.5 26 93.2 33.1 98 42 98z"
        fill={color}
      />
    </svg>
  )
}

function UgcSocialIcons({
  previewMode,
  facebookHref,
  instagramHref,
  tiktokHref,
  youtubeHref,
}: {
  previewMode?: boolean
  facebookHref?: string
  instagramHref?: string
  tiktokHref?: string
  youtubeHref?: string
}) {
  const prevent = previewMode ? (e: React.MouseEvent) => e.preventDefault() : undefined
  return (
    <div className="flex items-center gap-2.5 pt-1">
      {/* Facebook */}
      <a
        href={previewMode ? undefined : safeHref(facebookHref)}
        onClick={prevent}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Facebook"
        className="flex h-7 w-7 items-center justify-center rounded-full bg-[#1877F2] text-white transition hover:scale-105"
      >
        <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
          <path d="M13.5 21v-8.2h2.8l.4-3.2h-3.2V7.5c0-.9.3-1.6 1.6-1.6h1.7V3c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2.4H7.3v3.2h2.8V21h3.4z" />
        </svg>
      </a>
      {/* Instagram */}
      <a
        href={previewMode ? undefined : safeHref(instagramHref)}
        onClick={prevent}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Instagram"
        className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF] text-white transition hover:scale-105"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
        </svg>
      </a>
      {/* TikTok */}
      <a
        href={previewMode ? undefined : safeHref(tiktokHref)}
        onClick={prevent}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="TikTok"
        className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#111111] text-white transition hover:scale-105"
      >
        <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
          <path d="M16.6 5.8A4.3 4.3 0 0115.2 3h-3.1v12.4a2.6 2.6 0 11-1.8-2.5V9.7a5.8 5.8 0 105 5.7V9.1a7.4 7.4 0 004.3 1.4V7.4c-1.1 0-2.2-.6-3-1.6z" />
        </svg>
      </a>
      {/* YouTube */}
      <a
        href={previewMode ? undefined : safeHref(youtubeHref)}
        onClick={prevent}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="YouTube"
        className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#FF0000] text-white transition hover:scale-105"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
          <path d="M10 8.5v7l6-3.5-6-3.5z" />
        </svg>
      </a>
    </div>
  )
}

export default function TemplateWidgetsView({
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
  const [activeServiceIdx, setActiveServiceIdx] = useState(0)
  const [reviewIdx, setReviewIdx] = useState(0)
  const [emailInput, setEmailInput] = useState('')
  const [newsletterInput, setNewsletterInput] = useState('')
  const [sendingEmail, setSendingEmail] = useState(false)
  const [emailSuccess, setEmailSuccess] = useState(false)
  const [albumCategory, setAlbumCategory] = useState('All')
  const [lightboxAlbum, setLightboxAlbum] = useState<{
    title: string
    category: string
    exif: string
    tag: string
    imageUrl: string
  } | null>(null)

  const p = widget.props as Record<string, any>
  const prevent = previewMode ? (e: React.MouseEvent) => e.preventDefault() : undefined
  const isMobile = device === 'mobile'

  async function submitQuickEmail(e: FormEvent, sourceLabel: string, emailValue: string, clearFn: () => void) {
    e.preventDefault()
    const cleanEmail = emailValue.trim().slice(0, 180)
    if (!cleanEmail || !cleanEmail.includes('@')) return
    if (previewMode || !pageSlug) {
      setEmailSuccess(true)
      clearFn()
      return
    }
    setSendingEmail(true)
    try {
      await supabase.rpc('submit_builder_form', {
        p_page_slug: pageSlug,
        p_widget_id: widget.id,
        p_form_name: sourceLabel,
        p_payload: { email: cleanEmail },
      })
      setEmailSuccess(true)
      clearFn()
    } finally {
      setSendingEmail(false)
    }
  }

  switch (widget.type) {
    /* ═══════════════════════════════════════════════════════════
       1. MINIMALIST DEVELOPER PORTFOLIO WIDGETS
       ═══════════════════════════════════════════════════════════ */
    case 'page-navbar': {
      const links: { label: string; href: string }[] = Array.isArray(p.links) ? p.links : []
      if (p.variant === 'creatix-pill') {
        return (
          <nav className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 rounded-full bg-[#0B0D0C] px-6 py-3 text-xs text-white">
            <div className="flex items-center gap-5">
              {links.slice(0, 2).map((lk, i) => (
                <a key={i} href={previewMode ? undefined : safeHref(lk.href)} onClick={prevent} className="text-zinc-300 transition hover:text-white">
                  {lk.label}
                </a>
              ))}
            </div>
            <span className="inline-flex items-center gap-2 text-sm font-extrabold tracking-tight text-white">
              <span className="h-3.5 w-3.5 rounded-full bg-[#95F62B]" />
              {String(p.brandText || 'Creatix')}
            </span>
            <div className="flex items-center gap-5">
              {links.slice(2).map((lk, i) => (
                <a key={i} href={previewMode ? undefined : safeHref(lk.href)} onClick={prevent} className="text-zinc-300 transition hover:text-white">
                  {lk.label}
                </a>
              ))}
            </div>
          </nav>
        )
      }
      if (p.variant === 'pastel-ugc') {
        return (
          <nav className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-4 text-[11px] font-medium text-[#AD5D77]">
              {links.map((lk, i) => (
                <a key={i} href={previewMode ? undefined : safeHref(lk.href)} onClick={prevent} className="transition hover:text-[#E25A8B]">
                  {lk.label}
                </a>
              ))}
            </div>
            {p.ctaLabel && (
              <a
                href={previewMode ? undefined : safeHref(p.ctaHref)}
                onClick={prevent}
                className="rounded-full bg-white px-4 py-1.5 text-[11px] font-bold text-[#E25A8B] shadow-2xs transition hover:brightness-98"
              >
                {String(p.ctaLabel)}
              </a>
            )}
          </nav>
        )
      }
      return (
        <nav className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E8E6DF] pb-4">
          <span className="text-xs font-extrabold tracking-[0.08em] text-[#18181B] uppercase">
            {String(p.brandText || 'JORDAN LEE')}
          </span>
          <div className="flex flex-wrap items-center gap-5 sm:gap-7">
            {links.map((lk, idx) => (
              <a
                key={idx}
                href={previewMode ? undefined : safeHref(lk.href)}
                onClick={prevent}
                className="text-[13px] font-medium text-[#4A4945] transition hover:text-[#18181B]"
              >
                {lk.label}
              </a>
            ))}
          </div>
          {p.ctaLabel && (
            <a
              href={previewMode ? undefined : safeHref(p.ctaHref)}
              onClick={prevent}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#18181B] transition hover:opacity-75"
            >
              <GithubOctocat size={16} />
              <span>{String(p.ctaLabel)}</span>
            </a>
          )}
        </nav>
      )
    }

    case 'button-row':
      return (
        <div className="flex flex-wrap items-center gap-3 pt-1">
          {p.primaryLabel && (
            <a
              href={previewMode ? undefined : safeHref(p.primaryHref)}
              onClick={prevent}
              className="inline-flex items-center justify-center rounded-lg bg-[#18181B] px-5 py-2.5 text-[13px] font-semibold text-white shadow-2xs transition hover:bg-neutral-800"
            >
              {String(p.primaryLabel)}
            </a>
          )}
          {p.secondaryLabel && (
            <a
              href={previewMode ? undefined : safeHref(p.secondaryHref)}
              onClick={prevent}
              className="inline-flex items-center justify-center rounded-lg border border-[#DFDDD5] bg-white px-5 py-2.5 text-[13px] font-medium text-[#18181B] transition hover:bg-[#F3F1EC]"
            >
              {String(p.secondaryLabel)}
            </a>
          )}
        </div>
      )

    case 'avatar-status':
      return (
        <div className="flex flex-col items-center justify-center">
          <div
            className="rounded-full p-2 shadow-[inset_0_1px_4px_rgba(0,0,0,0.04)]"
            style={{ backgroundColor: String(p.ringColor || '#EDEAE2') }}
          >
            <img
              src={safeImg(p.avatarUrl, '/images/pages/dev-portrait.jpg')}
              alt={String(p.alt || 'Profile')}
              loading="lazy"
              className="h-36 w-36 rounded-full object-cover sm:h-40 sm:w-40"
            />
          </div>
          {p.statusText && (
            <div className="mt-3.5 inline-flex items-center gap-2 rounded-full border border-[#E5E3DC] bg-[#F2F0EA] px-3.5 py-1 text-[11px] font-medium text-[#4A4945]">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: String(p.statusColor || '#22C55E') }}
              />
              <span>{String(p.statusText)}</span>
            </div>
          )}
        </div>
      )

    case 'tech-stack': {
      const items: { icon: string; label: string }[] = Array.isArray(p.items) ? p.items : []
      return (
        <div className="flex flex-wrap items-center gap-2.5">
          {items.map((it, idx) => (
            <span
              key={idx}
              className="inline-flex items-center gap-2 rounded-lg border border-[#E6E4DD] bg-[#F3F1EC] px-3 py-1.5 text-xs font-medium text-[#27272A]"
            >
              <TechBadgeIcon kind={String(it.icon || it.label || '')} />
              <span>{it.label}</span>
            </span>
          ))}
        </div>
      )
    }

    case 'timeline': {
      const items: { title: string; subtitle: string }[] = Array.isArray(p.items) ? p.items : []
      return (
        <div className="relative space-y-5 pl-5 text-left before:absolute before:top-2 before:bottom-2 before:left-[4px] before:w-px before:bg-[#D8D5CC]">
          {items.map((it, idx) => (
            <div key={idx} className="relative">
              <span className="absolute top-1.5 -left-5 h-2.5 w-2.5 rounded-full border-2 border-[#FAF9F5] bg-[#9CA3AF]" />
              <p className="text-[13px] font-bold text-[#18181B]">{it.title}</p>
              {it.subtitle && <p className="mt-0.5 text-xs text-[#78766F]">{it.subtitle}</p>}
            </div>
          ))}
        </div>
      )
    }

    case 'social-links':
      if (p.variant === 'ugc-colorful') {
        return (
          <UgcSocialIcons
            previewMode={previewMode}
            facebookHref={p.facebookHref}
            instagramHref={p.instagramHref}
            tiktokHref={p.tiktokHref}
            youtubeHref={p.youtubeHref}
          />
        )
      }
      return (
        <div className="pt-1">
          <a
            href={previewMode ? undefined : safeHref(p.githubHref)}
            onClick={prevent}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-[13px] font-semibold text-[#18181B] transition hover:opacity-70"
          >
            <GithubOctocat size={16} />
            <span>{String(p.githubLabel || 'GitHub')}</span>
          </a>
        </div>
      )

    /* ═══════════════════════════════════════════════════════════
       2. CREATIX DARK & NEON-LIME AGENCY WIDGETS
       ═══════════════════════════════════════════════════════════ */
    case 'creatix-hero': {
      const navLinks: { label: string; href: string }[] = Array.isArray(p.navLinks) ? p.navLinks : []
      return (
        <div className="relative overflow-hidden rounded-b-[42px] bg-white px-5 pt-5 pb-0 text-[#0B0D0C] shadow-[0_24px_60px_rgba(0,0,0,0.4)] sm:rounded-b-[56px] sm:px-9">
          {/* Subtle lime radial accents */}
          <div className="pointer-events-none absolute -top-16 -left-16 h-52 w-52 rounded-full bg-[#95F62B]/18 blur-3xl" />
          <div className="pointer-events-none absolute right-10 bottom-0 h-44 w-44 rounded-full bg-[#95F62B]/14 blur-3xl" />

          {/* Floating Black Pill Navbar */}
          <nav className="relative z-10 mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 rounded-full bg-[#0B0D0C] px-5 py-3 text-xs text-white sm:px-8">
            <div className="flex items-center gap-5 sm:gap-8">
              {navLinks.slice(0, 2).map((lk, i) => (
                <a key={i} href={previewMode ? undefined : safeHref(lk.href)} onClick={prevent} className="text-[11px] font-medium text-zinc-300 transition hover:text-[#95F62B]">
                  {lk.label}
                </a>
              ))}
            </div>
            <div className="inline-flex items-center gap-2 text-sm font-extrabold tracking-tight text-white">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M12 2v20M2 12h20M4.9 4.9l14.2 14.2M19.1 4.9L4.9 19.1M7.4 2.9l9.2 18.2M2.9 7.4l18.2 9.2"
                  stroke="#95F62B"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
              <span>{String(p.brandText || 'Creatix')}</span>
            </div>
            <div className="flex items-center gap-5 sm:gap-8">
              {navLinks.slice(2, 4).map((lk, i) => (
                <a key={i} href={previewMode ? undefined : safeHref(lk.href)} onClick={prevent} className="text-[11px] font-medium text-zinc-300 transition hover:text-[#95F62B]">
                  {lk.label}
                </a>
              ))}
            </div>
          </nav>

          {/* Headline + Decorative Lime Bursts */}
          <div className="relative z-10 mx-auto mt-8 max-w-3xl text-center sm:mt-10">
            <svg
              width="54"
              height="54"
              viewBox="0 0 60 60"
              fill="none"
              aria-hidden="true"
              className="pointer-events-none absolute -top-5 left-0 hidden sm:block"
            >
              <path
                d="M30 4v52M4 30h52M11.6 11.6l36.8 36.8M48.4 11.6L11.6 48.4M19 6.5l22 47M6.5 19l47 22M41 6.5l-22 47M6.5 41l47-22"
                stroke="#95F62B"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
            </svg>

            <h1
              className={`font-extrabold leading-[1.15] tracking-tight text-[#0B0D0C] whitespace-pre-line ${
                isMobile ? 'text-2xl' : 'text-3xl sm:text-[42px]'
              }`}
            >
              {String(p.heading || 'Empowering Brands\nThrough Creative Solutions')}
            </h1>

            <svg
              width="32"
              height="28"
              viewBox="0 0 36 30"
              fill="none"
              aria-hidden="true"
              className="pointer-events-none absolute right-4 bottom-0 hidden sm:block"
            >
              <path d="M4 12L24 4M6 19h22M5 25l19 3" stroke="#95F62B" strokeWidth="2.5" strokeLinecap="round" />
            </svg>
          </div>

          {/* 3-Column Hero Body */}
          <div
            className={`relative z-10 mx-auto mt-5 grid max-w-4xl items-center gap-6 ${
              isMobile ? 'grid-cols-1' : 'md:grid-cols-12'
            }`}
          >
            {/* Left Copy & Hand-drawn Arrow */}
            <div className={`${isMobile ? 'text-center' : 'md:col-span-4 text-left'} space-y-4 pb-4`}>
              <p className="text-[11px] leading-relaxed text-neutral-500 sm:text-xs">
                {String(p.description || '')}
              </p>
              {p.outlineLabel && (
                <div>
                  <a
                    href={previewMode ? undefined : safeHref(p.outlineHref)}
                    onClick={prevent}
                    className="inline-flex items-center rounded-full border border-neutral-300 bg-white px-4 py-2 text-[11px] font-semibold text-[#0B0D0C] transition hover:border-[#0B0D0C]"
                  >
                    {String(p.outlineLabel)}
                  </a>
                </div>
              )}
              {!isMobile && (
                <svg width="78" height="52" viewBox="0 0 90 60" fill="none" className="ml-auto mr-2 text-[#0B0D0C]" aria-hidden="true">
                  <path
                    d="M10 46c18-2 32-16 26-26-5-8-16-2-12 9 5 13 30 14 54 2"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                  />
                  <path d="M72 27l8 3-5 7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </div>

            {/* Center Cutout Portrait + Overlapping Pill Buttons */}
            <div className={`${isMobile ? '' : 'md:col-span-5'} relative flex flex-col items-center justify-end pt-2`}>
              <div className="pointer-events-none absolute bottom-0 h-56 w-56 rounded-full bg-[#F3F4F6] sm:h-68 sm:w-68" />
              <img
                src={safeImg(p.heroImageUrl, '/images/pages/creatix-hero.jpg')}
                alt="Creative Agency Specialist"
                loading="lazy"
                className="relative z-10 h-64 w-64 object-contain object-bottom mix-blend-multiply sm:h-76 sm:w-76"
              />
              <div className="absolute bottom-4 z-20 flex flex-wrap items-center justify-center gap-2">
                {p.primaryLabel && (
                  <a
                    href={previewMode ? undefined : safeHref(p.primaryHref)}
                    onClick={prevent}
                    className="rounded-full bg-[#95F62B] px-4.5 py-2 text-[11px] font-extrabold text-[#0B0D0C] shadow-md transition hover:brightness-95"
                  >
                    {String(p.primaryLabel)}
                  </a>
                )}
                {p.secondaryLabel && (
                  <a
                    href={previewMode ? undefined : safeHref(p.secondaryHref)}
                    onClick={prevent}
                    className="rounded-full border border-white/30 bg-[#141715]/80 px-4.5 py-2 text-[11px] font-semibold text-white backdrop-blur-md transition hover:bg-[#141715]"
                  >
                    {String(p.secondaryLabel)}
                  </a>
                )}
              </div>
            </div>

            {/* Right Rating + 10 Years Experience */}
            <div className={`${isMobile ? 'pb-6 text-center' : 'md:col-span-3 pb-8 text-right'} flex flex-col items-center md:items-end`}>
              <div className="flex items-center gap-1 text-[#95F62B]">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} size={14} className="fill-current" />
                ))}
              </div>
              <p className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#0B0D0C] sm:text-3xl">
                {String(p.yearsTitle || '10 Years')}
              </p>
              <p className="text-[11px] text-neutral-500">{String(p.yearsSubtitle || 'Experience')}</p>
            </div>
          </div>
        </div>
      )
    }

    case 'creatix-stats': {
      const stats: { value: string; label: string }[] = Array.isArray(p.stats) ? p.stats : []
      return (
        <div className="rounded-2xl border border-white/10 bg-[#161917] px-6 py-6 text-white shadow-[0_0_40px_rgba(149,246,43,0.05)]">
          <div className={`grid gap-6 text-center ${isMobile ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-4'}`}>
            {stats.map((st, idx) => (
              <div key={idx}>
                <p className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">{st.value}</p>
                <p className="mt-1 text-[11px] text-zinc-400">{st.label}</p>
              </div>
            ))}
          </div>
        </div>
      )
    }

    case 'creatix-showcase':
      return (
        <div className="space-y-7 text-left text-white">
          <div className={`grid items-start gap-5 ${isMobile ? 'grid-cols-1' : 'md:grid-cols-12'}`}>
            <h2 className={`${isMobile ? 'text-2xl' : 'md:col-span-6 text-2xl sm:text-3xl'} font-bold leading-tight whitespace-pre-line`}>
              {String(p.heading || 'Turning Ideas Into\nMasterpieces')}
            </h2>
            <p className={`${isMobile ? '' : 'md:col-span-6'} text-xs leading-relaxed text-zinc-400`}>
              {String(p.description || '')}
            </p>
          </div>

          <div className={`grid items-stretch gap-5 ${isMobile ? 'grid-cols-1' : 'md:grid-cols-12'}`}>
            {/* Left Wide B&W Teamwork Card + Lime Agency Banner */}
            <div className={`${isMobile ? '' : 'md:col-span-7'} relative`}>
              <svg
                width="28"
                height="28"
                viewBox="0 0 28 28"
                fill="none"
                aria-hidden="true"
                className="pointer-events-none absolute -top-3.5 -left-3.5 z-10"
              >
                <path d="M14 0l3.2 10.8L28 14l-10.8 3.2L14 28l-3.2-10.8L0 14l10.8-3.2L14 0z" fill="#95F62B" />
              </svg>
              <img
                src={safeImg(p.leftImageUrl, '/images/pages/creatix-teamwork.jpg')}
                alt="Creative Design Agency Team"
                loading="lazy"
                className="h-64 w-full rounded-2xl object-cover grayscale contrast-110 sm:h-72"
              />
              {p.badgeText && (
                <div className="absolute bottom-4 left-4 flex items-stretch gap-1">
                  <div className="rounded-lg bg-[#95F62B] px-4 py-2.5 text-[11px] font-extrabold leading-tight tracking-wide text-[#0B0D0C] uppercase whitespace-pre-line shadow-lg">
                    {String(p.badgeText)}
                  </div>
                  <span className="w-2 rounded-sm bg-[#95F62B]" />
                  <span className="w-1.5 rounded-sm bg-[#95F62B]/80" />
                  <span className="w-1 rounded-sm bg-[#95F62B]/60" />
                </div>
              )}
            </div>

            {/* Right Portrait B&W Card + Hand-Drawn Lightbulb */}
            <div className={`${isMobile ? '' : 'md:col-span-5'} relative`}>
              <img
                src={safeImg(p.rightImageUrl, '/images/pages/creatix-thinker.jpg')}
                alt="Creative Strategist"
                loading="lazy"
                className="h-72 w-full rounded-2xl object-cover object-top grayscale contrast-110 sm:h-80"
              />
              <svg
                width="44"
                height="48"
                viewBox="0 0 48 52"
                fill="none"
                aria-hidden="true"
                className="pointer-events-none absolute top-4 left-6 drop-shadow"
              >
                <path
                  d="M24 12c-6.6 0-11 4.6-11 10.6 0 3.8 2 6.8 4.5 9.2 1.2 1.2 2 2.8 2.2 4.6h8.6c.2-1.8 1-3.4 2.2-4.6 2.5-2.4 4.5-5.4 4.5-9.2C35 16.6 30.6 12 24 12z"
                  stroke="#EF4444"
                  strokeWidth="2"
                />
                <path d="M20 40h8M21.5 44h5M24 2v5M8 10l4 3M40 10l-4 3M4 23h5M39 23h5" stroke="#EF4444" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </div>
          </div>
        </div>
      )

    case 'creatix-services': {
      const services: { num: string; name: string; href?: string }[] = Array.isArray(p.services) ? p.services : []
      return (
        <div className="relative rounded-[30px] border border-white/10 bg-[#161917] p-6 text-left text-white sm:p-9">
          {p.sideTag && (
            <span className="pointer-events-none absolute top-12 left-0 hidden -translate-x-1/2 rotate-180 rounded-full bg-[#95F62B] px-1.5 py-3 text-[9px] font-extrabold tracking-widest text-[#0B0D0C] uppercase [writing-mode:vertical-rl] sm:inline-block">
              {String(p.sideTag)}
            </span>
          )}

          <div>
            <h2 className="flex flex-wrap items-center gap-2 text-2xl font-bold text-white sm:text-3xl">
              <span>{String(p.titlePrefix || 'Our')}</span>
              <span className="-rotate-1 inline-block rounded-lg bg-[#95F62B] px-3 py-0.5 text-[#0B0D0C]">
                {String(p.titleHighlight || 'Services')}
              </span>
            </h2>
            {p.subtitle && <p className="mt-2 max-w-md text-xs leading-relaxed text-zinc-400">{String(p.subtitle)}</p>}
          </div>

          <div className={`mt-6 grid items-stretch gap-5 ${isMobile ? 'grid-cols-1' : 'lg:grid-cols-12'}`}>
            {/* Numbered Service Pills */}
            <div className={`${isMobile ? '' : 'lg:col-span-5'} flex flex-col justify-between gap-2.5`}>
              {services.map((srv, idx) => {
                const active = activeServiceIdx === idx
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveServiceIdx(idx)}
                    className={`flex w-full items-center justify-between rounded-full border px-5 py-3.5 text-left text-xs font-semibold transition ${
                      active
                        ? 'border-[#95F62B]/70 bg-white/[0.06] text-white shadow-[0_0_20px_rgba(149,246,43,0.08)]'
                        : 'border-white/15 bg-transparent text-zinc-300 hover:border-white/35 hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <span className={`font-mono text-[11px] font-bold ${active ? 'text-[#95F62B]' : 'text-zinc-500'}`}>
                        {srv.num}
                      </span>
                      <span>{srv.name}</span>
                    </span>
                    <ArrowRight size={14} className={active ? 'text-[#95F62B]' : 'text-zinc-400'} />
                  </button>
                )
              })}
            </div>

            {/* Center Monochrome Photo + Blue Orbital Overlay */}
            <div className={`${isMobile ? '' : 'lg:col-span-4'} relative overflow-hidden rounded-2xl`}>
              <img
                src={safeImg(p.centerImageUrl, '/images/pages/creatix-thinker.jpg')}
                alt="Design Services"
                loading="lazy"
                className="h-64 w-full object-cover object-top grayscale contrast-115 lg:h-full"
              />
              <svg
                viewBox="0 0 260 260"
                fill="none"
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full"
              >
                <ellipse
                  cx="130"
                  cy="145"
                  rx="105"
                  ry="42"
                  transform="rotate(-22 130 145)"
                  stroke="#3B82F6"
                  strokeWidth="2"
                  strokeDasharray="5 4"
                />
                <ellipse
                  cx="130"
                  cy="145"
                  rx="92"
                  ry="32"
                  transform="rotate(18 130 145)"
                  stroke="#60A5FA"
                  strokeOpacity="0.65"
                  strokeWidth="1.4"
                />
              </svg>
            </div>

            {/* Right Dual Cards */}
            <div className={`${isMobile ? '' : 'lg:col-span-3'} flex flex-col gap-3.5`}>
              <a
                href={previewMode ? undefined : safeHref(p.topCardHref)}
                onClick={prevent}
                className="flex flex-1 flex-col justify-between rounded-2xl bg-[#222624] p-4 transition hover:bg-[#292E2B]"
              >
                <p className="text-[11px] leading-relaxed text-zinc-300">{String(p.topCardTitle || '')}</p>
                <div className="mt-4 flex items-end justify-between gap-2">
                  <span className="text-xs font-bold leading-tight text-white whitespace-pre-line">
                    {String(p.topCardCta || 'See how\nwe work')}
                  </span>
                  <ArrowUpRight size={15} className="shrink-0 text-zinc-300" />
                </div>
              </a>

              <a
                href={previewMode ? undefined : safeHref(p.bottomCardHref)}
                onClick={prevent}
                className="flex flex-1 flex-col justify-between rounded-2xl bg-[#95F62B] p-4 text-[#0B0D0C] transition hover:brightness-95"
              >
                <p className="text-[11px] font-medium leading-relaxed text-[#0B0D0C]/85">
                  {String(p.bottomCardTitle || '')}
                </p>
                <div className="mt-4 flex items-end justify-between gap-2">
                  <span className="text-xs font-extrabold leading-tight whitespace-pre-line">
                    {String(p.bottomCardCta || 'Meet our\nexpert')}
                  </span>
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-[#0B0D0C]">
                    <ArrowUpRight size={13} />
                  </span>
                </div>
              </a>
            </div>
          </div>
        </div>
      )
    }

    case 'creatix-motto':
      return (
        <div className="py-2 text-center">
          <div
            className={`flex flex-wrap items-center justify-center gap-3 font-extrabold tracking-tight text-white sm:gap-5 ${
              isMobile ? 'text-2xl' : 'text-3xl sm:text-[42px]'
            }`}
          >
            <span>{String(p.word1 || 'Innovate')}</span>
            <span className="text-[#95F62B]">✦</span>
            <span>{String(p.word2 || 'Inspire')}</span>
            <span className="text-[#95F62B]">✦</span>
            <span>{String(p.word3 || 'Create')}</span>
          </div>
          <div className="mt-5 flex items-center justify-center gap-3">
            <span className="h-px flex-1 bg-white/15" />
            <span className="text-xs text-white/70">✦</span>
            <span className="h-px flex-1 bg-white/15" />
          </div>
        </div>
      )

    case 'creatix-team': {
      const members: { name: string; role: string; bio: string; avatarUrl: string }[] = Array.isArray(p.members)
        ? p.members
        : []
      return (
        <div className="rounded-[30px] border border-white/10 bg-[#151816] p-6 text-left text-white sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="flex flex-wrap items-center gap-2 text-xl font-bold sm:text-2xl">
              <span>{String(p.titlePrefix || 'Meet')}</span>
              <span className="-rotate-1 inline-block rounded-lg bg-[#95F62B] px-2.5 py-0.5 text-[#0B0D0C]">
                {String(p.titleHighlight || 'the Team')}
              </span>
            </h2>
            {p.ctaLabel && (
              <a
                href={previewMode ? undefined : safeHref(p.ctaHref)}
                onClick={prevent}
                className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-[11px] font-bold text-[#0B0D0C] transition hover:bg-neutral-100"
              >
                <span>{String(p.ctaLabel)}</span>
                <span className="h-3.5 w-3.5 rounded-full bg-[#95F62B]" />
              </a>
            )}
          </div>

          <div className={`mt-6 grid gap-4 ${isMobile ? 'grid-cols-1' : 'sm:grid-cols-2 lg:grid-cols-3'}`}>
            {members.map((m, idx) => (
              <div key={idx} className="rounded-2xl bg-white p-4 text-[#111315] shadow-xs">
                <div className="flex items-center gap-3">
                  {/* Neon-Lime Clover Avatar Frame */}
                  <div className="relative flex h-12 w-12 shrink-0 items-center justify-center">
                    <svg viewBox="0 0 48 48" className="absolute inset-0 h-full w-full text-[#95F62B]" fill="currentColor" aria-hidden="true">
                      <circle cx="16" cy="16" r="13" />
                      <circle cx="32" cy="16" r="13" />
                      <circle cx="16" cy="32" r="13" />
                      <circle cx="32" cy="32" r="13" />
                    </svg>
                    <img
                      src={safeImg(m.avatarUrl, '/images/pages/dev-portrait.jpg')}
                      alt={m.name}
                      loading="lazy"
                      className="relative z-10 h-9 w-9 rounded-full border border-white object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-extrabold text-[#111315]">{m.name}</p>
                    <p className="truncate text-[10px] font-medium text-neutral-500">{m.role}</p>
                  </div>
                </div>
                {m.bio && <p className="mt-3 text-[11px] leading-relaxed text-neutral-500">{m.bio}</p>}
              </div>
            ))}
          </div>
        </div>
      )
    }

    case 'creatix-reviews': {
      const reviews: { author: string; role: string; avatarUrl: string; quote: string }[] = Array.isArray(p.reviews)
        ? p.reviews
        : []
      const count = reviews.length
      const ordered =
        count > 1
          ? [reviews[reviewIdx % count], reviews[(reviewIdx + 1) % count]]
          : reviews
      return (
        <div>
          <div className={`grid gap-4 ${isMobile || ordered.length === 1 ? 'grid-cols-1' : 'md:grid-cols-2'}`}>
            {ordered.map((rv, idx) => (
              <div key={idx} className="rounded-2xl border border-white/10 bg-[#161917] p-5 text-left text-white">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <img
                      src={safeImg(rv.avatarUrl, '/images/pages/dev-portrait.jpg')}
                      alt={rv.author}
                      loading="lazy"
                      className="h-9 w-9 rounded-full object-cover"
                    />
                    <div>
                      <p className="text-xs font-bold text-white">{rv.author}</p>
                      <p className="text-[10px] text-zinc-400">{rv.role}</p>
                    </div>
                  </div>
                  <span className="font-serif text-3xl leading-none font-black text-[#95F62B]">&rdquo;</span>
                </div>
                <p className="mt-3 text-xs leading-relaxed text-zinc-300">{rv.quote}</p>
              </div>
            ))}
          </div>
          {count > 1 && (
            <div className="mt-4 flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setReviewIdx((c) => (c - 1 + count) % count)}
                aria-label="Previous review"
                className="flex h-7 w-7 items-center justify-center rounded-full border border-white/20 text-zinc-300 transition hover:border-[#95F62B] hover:text-[#95F62B]"
              >
                <ArrowLeft size={12} />
              </button>
              <button
                type="button"
                onClick={() => setReviewIdx((c) => (c + 1) % count)}
                aria-label="Next review"
                className="flex h-7 w-7 items-center justify-center rounded-full border border-white/20 text-zinc-300 transition hover:border-[#95F62B] hover:text-[#95F62B]"
              >
                <ArrowRight size={12} />
              </button>
            </div>
          )}
        </div>
      )
    }

    case 'marquee-strip': {
      const items: string[] = Array.isArray(p.items) ? p.items : []
      const doubled = [...items, ...items]
      return (
        <div
          className="-mx-4 -rotate-1 overflow-hidden py-3 shadow-lg"
          style={{
            backgroundColor: String(p.bgColor || '#FFFFFF'),
            color: String(p.textColor || '#0B0D0C'),
          }}
        >
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1 px-4 text-sm font-extrabold tracking-tight sm:text-base">
            {doubled.slice(0, 7).map((it, idx) => (
              <span key={idx} className="inline-flex items-center gap-4">
                <span>{it}</span>
                <span style={{ color: String(p.accentColor || '#8CE91E') }}>✦</span>
              </span>
            ))}
          </div>
        </div>
      )
    }

    case 'creatix-footer':
      return (
        <div className="space-y-8 text-left">
          {/* Top Get in Touch CTA */}
          <div className={`grid items-center gap-6 ${isMobile ? 'grid-cols-1' : 'md:grid-cols-12'}`}>
            <div className={`${isMobile ? '' : 'md:col-span-7'} space-y-3`}>
              <h2 className="text-2xl font-extrabold text-white sm:text-3xl">
                {String(p.ctaHeading || 'Get in Touch Today!')}
              </h2>
              {p.ctaSubtitle && (
                <p className="max-w-md text-xs leading-relaxed text-zinc-400">{String(p.ctaSubtitle)}</p>
              )}
              <form
                onSubmit={(e) => submitQuickEmail(e, 'Creatix Get in Touch', emailInput, () => setEmailInput(''))}
                className="flex max-w-sm items-center rounded-full border border-white/15 bg-[#161917] p-1.5"
              >
                <input
                  type="email"
                  required
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder={String(p.inputPlaceholder || 'Enter your email')}
                  className="min-w-0 flex-1 bg-transparent px-3.5 text-xs text-white placeholder:text-zinc-500 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={sendingEmail}
                  className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#95F62B] px-4 py-2 text-[11px] font-extrabold text-[#0B0D0C] transition hover:brightness-95"
                >
                  {sendingEmail ? <Loader2 size={12} className="animate-spin" /> : null}
                  {String(p.buttonLabel || 'Send Now')}
                </button>
              </form>
              {emailSuccess && (
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#95F62B]">
                  <CheckCircle2 size={13} /> Thanks! We&apos;ll reach out shortly.
                </p>
              )}
            </div>

            <div className={`${isMobile ? 'justify-center' : 'md:col-span-5 justify-end'} flex`}>
              <img
                src={safeImg(p.personImageUrl, '/images/pages/creatix-cta.jpg')}
                alt="Contact Specialist"
                loading="lazy"
                className="h-52 w-52 rounded-2xl object-contain sm:h-60 sm:w-60"
              />
            </div>
          </div>

          {/* Bright Neon-Lime Rounded Footer Card */}
          <footer className="rounded-[28px] bg-[#8AE822] p-6 text-[#0B0D0C] sm:p-8">
            <div className={`grid gap-4 pb-5 border-b border-black/10 ${isMobile ? 'grid-cols-1' : 'md:grid-cols-12 items-center'}`}>
              <div className={isMobile ? '' : 'md:col-span-4'}>
                <span className="text-xl font-extrabold tracking-tight">{String(p.brandName || 'Creatix')}</span>
              </div>
              <p className={`${isMobile ? '' : 'md:col-span-8'} text-xs leading-relaxed text-[#0B0D0C]/80`}>
                {String(p.brandTagline || '')}
              </p>
            </div>

            <div className={`mt-6 grid gap-6 text-xs ${isMobile ? 'grid-cols-2' : 'sm:grid-cols-4'}`}>
              <div className="space-y-2">
                <p className="font-extrabold uppercase text-[10px] tracking-wider">Company</p>
                <ul className="space-y-1.5 text-[#0B0D0C]/80">
                  <li><a href="#about" onClick={prevent} className="hover:underline">About Us</a></li>
                  <li><a href="#team" onClick={prevent} className="hover:underline">Our Team</a></li>
                  <li><a href="#reviews" onClick={prevent} className="hover:underline">Client Reviews</a></li>
                </ul>
              </div>
              <div className="space-y-2">
                <p className="font-extrabold uppercase text-[10px] tracking-wider">Services</p>
                <ul className="space-y-1.5 text-[#0B0D0C]/80">
                  <li><a href="#services" onClick={prevent} className="hover:underline">UI/UX Design</a></li>
                  <li><a href="#services" onClick={prevent} className="hover:underline">Web Development</a></li>
                  <li><a href="#services" onClick={prevent} className="hover:underline">Motion &amp; 3D</a></li>
                </ul>
              </div>
              <div className="space-y-2">
                <p className="font-extrabold uppercase text-[10px] tracking-wider">Resources</p>
                <ul className="space-y-1.5 text-[#0B0D0C]/80">
                  <li><a href="#showcase" onClick={prevent} className="hover:underline">Case Studies</a></li>
                  <li><a href="#services" onClick={prevent} className="hover:underline">Design Process</a></li>
                  <li><a href="#contact" onClick={prevent} className="hover:underline">Book a Call</a></li>
                </ul>
              </div>
              <div className="col-span-2 space-y-2 sm:col-span-1">
                <p className="font-extrabold uppercase text-[10px] tracking-wider">Subscribe to Newsletter</p>
                <form
                  onSubmit={(e) =>
                    submitQuickEmail(e, 'Creatix Newsletter', newsletterInput, () => setNewsletterInput(''))
                  }
                  className="space-y-2"
                >
                  <input
                    type="email"
                    value={newsletterInput}
                    onChange={(e) => setNewsletterInput(e.target.value)}
                    placeholder="Email address"
                    className="w-full rounded-full bg-white/90 px-3 py-1.5 text-[11px] text-[#0B0D0C] placeholder:text-neutral-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="rounded-full bg-[#0B0D0C] px-4 py-1.5 text-[10px] font-bold text-white hover:bg-neutral-800"
                  >
                    Sign Up
                  </button>
                </form>
              </div>
            </div>

            <div className="mt-6 border-t border-black/10 pt-4 text-center text-[11px] font-medium text-[#0B0D0C]/70 sm:text-left">
              {String(p.copyrightText || '© 2026 Creatix Studio. All rights reserved.')}
            </div>
          </footer>
        </div>
      )

    /* ═══════════════════════════════════════════════════════════
       3. PASTEL PINK PLAYFUL UGC CREATOR WIDGETS
       ═══════════════════════════════════════════════════════════ */
    case 'ugc-hero': {
      const navLinks: { label: string; href: string }[] = Array.isArray(p.navLinks) ? p.navLinks : []
      return (
        <div className="relative overflow-hidden">
          {/* Top subtle nav */}
          <nav className="relative z-20 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3.5 text-[11px] font-medium text-[#B0617A] sm:gap-5">
              {navLinks.map((lk, idx) => (
                <a
                  key={idx}
                  href={previewMode ? undefined : safeHref(lk.href)}
                  onClick={prevent}
                  className="transition hover:text-[#E25A8B]"
                >
                  {lk.label}
                </a>
              ))}
            </div>
            {p.ctaLabel && (
              <a
                href={previewMode ? undefined : safeHref(p.ctaHref)}
                onClick={prevent}
                className="rounded-full bg-white px-4 py-1.5 text-[11px] font-bold text-[#DF5686] shadow-2xs transition hover:scale-102"
              >
                {String(p.ctaLabel)}
              </a>
            )}
          </nav>

          {/* Top-right floating mini frame + cloud */}
          {!isMobile && (
            <div className="pointer-events-none absolute top-7 right-36 z-10 flex items-end">
              <img
                src={safeImg(p.topSmallPhotoUrl, '/images/pages/ugc-flatlay.svg')}
                alt="UGC flatlay"
                loading="lazy"
                className="-rotate-6 h-16 w-12 rounded-xl border-2 border-white object-cover shadow-sm"
              />
              <FluffyCloud className="-ml-5 h-10 w-24" />
            </div>
          )}

          {/* Center Groovy Title & Bio */}
          <div className="relative z-20 mx-auto mt-10 max-w-xl py-6 text-center sm:mt-14 sm:py-10">
            <h1
              className={`font-bold leading-[0.9] tracking-tight text-[#F66C9B] select-none ${
                isMobile ? 'text-5xl' : 'text-6xl sm:text-[82px]'
              }`}
              style={{ fontFamily: "'DynaPuff', cursive, sans-serif" }}
            >
              <span className="block -translate-x-5 sm:-translate-x-10">{String(p.titleLine1 || 'your')}</span>
              <span className="block translate-x-5 sm:translate-x-10">{String(p.titleLine2 || 'name')}</span>
            </h1>

            <p className="mx-auto mt-5 max-w-xs text-[11px] leading-relaxed text-[#9C5C71] sm:max-w-sm sm:text-xs">
              {String(p.subtitle || '')}
            </p>
          </div>

          {/* Left & Right Tilted Creator Polaroid Frames + Clouds */}
          <div className="relative z-10 mt-2 flex items-end justify-between gap-4">
            <div className="relative flex items-end">
              <img
                src={safeImg(p.leftPhotoUrl, '/images/pages/ugc-lifestyle.jpg')}
                alt="Creator lifestyle"
                loading="lazy"
                className={`relative z-10 -rotate-6 rounded-2xl border-4 border-white object-cover shadow-md ${
                  isMobile ? 'h-32 w-24' : 'h-44 w-32 sm:h-52 sm:w-36'
                }`}
              />
              <FluffyCloud className="relative z-0 -ml-14 h-16 w-36 sm:h-24 sm:w-52" />
            </div>

            <div className="relative flex flex-col items-end">
              <img
                src={safeImg(p.rightPhotoUrl, '/images/pages/ugc-botanical.svg')}
                alt="Aesthetic content"
                loading="lazy"
                className={`relative z-10 mr-4 rotate-6 rounded-2xl border-4 border-white object-cover shadow-md ${
                  isMobile ? 'h-24 w-18' : 'h-32 w-24 sm:h-36 sm:w-26'
                }`}
              />
              <FluffyCloud className="-mt-6 h-14 w-32 sm:h-20 sm:w-44" />
            </div>
          </div>
        </div>
      )
    }

    case 'ugc-hello-avatar':
      return (
        <div className="flex flex-col items-center justify-center py-2">
          <span
            className="-rotate-8 mb-1 inline-block text-3xl font-bold text-[#F66C9B] sm:text-4xl"
            style={{ fontFamily: "'DynaPuff', cursive, sans-serif" }}
          >
            {String(p.greeting || 'hello!')}
          </span>
          <img
            src={safeImg(p.avatarUrl, '/images/pages/ugc-portrait.jpg')}
            alt={String(p.alt || 'Creator portrait')}
            loading="lazy"
            className="h-56 w-56 rounded-full object-cover shadow-sm sm:h-68 sm:w-68"
          />
        </div>
      )

    case 'ugc-stats-brands': {
      const stats: { count: string; platform: string; handle: string }[] = Array.isArray(p.stats) ? p.stats : []
      const brands: string[] = Array.isArray(p.brandNames) ? p.brandNames : []
      const row1 = brands.slice(0, 6)
      const row2 = brands.slice(6, 11)
      return (
        <div className="text-white">
          {/* 4 Social Reach Counters */}
          <div className={`grid gap-6 text-center ${isMobile ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-4'}`}>
            {stats.map((st, idx) => (
              <div key={idx}>
                <p className="text-2xl font-extrabold leading-tight sm:text-3xl">{st.count}</p>
                <p className="text-sm font-bold sm:text-base">{st.platform}</p>
                <p className="mt-0.5 text-[11px] text-white/85">{st.handle}</p>
              </div>
            ))}
          </div>

          {/* Brands Worked With + Staggered White Circles */}
          <div className={`mt-11 flex items-center justify-between gap-6 ${isMobile ? 'flex-col text-center' : 'flex-col md:flex-row text-left'}`}>
            <div className="shrink-0">
              <p className="text-2xl font-extrabold leading-none sm:text-3xl">
                {String(p.brandsTitle || 'brands')}
              </p>
              <p className="mt-1 text-xs font-medium text-white/90">
                {String(p.brandsSubtitle || "i've worked with")}
              </p>
            </div>

            <div className="space-y-3">
              <div className="flex flex-wrap justify-center gap-3 sm:gap-4">
                {row1.map((b, i) => (
                  <div
                    key={i}
                    title={b}
                    className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-[9px] font-bold tracking-wider text-[#FC6E9E]/75 uppercase shadow-2xs sm:h-12 sm:w-12"
                  >
                    {b}
                  </div>
                ))}
              </div>
              {row2.length > 0 && (
                <div className="flex flex-wrap justify-center gap-3 sm:pl-6 sm:gap-4">
                  {row2.map((b, i) => (
                    <div
                      key={i}
                      title={b}
                      className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-[9px] font-bold tracking-wider text-[#FC6E9E]/75 uppercase shadow-2xs sm:h-12 sm:w-12"
                    >
                      {b}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )
    }

    case 'ugc-testimonials': {
      const quotes: { quote: string; brand: string }[] = Array.isArray(p.quotes) ? p.quotes : []
      return (
        <div className={`grid items-center gap-8 ${isMobile ? 'grid-cols-1' : 'md:grid-cols-12'}`}>
          {/* Left Client Quotes */}
          <div className={`${isMobile ? '' : 'md:col-span-7'} space-y-5 text-left`}>
            {quotes.map((q, idx) => (
              <div key={idx}>
                <p className="text-[11px] leading-relaxed text-[#7F636C] sm:text-xs">&ldquo;{q.quote}&rdquo;</p>
                {q.brand && <p className="mt-1.5 text-xs font-extrabold text-[#A05C73]">{q.brand}</p>}
              </div>
            ))}
          </div>

          {/* Right Heading + Cloud & Vertical Phone Collage */}
          <div className={`${isMobile ? 'items-center' : 'md:col-span-5 items-end'} flex flex-col`}>
            <div className={isMobile ? 'text-center' : 'text-right'}>
              <span className="block text-lg font-medium leading-tight text-[#D789A0] sm:text-xl">
                {String(p.headingLine1 || 'hear from')}
              </span>
              <span className="block text-2xl font-extrabold leading-tight text-[#CA728D] sm:text-3xl">
                {String(p.headingLine2 || 'my clients')}
              </span>
            </div>

            <div className="relative mt-5 flex w-full items-end justify-center pt-4 md:justify-end">
              <FluffyCloud color="#FADCE5" className="pointer-events-none absolute right-0 bottom-0 h-36 w-72 sm:h-44 sm:w-80" />
              <img
                src={safeImg(p.smallPhotoUrl, '/images/pages/ugc-lifestyle.jpg')}
                alt="Client collaboration"
                loading="lazy"
                className="relative z-10 -mr-4 mb-24 h-28 w-18 rounded-2xl border-[3px] border-white object-cover shadow-md sm:h-32 sm:w-20"
              />
              <img
                src={safeImg(p.mainPhotoUrl, '/images/pages/ugc-clients.jpg')}
                alt="Happy clients"
                loading="lazy"
                className="relative z-10 h-56 w-36 rounded-[22px] border-4 border-white object-cover shadow-lg sm:h-68 sm:w-42"
              />
            </div>
          </div>
        </div>
      )
    }

    case 'ugc-learn-more': {
      const links: { label: string; href: string }[] = Array.isArray(p.links) ? p.links : []
      return (
        <div className="relative overflow-hidden py-6 text-center sm:py-10">
          {/* Top-left mini frame + cloud */}
          {!isMobile && (
            <div className="pointer-events-none absolute top-0 left-8 flex items-end">
              <FluffyCloud className="h-10 w-24" />
              <img
                src={safeImg(p.topPhotoUrl, '/images/pages/ugc-flatlay.svg')}
                alt="Skincare flatlay"
                loading="lazy"
                className="-ml-6 -rotate-6 h-16 w-12 rounded-xl border-2 border-white object-cover shadow-sm"
              />
            </div>
          )}

          {/* Center Groovy Title + Links + Pill Button */}
          <div className="relative z-20 mx-auto max-w-md py-4">
            <h2
              className={`font-bold leading-[0.94] text-[#F66C9B] ${isMobile ? 'text-4xl' : 'text-5xl sm:text-6xl'}`}
              style={{ fontFamily: "'DynaPuff', cursive, sans-serif" }}
            >
              <span className="block">{String(p.titleLine1 || 'learn')}</span>
              <span className="block">{String(p.titleLine2 || 'more')}</span>
            </h2>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-4 text-[11px] font-medium text-[#A35E75]">
              {links.map((lk, idx) => (
                <a key={idx} href={previewMode ? undefined : safeHref(lk.href)} onClick={prevent} className="hover:text-[#E25A8B]">
                  {lk.label}
                </a>
              ))}
            </div>

            {p.ctaLabel && (
              <div className="mt-4">
                <a
                  href={previewMode ? undefined : safeHref(p.ctaHref)}
                  onClick={prevent}
                  className="inline-flex rounded-full bg-white px-6 py-2 text-xs font-bold text-[#DF5686] shadow-2xs transition hover:scale-102"
                >
                  {String(p.ctaLabel)}
                </a>
              </div>
            )}
          </div>

          {/* Bottom-left Brush Frame & Right Ring-Light Frame */}
          <div className="relative z-10 mt-2 flex items-end justify-between gap-4">
            <div className="relative flex items-end">
              <img
                src={safeImg(p.bottomLeftPhotoUrl, '/images/pages/ugc-brush.jpg')}
                alt="Beauty UGC"
                loading="lazy"
                className={`relative z-10 -rotate-3 rounded-2xl border-4 border-white object-cover shadow-md ${
                  isMobile ? 'h-24 w-18' : 'h-32 w-24'
                }`}
              />
              <FluffyCloud className="-ml-10 h-14 w-32 sm:h-20 sm:w-44" />
            </div>

            <div className="relative flex items-end">
              <FluffyCloud className="-mr-10 h-14 w-32 sm:h-18 sm:w-40" />
              <img
                src={safeImg(p.rightPhotoUrl, '/images/pages/ugc-ringlight.svg')}
                alt="Creator studio ringlight"
                loading="lazy"
                className={`relative z-10 rotate-6 rounded-2xl border-4 border-white object-cover shadow-md ${
                  isMobile ? 'h-26 w-18' : 'h-36 w-24'
                }`}
              />
            </div>
          </div>
        </div>
      )
    }

    case 'ugc-contact':
      return (
        <div className="space-y-4 text-left">
          <h2
            className={`font-bold leading-[0.95] text-[#F66C9B] whitespace-pre-line ${
              isMobile ? 'text-4xl' : 'text-4xl sm:text-5xl'
            }`}
            style={{ fontFamily: "'DynaPuff', cursive, sans-serif" }}
          >
            {String(p.heading || 'get in\ntouch!')}
          </h2>

          <div className="space-y-3 pt-1">
            <div>
              <p className="text-sm font-extrabold text-[#E57399]">{String(p.emailLabel || 'email')}</p>
              <a
                href={previewMode ? undefined : `mailto:${String(p.emailValue || 'yourname@gmail.com')}`}
                onClick={prevent}
                className="text-xs text-[#8E6B76] hover:underline"
              >
                {String(p.emailValue || 'yourname@gmail.com')}
              </a>
            </div>

            <div>
              <p className="text-sm font-extrabold text-[#E57399]">{String(p.phoneLabel || 'phone')}</p>
              <p className="text-xs text-[#8E6B76]">{String(p.phoneValue || 'yourname@gmail.com')}</p>
            </div>
          </div>

          <UgcSocialIcons
            previewMode={previewMode}
            facebookHref={p.facebookHref}
            instagramHref={p.instagramHref}
            tiktokHref={p.tiktokHref}
            youtubeHref={p.youtubeHref}
          />
        </div>
      )

    /* ═══════════════════════════════════════════════════════════
       4. PHOTOGRAPHER X — MONOCHROME PHOTOGRAPHY STUDIO WIDGETS
       ═══════════════════════════════════════════════════════════ */
    case 'photo-hero': {
      const navLinks: { label: string; href: string }[] = Array.isArray(p.navLinks)
        ? p.navLinks
        : [
            { label: 'Home', href: '#top' },
            { label: 'About', href: '#about' },
            { label: 'Albums', href: '#albums' },
            { label: 'Store', href: '#albums' },
            { label: 'Pages ▾', href: '#services' },
            { label: 'Cart (0)', href: '#contact' },
          ]

      return (
        <div className="relative text-left text-white">
          {/* Top Integrated Navbar */}
          <nav className="relative z-20 flex flex-wrap items-center justify-between gap-4 py-3">
            <a
              href={previewMode ? undefined : '#top'}
              onClick={prevent}
              className="inline-flex items-center gap-2.5 text-sm font-medium tracking-tight text-white"
            >
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-white/20 bg-white/[0.04]">
                <Camera size={15} strokeWidth={1.8} className="text-white" />
              </span>
              <span>{String(p.brandName || 'Photographer X')}</span>
            </a>

            <div className={`flex flex-wrap items-center ${isMobile ? 'gap-3.5 text-[11px]' : 'gap-6 text-[12.5px]'}`}>
              {navLinks.map((lk, idx) => (
                <a
                  key={idx}
                  href={previewMode ? undefined : safeHref(lk.href)}
                  onClick={prevent}
                  className="font-normal text-neutral-300 transition hover:text-white"
                >
                  {lk.label}
                </a>
              ))}
            </div>

            {p.navCtaLabel && (
              <a
                href={previewMode ? undefined : safeHref(p.navCtaHref)}
                onClick={prevent}
                className="rounded-full bg-white px-5 py-2 text-xs font-semibold text-[#0A0A0A] transition hover:bg-neutral-200"
              >
                {String(p.navCtaLabel)}
              </a>
            )}
          </nav>

          {/* Split Editorial Hero */}
          <div
            className={`grid items-center gap-8 pt-4 ${
              isMobile ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-12 md:gap-6'
            }`}
          >
            <div className={`${isMobile ? 'py-6' : 'py-10 md:col-span-6 md:py-16'} relative z-10`}>
              <span aria-hidden="true" className="mb-6 block h-[1.5px] w-11 bg-white/85" />
              <h1
                className={`font-medium leading-[1.15] tracking-[-0.025em] text-white whitespace-pre-line ${
                  isMobile ? 'text-3xl' : 'text-3xl sm:text-[42px]'
                }`}
              >
                {String(p.heading || "I'm John Carter, a\nproduct photographer\nfrom San Francisco, CA")}
              </h1>
              {p.subtitle && (
                <p className="mt-4 max-w-md text-xs leading-[1.7] text-[#8E8E93] sm:text-[13.5px]">
                  {String(p.subtitle)}
                </p>
              )}
              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                {p.primaryLabel && (
                  <a
                    href={previewMode ? undefined : safeHref(p.primaryHref)}
                    onClick={prevent}
                    className="rounded-full bg-white px-6 py-3 text-xs font-semibold text-[#0A0A0A] transition hover:bg-neutral-200"
                  >
                    {String(p.primaryLabel)}
                  </a>
                )}
                {p.secondaryLabel && (
                  <a
                    href={previewMode ? undefined : safeHref(p.secondaryHref)}
                    onClick={prevent}
                    className="rounded-full border border-white/10 bg-[#232323] px-6 py-3 text-xs font-medium text-white/95 transition hover:bg-[#303030]"
                  >
                    {String(p.secondaryLabel)}
                  </a>
                )}
              </div>
            </div>

            <div className={`${isMobile ? '' : 'md:col-span-6'} relative overflow-hidden`}>
              <div className="relative mx-auto max-w-md md:max-w-none">
                <img
                  src={safeImg(p.heroPhotoUrl, '/images/pages/photo-hero-photographer.jpg')}
                  alt={String(p.brandName || 'Photographer X')}
                  className={`w-full object-cover object-top grayscale contrast-110 ${
                    isMobile ? 'h-[360px]' : 'h-[430px] sm:h-[500px]'
                  }`}
                />
                {/* Seamless studio vignette blending into #0A0A0A */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-[#0A0A0A] via-[#0A0A0A]/40 to-transparent"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-[#0A0A0A] to-transparent"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#0A0A0A] via-[#0A0A0A]/50 to-transparent"
                />
              </div>
            </div>
          </div>
        </div>
      )
    }

    case 'photo-latest-work': {
      const campaigns: {
        camera: string
        location: string
        date: string
        title: string
        description: string
        imageUrl: string
        href?: string
      }[] = Array.isArray(p.campaigns) ? p.campaigns : []

      return (
        <div className="text-left text-white">
          <div className="mb-9 flex flex-wrap items-center justify-between gap-4">
            <h2
              className={`font-medium tracking-[-0.02em] text-white ${
                isMobile ? 'text-2xl' : 'text-2xl sm:text-[32px]'
              }`}
            >
              <span>{String(p.heading || 'Browse my latest work')}</span>
              <span aria-hidden="true" className="ml-2.5 inline-block h-[1.5px] w-11 bg-white/80 align-baseline" />
            </h2>

            {p.ctaLabel && (
              <a
                href={previewMode ? undefined : safeHref(p.ctaHref)}
                onClick={prevent}
                className="rounded-full border border-white/[0.08] bg-[#242424] px-5 py-2.5 text-xs font-medium text-white/90 transition hover:bg-[#313131]"
              >
                {String(p.ctaLabel)}
              </a>
            )}
          </div>

          <div className={`grid gap-6 ${isMobile ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'}`}>
            {campaigns.map((item, idx) => (
              <a
                key={idx}
                href={previewMode ? undefined : safeHref(item.href || '#albums')}
                onClick={prevent}
                className="group relative block aspect-square overflow-hidden border border-white/[0.06] bg-[#101010]"
              >
                <img
                  src={safeImg(item.imageUrl, '/images/pages/photo-work-appletv.jpg')}
                  alt={item.title}
                  loading="lazy"
                  className="h-full w-full object-cover grayscale contrast-115 transition-transform duration-700 group-hover:scale-105"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/80 via-black/15 to-black/90"
                />

                {/* Top EXIF Metadata Bar */}
                <div className="absolute inset-x-0 top-0 flex flex-wrap items-center gap-x-4 gap-y-1.5 p-5 text-[11px] font-medium text-white/85 sm:p-6">
                  {item.camera && (
                    <span className="inline-flex items-center gap-1.5">
                      <Camera size={12.5} className="text-white/75" />
                      <span>{item.camera}</span>
                    </span>
                  )}
                  {item.location && (
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin size={12.5} className="text-white/75" />
                      <span>{item.location}</span>
                    </span>
                  )}
                  {item.date && (
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar size={12.5} className="text-white/75" />
                      <span>{item.date}</span>
                    </span>
                  )}
                </div>

                {/* Bottom Campaign Title & Copy */}
                <div className="absolute inset-x-0 bottom-0 p-6 sm:p-7">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-lg font-semibold tracking-tight text-white sm:text-xl">{item.title}</h3>
                    <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white opacity-0 transition group-hover:opacity-100">
                      <ArrowUpRight size={13} />
                    </span>
                  </div>
                  {item.description && (
                    <p className="mt-2 line-clamp-2 max-w-md text-xs leading-relaxed text-[#A1A1A6]">
                      {item.description}
                    </p>
                  )}
                </div>
              </a>
            ))}
          </div>
        </div>
      )
    }

    case 'photo-about-collage':
      return (
        <div
          className={`grid items-start gap-8 text-left text-white ${
            isMobile ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-12 md:gap-10'
          }`}
        >
          {/* Left Staggered Portraits */}
          <div className={`${isMobile ? '' : 'md:col-span-6'} space-y-7`}>
            <div className="overflow-hidden bg-[#121212] shadow-2xl">
              <img
                src={safeImg(p.topLeftPhotoUrl, '/images/pages/photo-about-rig.jpg')}
                alt="Photographer operating cinema rig"
                loading="lazy"
                className="aspect-square w-full object-cover grayscale contrast-110"
              />
            </div>

            <div className={`ml-auto overflow-hidden bg-[#121212] shadow-xl ${isMobile ? 'w-full' : 'w-[82%]'}`}>
              <img
                src={safeImg(p.bottomLeftPhotoUrl, '/images/pages/photo-about-candid.jpg')}
                alt="Photographer candid studio portrait"
                loading="lazy"
                className="aspect-[4/3] w-full object-cover grayscale contrast-110"
              />
            </div>
          </div>

          {/* Right Editorial Bio + Recessed Dark Studio Portrait */}
          <div className={`${isMobile ? '' : 'md:col-span-6'} flex flex-col justify-between`}>
            <div className={`${isMobile ? 'py-2' : 'py-6 md:px-4 md:py-10'}`}>
              <span aria-hidden="true" className="mb-4 block h-[1.5px] w-10 bg-white/80" />
              <h2
                className={`font-medium tracking-[-0.02em] text-white ${
                  isMobile ? 'text-2xl' : 'text-2xl sm:text-[32px]'
                }`}
              >
                {String(p.heading || 'About me')}
              </h2>
              <p className="mt-4 text-xs leading-[1.8] text-[#B0B0B5] sm:text-[13.5px]">
                {String(p.description || '')}
              </p>
              {p.ctaLabel && (
                <a
                  href={previewMode ? undefined : safeHref(p.ctaHref)}
                  onClick={prevent}
                  className="mt-7 inline-flex items-center rounded-full bg-white px-6 py-2.5 text-xs font-semibold text-[#0A0A0A] transition hover:bg-neutral-200"
                >
                  {String(p.ctaLabel)}
                </a>
              )}
            </div>

            <div className="mt-6 border border-white/[0.04] bg-[#0B0B0B] p-5 sm:p-8">
              <img
                src={safeImg(p.bottomRightPhotoUrl, '/images/pages/photo-about-studio.jpg')}
                alt="Photographer inspecting DSLR in dark studio"
                loading="lazy"
                className="mx-auto aspect-[4/4.3] w-full max-w-sm object-cover object-top grayscale contrast-115"
              />
            </div>
          </div>
        </div>
      )

    case 'photo-services': {
      const services: {
        number: string
        title: string
        description: string
        deliverables: string
        priceTag: string
      }[] = Array.isArray(p.services) ? p.services : []

      return (
        <div className="text-left text-white">
          <div className="mb-10 flex flex-wrap items-center justify-between gap-4">
            <h2
              className={`font-medium tracking-[-0.02em] text-white ${
                isMobile ? 'text-2xl' : 'text-2xl sm:text-[32px]'
              }`}
            >
              <span>{String(p.heading || 'My photography services')}</span>
              <span aria-hidden="true" className="ml-2.5 inline-block h-[1.5px] w-11 bg-white/80 align-baseline" />
            </h2>

            {p.ctaLabel && (
              <a
                href={previewMode ? undefined : safeHref(p.ctaHref)}
                onClick={prevent}
                className="rounded-full border border-white/[0.08] bg-[#242424] px-5 py-2.5 text-xs font-medium text-white/90 transition hover:bg-[#313131]"
              >
                {String(p.ctaLabel)}
              </a>
            )}
          </div>

          <div className={`grid gap-5 ${isMobile ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-3'}`}>
            {services.map((svc, idx) => (
              <div
                key={idx}
                className="group flex flex-col justify-between border border-white/[0.08] bg-[#131313] p-6 transition hover:border-white/25 hover:bg-[#181818] sm:p-7"
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-mono text-xs tracking-widest text-neutral-500">
                      /{svc.number || `0${idx + 1}`}
                    </span>
                    {svc.priceTag && (
                      <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] font-medium text-neutral-200">
                        {svc.priceTag}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-6 text-lg font-semibold tracking-tight text-white">{svc.title}</h3>
                  <p className="mt-3 text-xs leading-[1.75] text-[#9A9A9E]">{svc.description}</p>
                </div>

                <div className="mt-7 border-t border-white/[0.07] pt-4">
                  <p className="flex items-center gap-2 text-[11px] font-medium text-neutral-300">
                    <Aperture size={13} className="shrink-0 text-white/70" />
                    <span>{svc.deliverables}</span>
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )
    }

    case 'photo-albums-grid': {
      const albums: {
        title: string
        category: string
        exif: string
        tag: string
        imageUrl: string
      }[] = Array.isArray(p.albums) ? p.albums : []

      const categories = ['All', ...Array.from(new Set(albums.map((a) => a.category).filter(Boolean)))]
      const visibleAlbums =
        albumCategory === 'All' ? albums : albums.filter((a) => a.category === albumCategory)

      return (
        <div className="text-left text-white">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2
                className={`font-medium tracking-[-0.02em] text-white ${
                  isMobile ? 'text-2xl' : 'text-2xl sm:text-[32px]'
                }`}
              >
                <span>{String(p.heading || 'Featured albums & print store')}</span>
                <span aria-hidden="true" className="ml-2.5 inline-block h-[1.5px] w-11 bg-white/80 align-baseline" />
              </h2>
              {p.subtitle && <p className="mt-2 text-xs text-[#9E9EA4] sm:text-[13px]">{String(p.subtitle)}</p>}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {categories.map((cat) => {
                const active = albumCategory === cat
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setAlbumCategory(cat)}
                    className={`rounded-full px-4 py-1.5 text-xs font-medium transition ${
                      active
                        ? 'bg-white text-[#0A0A0A]'
                        : 'border border-white/10 bg-[#252525] text-neutral-300 hover:bg-[#323232] hover:text-white'
                    }`}
                  >
                    {cat}
                  </button>
                )
              })}
            </div>
          </div>

          <div className={`grid gap-5 ${isMobile ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'}`}>
            {visibleAlbums.map((alb, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setLightboxAlbum(alb)}
                className="group relative flex flex-col overflow-hidden border border-white/[0.08] bg-[#0F0F0F] text-left transition hover:border-white/25"
              >
                <div className="relative aspect-square w-full overflow-hidden bg-black">
                  <img
                    src={safeImg(alb.imageUrl, '/images/pages/photo-album-watch.jpg')}
                    alt={alb.title}
                    loading="lazy"
                    className="h-full w-full object-cover grayscale contrast-115 transition-transform duration-700 group-hover:scale-105"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/40"
                  />
                  <span className="absolute top-3.5 left-3.5 rounded-full border border-white/15 bg-black/65 px-2.5 py-1 text-[10px] font-medium text-white/90 backdrop-blur-xs">
                    {alb.category}
                  </span>
                  <span className="absolute top-3.5 right-3.5 inline-flex h-7 w-7 items-center justify-center rounded-full bg-black/65 text-white/85 opacity-0 transition group-hover:opacity-100">
                    <Maximize2 size={12.5} />
                  </span>
                </div>

                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <h3 className="text-sm font-semibold text-white">{alb.title}</h3>
                    <p className="mt-1 text-[11px] text-[#8E8E93]">{alb.exif}</p>
                  </div>
                  {alb.tag && (
                    <div className="mt-3 flex items-center justify-between border-t border-white/[0.07] pt-2.5 text-[11px] font-medium text-neutral-300">
                      <span>{alb.tag}</span>
                      <span className="text-white/70 group-hover:text-white">Inspect →</span>
                    </div>
                  )}
                </div>
              </button>
            ))}
          </div>

          {/* Interactive Full-Frame Monochrome Lightbox */}
          {lightboxAlbum && (
            <div
              role="dialog"
              aria-modal="true"
              aria-label={lightboxAlbum.title}
              onClick={() => setLightboxAlbum(null)}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="relative w-full max-w-2xl overflow-hidden border border-white/15 bg-[#111111] shadow-2xl"
              >
                <button
                  type="button"
                  onClick={() => setLightboxAlbum(null)}
                  aria-label="Close preview"
                  className="absolute top-4 right-4 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-black/75 text-white transition hover:bg-white hover:text-black"
                >
                  <X size={16} />
                </button>
                <img
                  src={safeImg(lightboxAlbum.imageUrl, '/images/pages/photo-album-watch.jpg')}
                  alt={lightboxAlbum.title}
                  className="max-h-[68vh] w-full object-contain bg-black grayscale contrast-115"
                />
                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 p-5">
                  <div>
                    <span className="text-[10px] font-semibold tracking-widest text-neutral-400 uppercase">
                      {lightboxAlbum.category}
                    </span>
                    <h4 className="mt-0.5 text-base font-semibold text-white">{lightboxAlbum.title}</h4>
                    <p className="mt-1 text-xs text-neutral-400">{lightboxAlbum.exif}</p>
                  </div>
                  <a
                    href={previewMode ? undefined : '#contact'}
                    onClick={(e) => {
                      if (previewMode) e.preventDefault()
                      setLightboxAlbum(null)
                    }}
                    className="rounded-full bg-white px-5 py-2 text-xs font-semibold text-[#0A0A0A] transition hover:bg-neutral-200"
                  >
                    {lightboxAlbum.tag || 'Inquire Licensing'}
                  </a>
                </div>
              </div>
            </div>
          )}
        </div>
      )
    }

    case 'photo-testimonials': {
      const reviews: {
        quote: string
        author: string
        role: string
        location?: string
        avatarUrl: string
      }[] = Array.isArray(p.reviews) ? p.reviews : []
      const brands: string[] = Array.isArray(p.partnerBrands) ? p.partnerBrands : []
      const safeIdx = reviews.length > 0 ? reviewIdx % reviews.length : 0
      const current = reviews[safeIdx]

      return (
        <div className="text-left text-white">
          <div className="mb-9 flex flex-wrap items-center justify-between gap-4">
            <h2
              className={`font-medium tracking-[-0.02em] text-white ${
                isMobile ? 'text-2xl' : 'text-2xl sm:text-[32px]'
              }`}
            >
              <span>{String(p.heading || 'What my clients say')}</span>
              <span aria-hidden="true" className="ml-2.5 inline-block h-[1.5px] w-11 bg-white/80 align-baseline" />
            </h2>

            {reviews.length > 1 && (
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  aria-label="Previous testimonial"
                  onClick={() => setReviewIdx((i) => (i - 1 + reviews.length) % reviews.length)}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-[#1C1C1C] text-white transition hover:bg-white hover:text-[#0A0A0A]"
                >
                  <ArrowLeft size={15} />
                </button>
                <button
                  type="button"
                  aria-label="Next testimonial"
                  onClick={() => setReviewIdx((i) => (i + 1) % reviews.length)}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-[#1C1C1C] text-white transition hover:bg-white hover:text-[#0A0A0A]"
                >
                  <ArrowRight size={15} />
                </button>
              </div>
            )}
          </div>

          {current && (
            <div className="border border-white/[0.08] bg-[#121212] p-6 sm:p-10">
              <div
                className={`grid items-center gap-7 ${
                  isMobile ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-12'
                }`}
              >
                <div className={`${isMobile ? '' : 'md:col-span-3'}`}>
                  <img
                    src={safeImg(current.avatarUrl, '/images/pages/photo-about-candid.jpg')}
                    alt={current.author}
                    loading="lazy"
                    className="aspect-square w-28 object-cover grayscale contrast-115 sm:w-full"
                  />
                </div>
                <div className={`${isMobile ? '' : 'md:col-span-9'}`}>
                  <div className="mb-4 flex items-center gap-1 text-white">
                    {[0, 1, 2, 3, 4].map((s) => (
                      <Star key={s} size={13} className="fill-white text-white" />
                    ))}
                  </div>
                  <blockquote className="text-sm leading-[1.8] font-normal text-neutral-200 sm:text-lg">
                    “{current.quote}”
                  </blockquote>
                  <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] pt-4">
                    <div>
                      <p className="text-sm font-semibold text-white">{current.author}</p>
                      <p className="text-xs text-[#8E8E93]">{current.role}</p>
                    </div>
                    {current.location && (
                      <span className="inline-flex items-center gap-1.5 text-[11px] text-neutral-400">
                        <MapPin size={12} /> {current.location}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {brands.length > 0 && (
            <div className="mt-10 border-t border-white/[0.07] pt-8">
              <p className="mb-5 text-[10px] font-semibold tracking-[0.22em] text-neutral-500 uppercase">
                Trusted by design-forward teams & studios
              </p>
              <div className="flex flex-wrap items-center justify-between gap-6">
                {brands.map((brand, idx) => (
                  <span
                    key={idx}
                    className="text-xs font-bold tracking-[0.24em] text-neutral-400 uppercase transition hover:text-white sm:text-sm"
                  >
                    {brand}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )
    }

    case 'photo-footer':
      return (
        <div className="text-left text-white">
          {/* Upper Studio Booking CTA Block */}
          <div className="border border-white/[0.08] bg-[#161616] p-6 sm:p-10">
            <div
              className={`grid items-center gap-8 ${
                isMobile ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-12'
              }`}
            >
              <div className={`${isMobile ? '' : 'md:col-span-7'}`}>
                <span aria-hidden="true" className="mb-4 block h-[1.5px] w-10 bg-white/80" />
                <h2
                  className={`font-medium leading-[1.18] tracking-[-0.02em] text-white whitespace-pre-line ${
                    isMobile ? 'text-2xl' : 'text-2xl sm:text-4xl'
                  }`}
                >
                  {String(p.ctaHeading || "Have a project in mind?\nLet's shoot together")}
                </h2>
                {p.ctaSubtitle && (
                  <p className="mt-3.5 max-w-lg text-xs leading-[1.75] text-[#9A9A9E] sm:text-[13.5px]">
                    {String(p.ctaSubtitle)}
                  </p>
                )}

                <form
                  onSubmit={(e) =>
                    submitQuickEmail(e, 'Photographer X Studio Inquiry', emailInput, () => setEmailInput(''))
                  }
                  className="mt-6 flex max-w-md flex-col gap-2.5 sm:flex-row"
                >
                  <input
                    type="email"
                    required
                    maxLength={180}
                    value={emailInput}
                    onChange={(e) => {
                      setEmailInput(e.target.value)
                      if (emailSuccess) setEmailSuccess(false)
                    }}
                    placeholder={String(p.inputPlaceholder || 'Enter your work email for rate card & dates')}
                    className="min-w-0 flex-1 rounded-full border border-white/12 bg-[#0C0C0C] px-5 py-3 text-xs text-white placeholder:text-neutral-500 focus:border-white/40 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={sendingEmail}
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-white px-6 py-3 text-xs font-semibold text-[#0A0A0A] transition hover:bg-neutral-200 disabled:opacity-60"
                  >
                    {sendingEmail ? <Loader2 size={14} className="animate-spin" /> : null}
                    <span>{String(p.buttonLabel || 'Get in touch')}</span>
                  </button>
                </form>

                {emailSuccess && (
                  <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400">
                    <CheckCircle2 size={14} /> Inquiry received — studio rate card & schedule will be sent shortly.
                  </p>
                )}
              </div>

              <div className={`${isMobile ? '' : 'md:col-span-5'} space-y-3.5 border-t border-white/[0.08] pt-6 md:border-t-0 md:border-l md:pt-0 md:pl-8`}>
                {p.availabilityText && (
                  <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-[11px] font-medium text-neutral-200">
                    <span className="h-2 w-2 rounded-full bg-emerald-400" />
                    <span>{String(p.availabilityText)}</span>
                  </div>
                )}

                <div className="space-y-3 pt-2 text-xs text-neutral-300">
                  {p.studioEmail && (
                    <a
                      href={previewMode ? undefined : `mailto:${String(p.studioEmail)}`}
                      onClick={prevent}
                      className="flex items-center gap-2.5 transition hover:text-white"
                    >
                      <Mail size={14} className="text-neutral-400" />
                      <span>{String(p.studioEmail)}</span>
                    </a>
                  )}
                  {p.studioPhone && (
                    <a
                      href={previewMode ? undefined : `tel:${String(p.studioPhone).replace(/\s+/g, '')}`}
                      onClick={prevent}
                      className="flex items-center gap-2.5 transition hover:text-white"
                    >
                      <Phone size={14} className="text-neutral-400" />
                      <span>{String(p.studioPhone)}</span>
                    </a>
                  )}
                  {p.studioLocation && (
                    <p className="flex items-center gap-2.5 text-neutral-400">
                      <MapPin size={14} className="shrink-0 text-neutral-400" />
                      <span>{String(p.studioLocation)}</span>
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Complete Multi-Column Photographer X Footer */}
          <footer className="mt-14 border-t border-white/10 pt-12">
            <div
              className={`grid gap-8 ${
                isMobile ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2 md:grid-cols-12'
              }`}
            >
              <div className={`${isMobile ? '' : 'md:col-span-5'} space-y-4`}>
                <a
                  href={previewMode ? undefined : '#top'}
                  onClick={prevent}
                  className="inline-flex items-center gap-2.5 text-sm font-medium tracking-tight text-white"
                >
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-white/20 bg-white/[0.04]">
                    <Camera size={15} strokeWidth={1.8} className="text-white" />
                  </span>
                  <span>{String(p.brandName || 'Photographer X')}</span>
                </a>
                <p className="max-w-sm text-xs leading-[1.75] text-[#8E8E93]">
                  {String(
                    p.brandBio ||
                      'Monochrome commercial & product photography studio crafting sculptural light for modern brands.',
                  )}
                </p>
                <div className="flex items-center gap-2.5 pt-1">
                  {p.instagramHref && (
                    <a
                      href={previewMode ? undefined : safeHref(p.instagramHref)}
                      onClick={prevent}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Instagram"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-[#1A1A1A] text-neutral-300 transition hover:bg-white hover:text-[#0A0A0A]"
                    >
                      <Instagram size={13.5} />
                    </a>
                  )}
                  {p.behanceHref && (
                    <a
                      href={previewMode ? undefined : safeHref(p.behanceHref)}
                      onClick={prevent}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Portfolio"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-[#1A1A1A] text-neutral-300 transition hover:bg-white hover:text-[#0A0A0A]"
                    >
                      <Globe size={13.5} />
                    </a>
                  )}
                  {p.twitterHref && (
                    <a
                      href={previewMode ? undefined : safeHref(p.twitterHref)}
                      onClick={prevent}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="X / Twitter"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-[#1A1A1A] text-xs font-bold text-neutral-300 transition hover:bg-white hover:text-[#0A0A0A]"
                    >
                      𝕏
                    </a>
                  )}
                  {p.youtubeHref && (
                    <a
                      href={previewMode ? undefined : safeHref(p.youtubeHref)}
                      onClick={prevent}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="YouTube"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-[#1A1A1A] text-neutral-300 transition hover:bg-white hover:text-[#0A0A0A]"
                    >
                      <Youtube size={13.5} />
                    </a>
                  )}
                </div>
              </div>

              <div className={`${isMobile ? '' : 'md:col-span-2'} space-y-3`}>
                <p className="text-xs font-semibold tracking-wider text-white uppercase">Menu</p>
                <ul className="space-y-2 text-xs text-[#8E8E93]">
                  {[
                    { label: 'Home', href: '#top' },
                    { label: 'Latest Work', href: '#work' },
                    { label: 'About Me', href: '#about' },
                    { label: 'Services', href: '#services' },
                    { label: 'Albums & Store', href: '#albums' },
                  ].map((lk) => (
                    <li key={lk.label}>
                      <a
                        href={previewMode ? undefined : lk.href}
                        onClick={prevent}
                        className="transition hover:text-white"
                      >
                        {lk.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>

              <div className={`${isMobile ? '' : 'md:col-span-3'} space-y-3`}>
                <p className="text-xs font-semibold tracking-wider text-white uppercase">Featured Albums</p>
                <ul className="space-y-2 text-xs text-[#8E8E93]">
                  {[
                    'Apple TV Campaign',
                    'iPhone 12 Pro Campaign',
                    'Chrono Noir Macro Series',
                    'Acoustic Studio Flagship',
                  ].map((alb) => (
                    <li key={alb}>
                      <a
                        href={previewMode ? undefined : '#albums'}
                        onClick={prevent}
                        className="transition hover:text-white"
                      >
                        {alb}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>

              <div className={`${isMobile ? '' : 'md:col-span-2'} space-y-3`}>
                <p className="text-xs font-semibold tracking-wider text-white uppercase">Studio Gear</p>
                <ul className="space-y-2 text-xs text-[#8E8E93]">
                  <li>Sony Alpha A1 Body</li>
                  <li>Canon EOS 1D Studio</li>
                  <li>GM Prime & 90mm Macro</li>
                  <li>Profoto Pro-11 Strobes</li>
                </ul>
              </div>
            </div>

            <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-white/[0.06] pt-6 text-[11px] text-[#78787D]">
              <p>
                {String(
                  p.copyrightText || '© 2026 Photographer X — Powered by SAISFI Page. All rights reserved.',
                )}
              </p>
              <a
                href={previewMode ? undefined : '#top'}
                onClick={prevent}
                className="inline-flex items-center gap-1 text-neutral-400 transition hover:text-white"
              >
                <span>Back to top</span>
                <span>↑</span>
              </a>
            </div>
          </footer>
        </div>
      )

    default:
      return null
  }
}
