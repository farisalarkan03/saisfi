import { Outlet } from 'react-router-dom'
import HelpChat from './HelpChat'

/** Pembungkus halaman landing publik: konten + chat bantuan yang tetap ada saat pindah halaman. */
export default function LandingShell() {
  return (
    <>
      <Outlet />
      <HelpChat />
    </>
  )
}
