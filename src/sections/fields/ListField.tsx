import type { ReactNode } from 'react'
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react'

interface ListFieldProps<T> {
  label: string
  items: T[]
  onChange: (items: T[]) => void
  createItem: () => T
  addLabel?: string
  renderItem: (item: T, index: number, update: (patch: Partial<T>) => void) => ReactNode
}

export function ListField<T extends object>({
  label,
  items,
  onChange,
  createItem,
  addLabel = 'Tambah Item',
  renderItem,
}: ListFieldProps<T>) {
  const move = (from: number, to: number) => {
    if (to < 0 || to >= items.length) return
    const next = [...items]
    const [picked] = next.splice(from, 1)
    next.splice(to, 0, picked)
    onChange(next)
  }

  const remove = (idx: number) => {
    onChange(items.filter((_, i) => i !== idx))
  }

  const update = (idx: number, patch: Partial<T>) => {
    onChange(items.map((item, i) => (i === idx ? { ...item, ...patch } : item)))
  }

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-neutral-700">{label}</span>
        <button
          type="button"
          onClick={() => onChange([...items, createItem()])}
          className="inline-flex items-center gap-1 rounded-md border border-neutral-300 bg-white px-2.5 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
        >
          <Plus size={13} /> {addLabel}
        </button>
      </div>

      {items.length === 0 ? (
        <p className="rounded-lg border border-dashed border-neutral-300 p-3 text-center text-xs text-neutral-500">
          Belum ada item.
        </p>
      ) : (
        <div className="space-y-3">
          {items.map((item, idx) => (
            <div key={idx} className="space-y-2 rounded-lg border border-neutral-200 bg-neutral-50/70 p-3">
              <div className="flex items-center justify-between border-b border-neutral-200 pb-1.5">
                <span className="text-xs font-semibold text-neutral-600">#{idx + 1}</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => move(idx, idx - 1)}
                    className="rounded p-1 text-neutral-500 hover:bg-neutral-200 disabled:opacity-30"
                    aria-label="Naikkan"
                  >
                    <ArrowUp size={13} />
                  </button>
                  <button
                    type="button"
                    disabled={idx === items.length - 1}
                    onClick={() => move(idx, idx + 1)}
                    className="rounded p-1 text-neutral-500 hover:bg-neutral-200 disabled:opacity-30"
                    aria-label="Turunkan"
                  >
                    <ArrowDown size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(idx)}
                    className="rounded p-1 text-red-600 hover:bg-red-50"
                    aria-label="Hapus"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
              {renderItem(item, idx, (patch) => update(idx, patch))}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
