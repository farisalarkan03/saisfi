import { useEffect, useLayoutEffect, useMemo, useState, type CSSProperties } from 'react'
import { X } from 'lucide-react'

export type TourStep = {
  /** CSS selector(s). Yang pertama ditemukan & terlihat akan dipakai. */
  target: string | string[]
  title: string
  body: string
  placement?: 'top' | 'bottom' | 'left' | 'right' | 'auto'
}

type Props = {
  steps: TourStep[]
  open: boolean
  onClose: () => void
  onStepChange?: (index: number, step: TourStep) => void
}

type Rect = { top: number; left: number; width: number; height: number }

function isVisible(el: Element) {
  const r = el.getBoundingClientRect()
  const style = window.getComputedStyle(el as HTMLElement)
  return r.width > 0 && r.height > 0 && style.visibility !== 'hidden' && style.display !== 'none'
}

function resolveTarget(target: string | string[]): Element | null {
  const list = Array.isArray(target) ? target : [target]
  for (const sel of list) {
    const el = Array.from(document.querySelectorAll(sel)).find(isVisible)
    if (el) return el
  }
  return null
}

export default function SpotlightTour({ steps, open, onClose, onStepChange }: Props) {
  const [index, setIndex] = useState(0)
  const [rect, setRect] = useState<Rect | null>(null)
  const [missing, setMissing] = useState(false)

  const step = steps[index]

  const targetsKey = useMemo(() => steps.map((s) => (Array.isArray(s.target) ? s.target.join('|') : s.target)).join('||'), [steps])

  useEffect(() => {
    if (open) {
      setIndex(0)
      onStepChange?.(0, steps[0])
    }
  }, [open, targetsKey])

  useEffect(() => {
    if (open && step) onStepChange?.(index, step)
  }, [open, index])

  useLayoutEffect(() => {
    if (!open || !step) return
    const update = () => {
      const el = resolveTarget(step.target)
      if (!el) {
        setRect(null)
        setMissing(true)
        return
      }
      setMissing(false)
      const r = el.getBoundingClientRect()
      const pad = 6
      setRect({
        top: Math.max(8, r.top - pad),
        left: Math.max(8, r.left - pad),
        width: r.width + pad * 2,
        height: r.height + pad * 2,
      })
    }
    update()
    const el = resolveTarget(step.target)
    if (el) el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'smooth' })
    // re-measure after scroll/animations/layout changes (mobile pane switch)
    const timers = [60, 160, 350, 700].map((ms) => window.setTimeout(update, ms))
    window.addEventListener('resize', update)
    window.addEventListener('scroll', update, true)
    return () => {
      timers.forEach(window.clearTimeout)
      window.removeEventListener('resize', update)
      window.removeEventListener('scroll', update, true)
    }
  }, [open, index, step])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') setIndex((i) => Math.min(steps.length - 1, i + 1))
      if (e.key === 'ArrowLeft') setIndex((i) => Math.max(0, i - 1))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose, steps.length])

  if (!open || !step) return null

  const last = index === steps.length - 1

  // Tooltip placement
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1024
  const vh = typeof window !== 'undefined' ? window.innerHeight : 768
  const margin = 12
  let tooltipWidth = Math.min(340, vw - margin * 2)
  const tipH = 220 // perkiraan tinggi tooltip
  let tooltipStyle: CSSProperties = { top: vh / 2 - 80, left: (vw - tooltipWidth) / 2 }
  let arrow: 'top' | 'bottom' | 'left' | 'right' | null = null
  if (rect) {
    const spaceBelow = vh - (rect.top + rect.height)
    const spaceAbove = rect.top
    const spaceRight = vw - (rect.left + rect.width)
    const spaceLeft = rect.left
    const centerY = rect.top + rect.height / 2
    const preferTop = centerY > vh * 0.55
    let place = step.placement && step.placement !== 'auto' ? step.placement : (preferTop ? 'top' : 'bottom')

    const isLarge = rect.height > vh * 0.45 && rect.width > vw * 0.25

    // Untuk target besar (panel), pakai sisi yang diminta kalau muat; jangan paksa balik ke sisi yang menutupi target.
    if (isLarge) {
      const fitsRight = spaceRight >= 180
      const fitsLeft = spaceLeft >= 180
      if (place === 'right' && !fitsRight && fitsLeft) place = 'left'
      else if (place === 'left' && !fitsLeft && fitsRight) place = 'right'
      else if (place !== 'left' && place !== 'right') {
        place = fitsRight ? 'right' : fitsLeft ? 'left' : (preferTop ? 'top' : 'bottom')
      }
      // sesuaikan lebar tooltip dengan ruang tersedia agar tidak menutupi target
      const avail = place === 'right' ? spaceRight - 24 : place === 'left' ? spaceLeft - 24 : vw - margin * 2
      tooltipWidth = Math.max(260, Math.min(340, avail, vw - margin * 2))
    } else {
      if (place === 'bottom' && spaceBelow < tipH + 16 && spaceAbove >= tipH + 16) place = 'top'
      if (place === 'top' && spaceAbove < tipH + 16 && spaceBelow >= tipH + 16) place = 'bottom'
      if (place === 'left' && spaceLeft < tooltipWidth + 20 && spaceRight >= tooltipWidth + 20) place = 'right'
      if (place === 'right' && spaceRight < tooltipWidth + 20 && spaceLeft >= tooltipWidth + 20) place = 'left'
    }

    const clampLeft = (v: number) => Math.min(vw - tooltipWidth - margin, Math.max(margin, v))
    const clampTop = (v: number) => Math.min(vh - tipH - margin, Math.max(margin, v))

    if (place === 'bottom') {
      tooltipStyle = { top: clampTop(rect.top + rect.height + 14), left: clampLeft(rect.left + rect.width / 2 - tooltipWidth / 2) }
      arrow = 'top'
    } else if (place === 'top') {
      tooltipStyle = { top: clampTop(rect.top - tipH - 14), left: clampLeft(rect.left + rect.width / 2 - tooltipWidth / 2) }
      arrow = 'bottom'
    } else if (place === 'right') {
      const top = isLarge ? clampTop(rect.top + 24) : clampTop(rect.top + rect.height / 2 - tipH / 2)
      const left = clampLeft(rect.left + rect.width + 14)
      tooltipStyle = { top, left }
      arrow = 'left'
    } else {
      const top = isLarge ? clampTop(rect.top + 24) : clampTop(rect.top + rect.height / 2 - tipH / 2)
      const left = clampLeft(rect.left - tooltipWidth - 14)
      tooltipStyle = { top, left }
      arrow = 'right'
    }
  }

  return (
    <div className="fixed inset-0 z-[80]" aria-live="polite">
      {/* overlay click to close */}
      <button
        type="button"
        aria-label="Tutup tur"
        className="absolute inset-0 cursor-default bg-transparent"
        onClick={onClose}
      />

      {/* spotlight hole */}
      {rect ? (
        <div
          className="pointer-events-none absolute rounded-2xl border-2 border-[#D2F865] transition-all duration-200"
          style={{
            top: rect.top,
            left: rect.left,
            width: rect.width,
            height: rect.height,
            boxShadow: '0 0 0 9999px rgba(11,17,21,0.62)',
          }}
        />
      ) : (
        <div className="pointer-events-none absolute inset-0 bg-[rgba(11,17,21,0.62)]" />
      )}

      {/* tooltip */}
      <div
        className="absolute rounded-[22px] border border-slate-200/70 bg-white p-4 shadow-[0_20px_60px_rgba(11,17,21,0.28)] font-['Plus_Jakarta_Sans',sans-serif]"
        style={{ width: tooltipWidth, ...tooltipStyle }}
        role="dialog"
        aria-label="Tur panduan"
      >
        <div className="mb-2 flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#0A74DA]">
              Tur singkat · {index + 1}/{steps.length}
            </p>
            <h3 className="mt-1 text-[15px] font-extrabold tracking-tight text-[#0B1115]">{step.title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup tur"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"
          >
            <X size={16} />
          </button>
        </div>

        <p className="text-[13px] leading-relaxed text-slate-600">
          {missing ? 'Bagian ini sedang tidak terlihat di layar. Lanjutkan ke langkah berikutnya.' : step.body}
        </p>

        <div className="mt-4 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-semibold text-slate-500 hover:text-slate-800"
          >
            Lewati
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIndex((i) => Math.max(0, i - 1))}
              disabled={index === 0}
              className="inline-flex h-9 items-center rounded-full bg-slate-100 px-4 text-xs font-semibold text-slate-700 transition hover:bg-slate-200 disabled:opacity-40"
            >
              Kembali
            </button>
            <button
              type="button"
              onClick={() => (last ? onClose() : setIndex((i) => Math.min(steps.length - 1, i + 1)))}
              className="inline-flex h-9 items-center rounded-full bg-[#D2F865] px-4 text-xs font-bold text-[#0B1115] transition hover:bg-[#C4EE4E]"
            >
              {last ? 'Selesai' : 'Lanjut'}
            </button>
          </div>
        </div>

        {/* arrow indicator */}
        {arrow && rect && (
          <span
            className="absolute h-3 w-3 rotate-45 border-slate-200/70 bg-white"
            style={
              arrow === 'top'
                ? { top: -7, left: Math.min(tooltipWidth - 28, Math.max(20, rect.left + rect.width / 2 - (Number(tooltipStyle.left) || 0) - 6)), borderLeftWidth: 1, borderTopWidth: 1 }
                : arrow === 'bottom'
                  ? { bottom: -7, left: Math.min(tooltipWidth - 28, Math.max(20, rect.left + rect.width / 2 - (Number(tooltipStyle.left) || 0) - 6)), borderRightWidth: 1, borderBottomWidth: 1 }
                  : arrow === 'left'
                    ? { left: -7, top: 28, borderLeftWidth: 1, borderBottomWidth: 1 }
                    : { right: -7, top: 28, borderRightWidth: 1, borderTopWidth: 1 }
            }
          />
        )}
      </div>
    </div>
  )
}
