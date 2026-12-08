import { useEffect, useMemo, useRef, useState } from 'react'
import clsx from 'clsx'
import { ChevronsDown, Pause } from 'lucide-react'
import { InvitationCtx } from '@/components/InvitationContext'
import QrPassCard from '@/components/QrPassCard'
import { getPlan, type PlanCode } from '@/lib/plans'
import { findPreset, normalizeMusicProps, presetAllowed } from '@/lib/musicPresets'
import { themeToCssVars } from '@/lib/theme'
import { sectionRegistry, type SectionDef } from '@/sections/registry'
import { styleOf } from '@/templates'
import type { Section, Theme } from '@/types/sections'

interface Props {
  invSlug?: string
  guestSlug?: string | null
  templateId: string
  theme: Theme
  sections: Section[]
  coupleTitle?: string
  guestName?: string | null
  planCode?: PlanCode
  autoScroll?: boolean
  autoScrollSpeed?: 'slow' | 'medium'
  qrCheckinEnabled?: boolean
  guestQrToken?: string | null
  guestCheckedInAt?: string | null
  preview?: boolean // true di builder: langsung terbuka, tanpa gerbang cover
  onSectionClick?: (id: string) => void // builder: klik bagian undangan untuk mengedit
  selectedSectionId?: string | null
}

export default function InvitationRenderer({
  invSlug,
  guestSlug = null,
  templateId,
  theme,
  sections,
  coupleTitle,
  guestName = null,
  planCode = 'platinum',
  autoScroll = false,
  autoScrollSpeed = 'slow',
  qrCheckinEnabled = false,
  guestQrToken = null,
  guestCheckedInAt = null,
  preview = false,
  onSectionClick,
  selectedSectionId = null,
}: Props) {
  const [opened, setOpened] = useState(preview)
  const [scrolling, setScrolling] = useState(false)
  const templateStyle = styleOf(templateId)
  const { rootClass } = templateStyle
  const entitlement = getPlan(planCode)
  const effectiveTheme = useMemo<Theme>(
    () => ({
      primary: preview || entitlement.customColor ? theme.primary : templateStyle.defaultTheme.primary,
      secondary: preview || entitlement.customColor ? theme.secondary : templateStyle.defaultTheme.secondary,
      background: preview || entitlement.customColor ? theme.background : templateStyle.defaultTheme.background,
      surface: preview || entitlement.customColor ? theme.surface : templateStyle.defaultTheme.surface,
      text: preview || entitlement.customColor ? theme.text : templateStyle.defaultTheme.text,
      fontHeading: preview || entitlement.customFont ? theme.fontHeading : templateStyle.defaultTheme.fontHeading,
      fontBody: preview || entitlement.customFont ? theme.fontBody : templateStyle.defaultTheme.fontBody,
      radius: preview || entitlement.customColor ? theme.radius : templateStyle.defaultTheme.radius,
      ornament: preview || entitlement.customColor ? theme.ornament : templateStyle.defaultTheme.ornament,
    }),
    [preview, entitlement.customColor, entitlement.customFont, theme, templateStyle.defaultTheme],
  )
  const style = useMemo(() => themeToCssVars(effectiveTheme), [effectiveTheme])

  const hasVisibleCover = sections.some((s) => s.visible && s.type === 'cover')
  const effectiveOpened = opened || !hasVisibleCover

  const coverSection = sections.find((s) => s.type === 'cover')
  const resolvedCoupleTitle =
    coupleTitle || (coverSection?.type === 'cover' ? coverSection.props.title : '') || 'Kami'

  const canAutoScroll = !preview && effectiveOpened && autoScroll && entitlement.autoScroll
  const rafRef = useRef<number | null>(null)

  useEffect(() => {
    if (canAutoScroll) {
      setScrolling(true)
    }
  }, [canAutoScroll])

  useEffect(() => {
    if (!scrolling || !canAutoScroll) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
      return
    }

    const pxPerFrame = autoScrollSpeed === 'medium' ? 1.15 : 0.6
    let acc = 0

    const stopOnUserInteract = () => setScrolling(false)
    window.addEventListener('wheel', stopOnUserInteract, { passive: true })
    window.addEventListener('touchstart', stopOnUserInteract, { passive: true })

    const step = () => {
      acc += pxPerFrame
      if (acc >= 1) {
        const delta = Math.floor(acc)
        acc -= delta
        window.scrollBy(0, delta)
      }
      const atBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4
      if (atBottom) {
        setScrolling(false)
        return
      }
      rafRef.current = requestAnimationFrame(step)
    }

    rafRef.current = requestAnimationFrame(step)
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
      window.removeEventListener('wheel', stopOnUserInteract)
      window.removeEventListener('touchstart', stopOnUserInteract)
    }
  }, [scrolling, canAutoScroll, autoScrollSpeed])

  // Terapkan gating runtime hanya di undangan publik (di Builder preview tetap menampilkan seluruh section)
  const list = sections.filter((s) => {
    if (!s.visible) return false
    if (preview) return true
    if (s.type === 'music' && !entitlement.presetMusic) return false
    if (s.type === 'story' && !entitlement.loveStory) return false
    if (s.type === 'streaming' && !entitlement.streamingVideo) return false
    if (s.type === 'gallery' && entitlement.maxGallery <= 0) return false
    return true
  })

  function sanitizeProps(section: Section): Section['props'] {
    if (section.type === 'music') {
      const normalized = normalizeMusicProps(section.props)
      if (preview || entitlement.customMusic) return normalized
      const preset = findPreset(normalized.url)
      return preset && presetAllowed(preset, planCode) ? normalized : { ...normalized, url: '' }
    }
    if (preview) return section.props
    if (section.type === 'gallery') {
      return {
        ...section.props,
        images: section.props.images.slice(0, entitlement.maxGallery),
      }
    }
    if (section.type === 'map' && !entitlement.embedMaps) {
      return { ...section.props, embedUrl: '' }
    }
    if (section.type === 'gift' && !entitlement.giftAccount) {
      return { ...section.props, accounts: [], qrisUrl: '' }
    }
    return section.props
  }

  return (
    <InvitationCtx.Provider
      value={{
        invSlug,
        guestSlug,
        guestName,
        opened: effectiveOpened,
        open: () => setOpened(true),
        preview,
        templateId,
        ornament: effectiveTheme.ornament ?? 'none',
        coupleTitle: resolvedCoupleTitle,
        planCode,
      }}
    >
      <div
        data-template={templateId}
        style={style}
        className={clsx(
          'inv-root relative mx-auto w-full max-w-[480px] shadow-sm',
          rootClass,
          effectiveOpened ? 'min-h-dvh' : 'h-dvh overflow-hidden',
        )}
      >
        {list.map((s) => {
          const def = sectionRegistry[s.type] as unknown as SectionDef
          if (!def) return null
          const sanitized = sanitizeProps(s)
          const node = <def.Render key={s.id} props={sanitized as never} />
          if (!preview) return node
          if (s.type === 'music') {
            if (!(sanitized as { url?: string }).url) return null
            return (
              <div
                key={s.id}
                data-section-id={s.id}
                className="sticky bottom-4 z-30 flex justify-end px-4 pb-4 pointer-events-none"
              >
                <div
                  className="pointer-events-auto rounded-full"
                  style={
                    onSectionClick && s.id === selectedSectionId
                      ? { boxShadow: '0 0 0 3px #D9F95F, 0 0 0 4px #111315' }
                      : undefined
                  }
                  onClick={onSectionClick ? () => onSectionClick(s.id) : undefined}
                >
                  {node}
                </div>
              </div>
            )
          }
          if (!onSectionClick) return node
          return (
            <div
              key={s.id}
              data-section-id={s.id}
              className="relative cursor-pointer"
              style={s.id === selectedSectionId ? { boxShadow: 'inset 0 0 0 3px #D9F95F, inset 0 0 0 4px #111315' } : undefined}
              onClickCapture={(e) => {
                e.preventDefault()
                e.stopPropagation()
                onSectionClick(s.id)
              }}
            >
              {node}
            </div>
          )
        })}

        {!preview &&
          effectiveOpened &&
          entitlement.qrCheckin &&
          qrCheckinEnabled &&
          guestName &&
          guestQrToken && (
            <QrPassCard
              guestName={guestName}
              qrToken={guestQrToken}
              checkedInAt={guestCheckedInAt}
            />
          )}

        {canAutoScroll && (
          <button
            type="button"
            onClick={() => setScrolling((v) => !v)}
            title={scrolling ? 'Jeda Auto Scroll' : 'Lanjutkan Auto Scroll'}
            className="inv-btn fixed bottom-5 left-5 z-40 flex items-center gap-1.5 rounded-full px-3 py-2 text-[11px] font-medium shadow-lg"
          >
            {scrolling ? <Pause size={13} /> : <ChevronsDown size={13} />}
            <span>{scrolling ? 'Auto Scroll' : 'Scroll'}</span>
          </button>
        )}
      </div>
    </InvitationCtx.Provider>
  )
}
