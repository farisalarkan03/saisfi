import type { ReactNode } from 'react'

export default function PhoneFrame({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto h-[780px] w-[390px] overflow-y-auto rounded-[2rem] border-8 border-neutral-900 bg-white shadow-xl">
      {children}
    </div>
  )
}
