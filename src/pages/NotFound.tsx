import { Link } from 'react-router-dom'

export default function NotFound({ message = 'Halaman tidak ditemukan.' }: { message?: string }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-neutral-50 px-6 text-center text-neutral-800">
      <p className="text-xs font-semibold tracking-[0.25em] text-neutral-400 uppercase">404</p>
      <h1 className="mt-2 text-xl font-semibold">Tidak Ditemukan</h1>
      <p className="mt-2 max-w-sm text-sm text-neutral-500">{message}</p>
      <Link
        to="/admin/login"
        className="mt-6 rounded-lg border border-neutral-300 bg-white px-4 py-2 text-xs font-medium text-neutral-700 hover:bg-neutral-100"
      >
        Masuk ke Admin
      </Link>
    </div>
  )
}
