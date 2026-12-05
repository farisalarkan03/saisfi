import { createContext, useContext } from 'react'
import type { PlanCode } from '@/lib/plans'
import type { Theme } from '@/types/sections'

export interface InvitationCtxValue {
  invSlug?: string
  guestSlug?: string | null
  guestName: string | null
  opened: boolean
  open: () => void
  preview: boolean
  templateId: string
  ornament: Theme['ornament']
  coupleTitle: string
  planCode?: PlanCode
}

export const InvitationCtx = createContext<InvitationCtxValue>(null as never)
export const useInvitation = () => useContext(InvitationCtx)

export function OrnamentDivider() {
  const { ornament } = useInvitation()
  if (ornament === 'none') return null

  if (ornament === 'floral') {
    return (
      <div className="my-4 flex items-center justify-center">
        <svg viewBox="0 0 120 26" className="h-6 w-32" aria-hidden="true">
          <line
            x1="4"
            y1="13"
            x2="45"
            y2="13"
            stroke="var(--c-primary)"
            strokeOpacity="0.38"
            strokeWidth="1"
            strokeLinecap="round"
          />
          <line
            x1="75"
            y1="13"
            x2="116"
            y2="13"
            stroke="var(--c-primary)"
            strokeOpacity="0.38"
            strokeWidth="1"
            strokeLinecap="round"
          />
          <path
            d="M45 13C52 13 56 10 60 6M75 13C68 13 64 16 60 20"
            fill="none"
            stroke="var(--c-primary)"
            strokeOpacity="0.72"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          <path
            d="M60 13C57 9 59 5 63 4C64 8 63 11 60 13Z"
            fill="var(--c-primary)"
            fillOpacity="0.72"
          />
          <path
            d="M60 13C63 17 61 21 57 22C56 18 57 15 60 13Z"
            fill="var(--c-primary)"
            fillOpacity="0.72"
          />
        </svg>
      </div>
    )
  }

  if (ornament === 'wave') {
    return (
      <div className="my-4 flex justify-center opacity-55" style={{ color: 'var(--c-primary)' }}>
        <svg viewBox="0 0 120 12" className="h-3 w-28 fill-none stroke-current" strokeWidth="1.5" aria-hidden="true">
          <path d="M2 6C14 1 26 11 38 6C50 1 62 11 74 6C86 1 98 11 118 6" />
        </svg>
      </div>
    )
  }

  return (
    <div className="my-4 flex items-center justify-center gap-2 opacity-60" style={{ color: 'var(--c-primary)' }}>
      <span className="h-px w-12 bg-current" />
      <span className="h-2 w-2 rotate-45 border border-current" />
      <span className="h-px w-12 bg-current" />
    </div>
  )
}
