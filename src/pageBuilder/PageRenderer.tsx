import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { Heart } from 'lucide-react'
import { appUrl, isSplitDomainMode } from '@/lib/domains'
import { isSafeHttpOrRelativeUrl } from '@/lib/safeUrl'
import { BUILDER_ROOT_CSS_VARS, sanitizeCustomCss } from './tokens'
import { resolveResponsive, type BuilderSection, type DeviceMode, type PageDocument, type PageSettings } from './types'
import WidgetView from './widgets/WidgetView'

export function ShapeDivider({ kind, flip }: { kind?: 'none' | 'wave' | 'curve'; flip?: boolean }) {
  if (!kind || kind === 'none') return null
  return (
    <svg
      viewBox="0 0 1200 60"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={`pointer-events-none block h-8 w-full text-white ${flip ? 'rotate-180' : ''}`}
    >
      {kind === 'wave' ? (
        <path d="M0,20 C300,65 600,-15 1200,30 L1200,60 L0,60 Z" fill="currentColor" />
      ) : (
        <path d="M0,60 Q600,0 1200,60 Z" fill="currentColor" />
      )}
    </svg>
  )
}

export function sectionBackgroundStyle(sec: BuilderSection): CSSProperties {
  const bg = sec.background
  if (bg.kind === 'gradient') {
    return {
      backgroundImage: `linear-gradient(135deg, ${bg.gradientFrom || '#1E7AD2'}, ${bg.gradientTo || '#3DA2EC'})`,
    }
  }
  if (bg.kind === 'image' && bg.imageUrl && isSafeHttpOrRelativeUrl(bg.imageUrl)) {
    return {
      backgroundImage: `url(${bg.imageUrl})`,
      backgroundSize: 'cover',
      backgroundPosition: 'center',
    }
  }
  return {
    backgroundColor: bg.color || 'transparent',
  }
}

/**
 * Renderer ringan untuk halaman yang sudah Published (maupun mode Pratinjau).
 * TIDAK mengimpor @dnd-kit, Zustand store editor, ataupun panel properti.
 */
export default function PageRenderer({
  doc,
  settings,
  pageSlug,
  device = 'desktop',
  previewMode = false,
}: {
  doc: PageDocument
  settings?: PageSettings
  pageSlug?: string
  device?: DeviceMode
  previewMode?: boolean
}) {
  const safeCss = sanitizeCustomCss(settings?.customCss)

  return (
    <div
      className="min-h-dvh bg-[var(--pb-bg)] text-[var(--pb-ink)]"
      style={{ ...BUILDER_ROOT_CSS_VARS, fontFamily: 'var(--pb-font-sans)' }}
    >
      {safeCss && <style>{safeCss}</style>}

      {settings?.showHeader !== false && (
        <header className="sticky top-0 z-30 border-b border-black/[0.04] bg-white/92 backdrop-blur-md">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3">
            <Link to="/" className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#D9F95F] text-[#111315]">
                <Heart size={15} className="fill-[#111315]" />
              </span>
              <span className="text-base font-extrabold tracking-tight text-[#111315]">SAISFI</span>
            </Link>
            <div className="flex items-center gap-2">
              <Link
                to="/contoh"
                className="hidden rounded-xl px-3 py-1.5 text-xs font-medium text-neutral-600 hover:bg-neutral-100 sm:inline-flex"
              >
                Contoh Tema
              </Link>
              {isSplitDomainMode() ? (
                <a
                  href={appUrl('/')}
                  className="rounded-xl bg-[#111315] px-4 py-1.5 text-xs font-semibold text-white hover:bg-neutral-800"
                >
                  Dashboard
                </a>
              ) : (
                <Link
                  to="/admin"
                  className="rounded-xl bg-[#111315] px-4 py-1.5 text-xs font-semibold text-white hover:bg-neutral-800"
                >
                  Dashboard
                </Link>
              )}
            </div>
          </div>
        </header>
      )}

      <main>
        {doc.sections.map((sec) => {
          if (sec.hidden) return null
          if (sec.advanced.hideOn?.[device]) return null

          const padY = resolveResponsive(sec.advanced.paddingY, device, 56)
          const padX = resolveResponsive(sec.advanced.paddingX, device, 20)
          const stackMobile = device === 'mobile'

          return (
            <section
              key={sec.id}
              id={sec.advanced.htmlId || undefined}
              className={`relative overflow-hidden ${sec.advanced.cssClass || ''}`.trim()}
              style={{
                ...sectionBackgroundStyle(sec),
                minHeight: sec.layout.minHeight ? `${sec.layout.minHeight}px` : undefined,
              }}
            >
              {sec.background.kind === 'image' && (sec.background.overlayOpacity ?? 0) > 0 && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{
                    backgroundColor: sec.background.overlayColor || '#111315',
                    opacity: Math.min(0.95, Math.max(0, sec.background.overlayOpacity ?? 0)),
                  }}
                />
              )}

              <ShapeDivider kind={sec.layout.shapeTop} flip />

              <div
                className="relative z-10 mx-auto w-full"
                style={{
                  maxWidth: sec.layout.contentWidth === 'boxed' ? `${sec.layout.maxWidth || 1120}px` : '100%',
                  paddingTop: `${padY}px`,
                  paddingBottom: `${padY}px`,
                  paddingLeft: `${padX}px`,
                  paddingRight: `${padX}px`,
                }}
              >
                <div
                  className={`flex ${
                    stackMobile
                      ? sec.layout.reverseOnMobile
                        ? 'flex-col-reverse'
                        : 'flex-col'
                      : 'flex-col md:flex-row'
                  }`}
                  style={{
                    gap: `${sec.layout.gap ?? 24}px`,
                    alignItems:
                      sec.layout.verticalAlign === 'center'
                        ? 'center'
                        : sec.layout.verticalAlign === 'end'
                          ? 'flex-end'
                          : 'stretch',
                  }}
                >
                  {sec.columns.map((col) => (
                    <div
                      key={col.id}
                      className="flex min-w-0 flex-col"
                      style={{
                        flex: stackMobile ? '1 1 100%' : `0 0 calc(${col.widthPct}% - ${((sec.columns.length - 1) * (sec.layout.gap ?? 24)) / sec.columns.length}px)`,
                        gap: `${col.gap ?? 16}px`,
                        backgroundColor: col.bgColor,
                        borderRadius: col.borderRadius,
                        borderWidth: col.borderWidth ? `${col.borderWidth}px` : undefined,
                        borderStyle: col.borderWidth ? 'solid' : undefined,
                        borderColor: col.borderColor,
                        padding: col.padding ? `${col.padding}px` : undefined,
                      }}
                    >
                      {col.widgets.map((w) => (
                        <WidgetView
                          key={w.id}
                          widget={w}
                          device={device}
                          pageSlug={pageSlug}
                          previewMode={previewMode}
                        />
                      ))}
                    </div>
                  ))}
                </div>
              </div>

              <ShapeDivider kind={sec.layout.shapeBottom} />
            </section>
          )
        })}
      </main>

      {settings?.showFooter !== false && (
        <footer className="border-t border-neutral-200/70 bg-white py-8 text-center text-xs text-neutral-500">
          <p>© {new Date().getFullYear()} SAISFI · Dibuat dengan SAISFI Visual Page Builder</p>
        </footer>
      )}
    </div>
  )
}
