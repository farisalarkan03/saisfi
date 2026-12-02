import type { ReactNode } from 'react'

interface BaseFieldProps {
  label: string
  hint?: string
}

export function FieldWrap({ label, hint, children }: BaseFieldProps & { children: ReactNode }) {
  return (
    <label className="block space-y-1">
      <span className="block text-xs font-medium text-neutral-700">{label}</span>
      {children}
      {hint && <span className="block text-[11px] text-neutral-500">{hint}</span>}
    </label>
  )
}

const inputCls =
  'w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none'

export function TextField({
  label,
  value,
  onChange,
  placeholder,
  hint,
  type = 'text',
}: BaseFieldProps & {
  value: string
  onChange: (v: string) => void
  placeholder?: string
  type?: 'text' | 'url'
}) {
  return (
    <FieldWrap label={label} hint={hint}>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={inputCls}
      />
    </FieldWrap>
  )
}

export function TextAreaField({
  label,
  value,
  onChange,
  placeholder,
  rows = 3,
  hint,
}: BaseFieldProps & {
  value: string
  onChange: (v: string) => void
  placeholder?: string
  rows?: number
}) {
  return (
    <FieldWrap label={label} hint={hint}>
      <textarea
        rows={rows}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={inputCls}
      />
    </FieldWrap>
  )
}

export function DateField({
  label,
  value,
  onChange,
  mode = 'date',
  hint,
}: BaseFieldProps & {
  value: string
  onChange: (v: string) => void
  mode?: 'date' | 'datetime'
}) {
  if (mode === 'datetime') {
    const localValue = toDatetimeLocalValue(value)
    return (
      <FieldWrap label={label} hint={hint}>
        <input
          type="datetime-local"
          value={localValue}
          onChange={(e) => {
            const val = e.target.value
            if (!val) return
            onChange(`${val}:00+07:00`)
          }}
          className={inputCls}
        />
      </FieldWrap>
    )
  }

  return (
    <FieldWrap label={label} hint={hint}>
      <input
        type="date"
        value={value.slice(0, 10)}
        onChange={(e) => onChange(e.target.value)}
        className={inputCls}
      />
    </FieldWrap>
  )
}

function toDatetimeLocalValue(iso: string): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso.slice(0, 16)
  // Konversi ke YYYY-MM-DDTHH:mm di zona waktu lokal
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function TimeField({
  label,
  value,
  onChange,
  hint,
}: BaseFieldProps & {
  value: string
  onChange: (v: string) => void
}) {
  return (
    <FieldWrap label={label} hint={hint}>
      <input
        type="time"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={inputCls}
      />
    </FieldWrap>
  )
}

export function SelectField<T extends string>({
  label,
  value,
  options,
  onChange,
  hint,
}: BaseFieldProps & {
  value: T
  options: { value: T; label: string }[]
  onChange: (v: T) => void
}) {
  return (
    <FieldWrap label={label} hint={hint}>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className={inputCls}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </FieldWrap>
  )
}

export function ColorField({
  label,
  value,
  onChange,
}: BaseFieldProps & {
  value: string
  onChange: (v: string) => void
}) {
  return (
    <FieldWrap label={label}>
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-9 w-12 cursor-pointer rounded border border-neutral-300 bg-white p-0.5"
        />
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={inputCls}
        />
      </div>
    </FieldWrap>
  )
}
