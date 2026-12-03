import { useEffect, useState } from 'react'

const STORAGE_KEY = 'saisfi-dashboard-theme'

export function useDashboardTheme() {
  const [dark, setDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) === 'dark'
    } catch {
      return false
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, dark ? 'dark' : 'light')
    } catch {
      // Abaikan bila storage diblokir browser
    }
  }, [dark])

  return { dark, setDark }
}
