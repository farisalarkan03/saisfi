import type { ReactNode } from 'react'

export default function PhoneFrame({ children }: { children: ReactNode }) {
  return (
    <div className="dash-keep mx-auto w-full max-w-[420px] overflow-hidden rounded-2xl border border-black/10 bg-white shadow-sm sm:h-[780px] sm:w-[390px] sm:max-w-none sm:overflow-y-auto sm:rounded-[2rem] sm:border-8 sm:border-neutral-900 sm:shadow-xl">
      {children}
    </div>
  )
}
