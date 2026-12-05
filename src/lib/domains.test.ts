import { describe, expect, it } from 'vitest'
import { getAppRoutes, getHostSurface, stripAdminPrefix } from './domains'

describe('domain & surface routing helpers', () => {
  it('classifies saisfi.my.id, app.saisfi.my.id, admin.saisfi.my.id, and preview hosts', () => {
    expect(getHostSurface('saisfi.my.id')).toBe('public')
    expect(getHostSurface('www.saisfi.my.id')).toBe('public')
    expect(getHostSurface('app.saisfi.my.id')).toBe('app')
    expect(getHostSurface('admin.saisfi.my.id')).toBe('superadmin')
    expect(getHostSurface('localhost')).toBe('unified')
    expect(getHostSurface('c96dfb9f.saisfi.pages.dev')).toBe('unified')
  })

  it('builds clean routes on app/admin subdomains and /admin routes on unified hosts', () => {
    const appRoutes = getAppRoutes('app')
    expect(appRoutes.login).toBe('/login')
    expect(appRoutes.invitations).toBe('/invitations')
    expect(appRoutes.invitationBuilder('123')).toBe('/invitations/123/builder')
    expect(appRoutes.pages).toBe('/pages')

    const superRoutes = getAppRoutes('superadmin')
    expect(superRoutes.login).toBe('/login')
    expect(superRoutes.superadmin).toBe('/')

    const unifiedRoutes = getAppRoutes('unified')
    expect(unifiedRoutes.login).toBe('/admin/login')
    expect(unifiedRoutes.invitations).toBe('/admin/invitations')
    expect(unifiedRoutes.superadmin).toBe('/superadmin')
  })

  it('strips /admin prefix cleanly for legacy redirects', () => {
    expect(stripAdminPrefix('/admin')).toBe('/')
    expect(stripAdminPrefix('/admin/')).toBe('/')
    expect(stripAdminPrefix('/admin/login')).toBe('/login')
    expect(stripAdminPrefix('/admin/invitations/abc/builder')).toBe('/invitations/abc/builder')
  })
})
