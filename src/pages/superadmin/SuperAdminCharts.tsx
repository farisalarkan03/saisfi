import { useState } from 'react'
import { formatRupiah } from '@/lib/plans'

export interface MonthlyMetric {
  label: string
  invitations: number
  paidOrders: number
  revenue: number
}

/** Stacked pill bar chart ala Finexy (hatched coral-orange top + charcoal bottom) */
export function MonthlyStackedChart({
  data,
  dark,
}: {
  data: MonthlyMetric[]
  dark: boolean
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null)
  const maxVal = Math.max(4, ...data.map((d) => d.invitations + d.paidOrders))

  return (
    <div
      className={`rounded-2xl p-4 ${
        dark ? 'bg-[#111216]' : 'bg-[#F8F8FA]'
      }`}
    >
      <div className="mb-3 flex items-center justify-between text-[11px]">
        <span className={`font-semibold ${dark ? 'text-zinc-200' : 'text-neutral-700'}`}>
          Undangan &amp; Pesanan
        </span>
        <div className="flex items-center gap-3">
          <span className={`flex items-center gap-1.5 ${dark ? 'text-zinc-400' : 'text-neutral-500'}`}>
            <span className="h-2 w-2 rounded-full bg-[#FF5A2C]" /> Order Lunas
          </span>
          <span className={`flex items-center gap-1.5 ${dark ? 'text-zinc-400' : 'text-neutral-500'}`}>
            <span className={`h-2 w-2 rounded-full ${dark ? 'bg-zinc-200' : 'bg-[#18181B]'}`} /> Undangan
          </span>
        </div>
      </div>

      <div className="relative flex h-44 items-end justify-between gap-2.5 pt-6">
        {data.map((item, idx) => {
          const invHeight = Math.max(item.invitations > 0 ? 16 : 6, (item.invitations / maxVal) * 100)
          const ordHeight = Math.max(item.paidOrders > 0 ? 14 : 6, (item.paidOrders / maxVal) * 100)
          const isHovered = hoveredIdx === idx

          return (
            <div
              key={item.label}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="group relative flex h-full flex-1 flex-col items-center justify-end gap-1.5"
            >
              {isHovered && (
                <div
                  className={`pointer-events-none absolute -top-2 z-20 w-max rounded-xl px-2.5 py-1.5 text-[10px] shadow-lg ${
                    dark ? 'bg-white text-neutral-900' : 'bg-[#18181B] text-white'
                  }`}
                >
                  <p className="font-semibold">{item.label}</p>
                  <p>{item.invitations} undangan · {item.paidOrders} order</p>
                  {item.revenue > 0 && <p className="font-semibold text-[#FF7A52]">{formatRupiah(item.revenue)}</p>}
                </div>
              )}

              <div className="flex w-full max-w-[34px] flex-1 flex-col justify-end gap-1">
                {/* Top coral-orange hatched bar (Paid Orders) */}
                <div
                  className="w-full rounded-lg transition-all duration-300"
                  style={{
                    height: `${Math.min(55, ordHeight)}%`,
                    backgroundImage:
                      'repeating-linear-gradient(-45deg, #FF5A2C, #FF5A2C 4px, #FF7B54 4px, #FF7B54 8px)',
                    opacity: item.paidOrders > 0 ? 1 : 0.25,
                  }}
                />
                {/* Bottom charcoal bar (New Invitations) */}
                <div
                  className={`w-full rounded-lg transition-all duration-300 ${
                    dark ? 'bg-zinc-200' : 'bg-[#18181B]'
                  }`}
                  style={{
                    height: `${Math.min(55, invHeight)}%`,
                    opacity: item.invitations > 0 ? 1 : 0.15,
                  }}
                />
              </div>

              <span
                className={`text-[10px] font-medium ${
                  isHovered
                    ? 'text-[#FF5A2C]'
                    : dark
                      ? 'text-zinc-400'
                      : 'text-neutral-500'
                }`}
              >
                {item.label}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
