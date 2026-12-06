import { useState } from 'react'
import type { ReactNode } from 'react'
import { Plus } from 'lucide-react'

export type FaqEntry = { q: string; a: ReactNode }

/** Accordion FAQ — satu item terbuka pada satu waktu. */
export default function Faq({ items }: { items: FaqEntry[] }) {
  const [open, setOpen] = useState<number | null>(0)
  return (
    <div className="space-y-3">
      {items.map((item, i) => {
        const isOpen = open === i
        return (
          <div
            key={item.q}
            className={`rounded-2xl border bg-white transition-[border-color,box-shadow] ${
              isOpen ? 'border-slate-300 shadow-[0_8px_24px_-8px_rgba(15,23,42,0.08)]' : 'border-slate-200/80 hover:border-slate-300'
            }`}
          >
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpen(isOpen ? null : i)}
              className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left"
            >
              <span className="text-[15px] leading-snug font-semibold text-slate-900 sm:text-base">{item.q}</span>
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors duration-200 ${
                  isOpen ? 'bg-[#D2F865] text-[#0B1115]' : 'bg-slate-100 text-slate-600'
                }`}
              >
                <Plus className={`h-4 w-4 transition-transform duration-200 ${isOpen ? 'rotate-45' : ''}`} strokeWidth={2.4} />
              </span>
            </button>
            <div className={`grid transition-[grid-template-rows] duration-300 ease-out ${isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
              <div className="overflow-hidden">
                <div className="px-6 pt-0 pb-5 text-sm leading-relaxed text-slate-600 sm:text-[15px]">{item.a}</div>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
