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
  silver: 'text-slate-400',
  gold: 'text-amber-500',
  platinum: 'text-violet-500',
}

/** Penanda premium: nama fitur + ikon permata kecil berwarna sesuai paket (tanpa teks). */
export function PlanLockBanner({
  required,
  featureName,
  onUpgrade,
}: {
  required: PaidPlanCode
  featureName: string
  onUpgrade?: () => void
}) {
  const gem = <Gem size={14} className={`shrink-0 ${GEM_COLOR[required]}`} aria-label={`Paket ${PLAN_LABEL[required]}`} />
  return (
    <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-700">
      <span>{featureName}</span>
      {onUpgrade ? (
        <button type="button" onClick={onUpgrade} className="inline-flex p-1">
          {gem}
        </button>
      ) : (
        gem
      )}
    </div>
  )
}
