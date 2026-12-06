import { useCallback, useSyncExternalStore } from 'react'

const STORAGE_KEY = 'saisfi-dashboard-theme'
const listeners = new Set<() => void>()

function read(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'dark'
  } catch {
    return false
  }
}

function subscribe(cb: () => void) {
  listeners.add(cb)
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) cb()
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(cb)
    window.removeEventListener('storage', onStorage)
  }
}

/** Tema dashboard dibagi lintas komponen (AdminLayout, halaman, builder) lewat satu store. */
export function useDashboardTheme() {
  const dark = useSyncExternalStore(subscribe, read, () => false)

  const setDark = useCallback((value: boolean) => {
    try {
      localStorage.setItem(STORAGE_KEY, value ? 'dark' : 'light')
    } catch {
      // Abaikan bila storage diblokir browser
    }
    listeners.forEach((l) => l())
  }, [])

  return { dark, setDark }
}
