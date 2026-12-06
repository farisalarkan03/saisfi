export type HostSurface = 'public' | 'app' | 'superadmin' | 'unified'

const PUBLIC_HOST = 'saisfi.my.id'
const APP_HOST = 'app.saisfi.my.id'
const SUPERADMIN_HOST = 'admin.saisfi.my.id'

export function getHostSurface(hostname?: string): HostSurface {
  const host = (
    hostname ?? (typeof window !== 'undefined' ? window.location.hostname : '')
  ).toLowerCase()

  if (host === APP_HOST) return 'app'
  if (host === SUPERADMIN_HOST) return 'superadmin'
  if (host === PUBLIC_HOST || host === `www.${PUBLIC_HOST}`) return 'public'
  // localhost, 127.0.0.1, *.pages.dev tetap memakai mode unified agar semua rute bekerja di 1 domain preview
  return 'unified'
}

export function isSplitDomainMode(hostname?: string): boolean {
  return getHostSurface(hostname) !== 'unified'
}

export function getPublicOrigin(): string {
  if (typeof window === 'undefined') return `https://${PUBLIC_HOST}`
  return isSplitDomainMode() ? `https://${PUBLIC_HOST}` : window.location.origin
}

export function getAppOrigin(): string {
  if (typeof window === 'undefined') return `https://${APP_HOST}`
  return isSplitDomainMode() ? `https://${APP_HOST}` : window.location.origin
}

export function getSuperAdminOrigin(): string {
  if (typeof window === 'undefined') return `https://${SUPERADMIN_HOST}`
  return isSplitDomainMode() ? `https://${SUPERADMIN_HOST}` : window.location.origin
}

export function publicUrl(path = '/'): string {
  const clean = path.startsWith('/') ? path : `/${path}`
  return `${getPublicOrigin()}${clean}`
}

export function appUrl(path = '/'): string {
  const clean = path.startsWith('/') ? path : `/${path}`
  return `${getAppOrigin()}${clean}`
}

export function superAdminUrl(path = '/'): string {
  const clean = path.startsWith('/') ? path : `/${path}`
  return `${getSuperAdminOrigin()}${clean}`
}

/**
 * Mengarahkan browser ke admin.saisfi.my.id sambil meneruskan token sesi aktif
 * melalui URL fragment (#) yang langsung dihapus di sisi penerima (tidak pernah dikirim ke jaringan/server).
 */
export function redirectToSuperAdminWithSession(
  session: { access_token?: string; refresh_token?: string } | null | undefined,
  path = '/',
): void {
  const dest = superAdminUrl(path)
  if (isSplitDomainMode() && session?.access_token && session?.refresh_token) {
    const hash = new URLSearchParams({
      handoff_at: session.access_token,
      handoff_rt: session.refresh_token,
    }).toString()
    window.location.replace(`${dest}#${hash}`)
    return
  }
  window.location.replace(dest)
}

/**
 * Mengembalikan path internal router sesuai hostname aktif:
 * - Di app.saisfi.my.id & admin.saisfi.my.id: rute bersih (/login, /invitations, /pages, /)
 * - Di localhost / *.pages.dev: rute legacy (/admin/login, /admin/invitations, /admin/pages, /superadmin)
 */
export function getAppRoutes(surface: HostSurface = getHostSurface()) {
  const clean = surface === 'app' || surface === 'superadmin'
  return {
    login: clean ? '/login' : '/admin/login',
    adminHome: clean ? '/' : '/admin',
    invitations: clean ? '/invitations' : '/admin/invitations',
    newInvitation: clean ? '/invitations/new' : '/admin/invitations/new',
    invitationBuilder: (id: string) =>
      clean ? `/invitations/${id}/builder` : `/admin/invitations/${id}/builder`,
    invitationGuests: (id: string) =>
      clean ? `/invitations/${id}/guests` : `/admin/invitations/${id}/guests`,
    invitationCheckin: (id: string) =>
      clean ? `/invitations/${id}/checkin` : `/admin/invitations/${id}/checkin`,
    pages: clean ? '/pages' : '/admin/pages',
    pageEditor: (id: string) =>
      clean ? `/pages/${id}/editor` : `/admin/pages/${id}/editor`,
    forms: clean ? '/forms' : '/admin/forms',
    formWorkspace: (id: string) =>
      clean ? `/forms/${id}` : `/admin/forms/${id}`,
    formEditor: (id: string) =>
      clean ? `/forms/${id}/editor` : `/admin/forms/${id}/editor`,
    superadmin: surface === 'superadmin' ? '/' : '/superadmin',
  }
}

/**
 * Mengubah path legacy /admin/... menjadi path bersih di app.saisfi.my.id.
 * Contoh: /admin/login -> /login, /admin/invitations -> /invitations, /admin -> /
 */
export function stripAdminPrefix(pathname: string): string {
  if (pathname === '/admin' || pathname === '/admin/') return '/'
  if (pathname.startsWith('/admin/')) return pathname.slice('/admin'.length)
  return pathname
}
