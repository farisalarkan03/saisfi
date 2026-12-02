import { Crown, Lock } from 'lucide-react'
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

export function PlanLockBanner({
  required,
  featureName,
  onUpgrade,
}: {
  required: PaidPlanCode
  featureName: string
  onUpgrade?: () => void
}) {
  return (
    <div className="flex items-start justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50/80 p-3 text-xs text-amber-900">
      <div className="flex items-start gap-2">
        <Lock size={14} className="mt-0.5 shrink-0 text-amber-700" />
        <div>
          <p className="font-semibold">
            {featureName} — khusus paket {PLAN_LABEL[required]}
            {required === 'gold' ? ' / Platinum' : ''}
          </p>
          <p className="mt-0.5 text-[11px] text-amber-800/90">
            Anda tetap bisa mencoba mengisinya di preview Builder, namun fitur ini baru aktif di undangan publik setelah upgrade ke paket {PLAN_LABEL[required]}.
          </p>
        </div>
      </div>
      {onUpgrade && (
        <button
          type="button"
          onClick={onUpgrade}
          className="shrink-0 rounded-lg bg-amber-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-amber-800"
        >
          Upgrade
        </button>
      )}
    </div>
  )
}
