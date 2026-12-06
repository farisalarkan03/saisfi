import { Link } from 'react-router-dom'
import type { ReactNode } from 'react'
import { appUrl, isSplitDomainMode } from '@/lib/domains'

/** Tautan ke dashboard (app.saisfi.my.id di produksi, /admin/* di localhost & preview). */
export default function AppLink({
  to,
  className,
  children,
}: {
  to: '/' | '/login' | '/pages'
  className?: string
  children: ReactNode
}) {
  if (isSplitDomainMode()) {
    return (
      <a href={appUrl(to)} className={className}>
        {children}
      </a>
    )
  }
  const legacy = to === '/' ? '/admin' : `/admin${to}`
  return (
    <Link to={legacy} className={className}>
      {children}
    </Link>
  )
}
