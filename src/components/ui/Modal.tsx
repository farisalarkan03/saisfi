import { useEffect, type ReactNode } from 'react'

/** Pembungkus dialog aksesibel (role="dialog", aria-modal, Escape untuk menutup). */
export default function Modal({
  onClose,
  ariaLabel,
  ariaLabelledBy,
  maxWidthClass = 'max-w-md',
  overlayClassName = 'bg-[#0B1F3A]/50',
  children,
}: {
  onClose: () => void
  ariaLabel?: string
  ariaLabelledBy?: string
  maxWidthClass?: string
  overlayClassName?: string
  children: ReactNode
}) {
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      className={`fixed inset-0 z-50 flex items-end justify-center p-0 backdrop-blur-sm sm:items-center sm:p-4 ${overlayClassName}`}
      onClick={onClose}
    >
      <div className={`w-full ${maxWidthClass}`} onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>
  )
}
