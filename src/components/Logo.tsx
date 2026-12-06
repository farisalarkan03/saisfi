/**
 * Logo SAISFI (wordmark + ikon). `variant="light"` = putih, untuk latar gelap / hero biru.
 * Di dashboard mode gelap, kirim `variant="light"`. Ukur lewat className tinggi, mis. "h-8". Berkas: public/logo.svg & public/logo-white.svg.
 */
export default function Logo({
  variant = 'dark',
  className = 'h-8',
}: {
  variant?: 'dark' | 'light'
  className?: string
}) {
  return (
    <img
      src={variant === 'light' ? '/logo-white.svg' : '/logo.svg'}
      alt="SAISFI"
      className={`block w-auto shrink-0 ${className}`}
      draggable={false}
    />
  )
}
