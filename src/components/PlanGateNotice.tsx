import { useState } from 'react'
import { Crown, Gem } from 'lucide-react'
import type { PaidPlanCode } from '@/lib/plans'

const BADGE_STYLE: Record<PaidPlanCode, string> = {
  silver: 'bg-slate-100 text-slate-700 border-slate-300',
  gold: 'bg-amber-50 text-amber-800 border-amber-300',
  platinum: 'bg-violet-50 text-violet-800 border-violet-300',
}

const PLAN_LABEL: Record<PaidPlanCode, string> = {
  silver: 'Silver',
  gold: 'Gold',
  platinum: 'Platinum',
}

export function PlanBadge({ required }: { required: PaidPlanCode }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${BADGE_STYLE[required]}`}
    >
      <Crown size={10} />
      {PLAN_LABEL[required]}
    </span>
  )
}

const GEM_COLOR: Record<PaidPlanCode, string> = {
  silver: 'text-slate-500',
  gold: 'text-amber-500',
  platinum: 'text-violet-500',
}

/**
 * Penanda premium ringkas: label fitur + ikon permata kecil di ujungnya.
 * Ketuk permata untuk melihat paket yang dibutuhkan (bekerja di layar sentuh).
 */
export function PlanLockBanner({
  required,
  featureName,
  onUpgrade,
}: {
  required: PaidPlanCode
  featureName: string
  onUpgrade?: () => void
}) {
  const [open, setOpen] = useState(false)
  return (
    <div className="text-xs text-neutral-700">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="inline-flex min-h-8 items-center gap-1.5 font-semibold"
      >
        <span>{featureName}</span>
        <span className={`inline-flex items-center gap-0.5 rounded-full border px-1.5 py-0.5 ${BADGE_STYLE[required]}`}>
          <Gem size={11} className={GEM_COLOR[required]} />
          <span className="text-[10px] font-bold uppercase">{PLAN_LABEL[required]}+</span>
        </span>
      </button>
      {open && (
        <div className="mt-1 flex items-start justify-between gap-2 rounded-lg bg-neutral-100 px-2.5 py-2 text-[11px] text-neutral-600">
          <p>
            Bisa dicoba di preview, aktif di undangan publik mulai paket {PLAN_LABEL[required]}.
          </p>
          {onUpgrade && (
            <button
              type="button"
              onClick={onUpgrade}
              className="shrink-0 rounded-full bg-[#111315] px-2.5 py-1 font-semibold text-white"
            >
              Upgrade
            </button>
          )}
        </div>
      )}
    </div>
  )
}
