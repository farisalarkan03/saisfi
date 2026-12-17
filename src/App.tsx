import { Component, Suspense, lazy, useEffect, type ErrorInfo, type ReactNode } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import RequireAuth from '@/components/RequireAuth'
import RequireSuperAdmin from '@/components/RequireSuperAdmin'
import RoleRedirect from '@/components/RoleRedirect'
import { appUrl, getHostSurface, stripAdminPrefix, superAdminUrl } from '@/lib/domains'
import LandingShell from '@/components/helpchat/LandingShell'
import LandingPage from '@/pages/LandingPage'

const InvitationLanding = lazy(() => import('@/pages/InvitationLanding'))
const PageLanding = lazy(() => import('@/pages/PageLanding'))
const BuilderPage = lazy(() => import('@/pages/admin/BuilderPage'))
const CheckInPage = lazy(() => import('@/pages/admin/CheckInPage'))
const GuestsPage = lazy(() => import('@/pages/admin/GuestsPage'))
const InvitationsPage = lazy(() => import('@/pages/admin/InvitationsPage'))
const LoginPage = lazy(() => import('@/pages/admin/LoginPage'))
const NewInvitationPage = lazy(() => import('@/pages/admin/NewInvitationPage'))
const PageEditorPage = lazy(() => import('@/pages/admin/PageEditorPage'))
const PagesListPage = lazy(() => import('@/pages/admin/PagesListPage'))
const SuperAdminPage = lazy(() => import('@/pages/superadmin/SuperAdminPage'))
const NotFound = lazy(() => import('@/pages/NotFound'))
const CustomPageView = lazy(() => import('@/pages/public/CustomPageView'))
const ExamplesPage = lazy(() => import('@/pages/public/ExamplesPage'))
const InvitationPage = lazy(() => import('@/pages/public/InvitationPage'))
const LegalPage = lazy(() => import('@/pages/public/LegalPage'))
const SharedGuestsPage = lazy(() => import('@/pages/public/SharedGuestsPage'))

function LegacyPageSlugRedirect() {
  const { pageSlug } = useParams<{ pageSlug: string }>()
  const { search } = useLocation()
  return <Navigate to={`/${pageSlug ?? ''}${search}`} replace />
}

function LegacyInvitationRedirect() {
  const { invSlug, guestSlug } = useParams<{ invSlug: string; guestSlug?: string }>()
  const { search } = useLocation()
  return <Navigate to={`/invite/${invSlug ?? ''}${guestSlug ? `/${guestSlug}` : ''}${search}`} replace />
}

function PageLoader() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-[#F6F8FB]">
      <Loader2 size={28} className="animate-spin text-[#1E7AD2]" />
    </div>
  )
}

const PageEditorSuspense = (
  <RequireAuth>
    <Suspense fallback={<PageLoader />}>
      <PageEditorPage />
    </Suspense>
  </RequireAuth>
)

function ExternalRedirect({ to }: { to: string }) {
  useEffect(() => {
    window.location.replace(to)
  }, [to])
  return (
    <div className="flex min-h-dvh items-center justify-center bg-[#F6F8FB] text-sm text-neutral-500">
      Mengalihkan ke halaman tujuan…
    </div>
  )
}

function LegacyAdminToAppRedirect() {
  const location = useLocation()
  const nextPath = stripAdminPrefix(location.pathname)
  return <ExternalRedirect to={appUrl(`${nextPath}${location.search}`)} />
}

function LegacyAdminLocalRedirect() {
  const location = useLocation()
  const nextPath = stripAdminPrefix(location.pathname)
  return <Navigate to={`${nextPath}${location.search}`} replace />
}

class AppErrorBoundary extends Component<
  { children: ReactNode },
  { error: Error | null }
> {
  state: { error: Error | null } = { error: null }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[AppErrorBoundary]', error, info)
    const msg = error?.message || ''
    const isChunkError =
      msg.includes('Failed to fetch dynamically imported module') ||
      msg.includes('Importing a module script failed') ||
      msg.includes('Loading chunk') ||
      error.name === 'ChunkLoadError'

    if (isChunkError && typeof window !== 'undefined') {
      const key = 'saisfi_chunk_reload_at'
      const last = Number(sessionStorage.getItem(key) || '0')
      if (Date.now() - last > 15_000) {
        sessionStorage.setItem(key, String(Date.now()))
        window.location.reload()
      }
    }
  }

  render() {
    if (this.state.error) {
      return (
        <div className="flex min-h-dvh flex-col items-center justify-center bg-[#F6F8FB] p-6 text-center text-neutral-900">
          <div className="max-w-md rounded-2xl border border-neutral-200 bg-white p-6 shadow-xs">
            <h1 className="text-base font-bold">Halaman gagal dimuat</h1>
            <p className="mt-2 text-xs text-neutral-500">
              Kemungkinan ada pembaruan versi aplikasi. Silakan muat ulang halaman ini.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 rounded-full bg-[#111315] px-5 py-2 text-xs font-semibold text-white hover:opacity-90"
            >
              Muat Ulang Halaman
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

export default function App() {
  return (
    <AppErrorBoundary>
      <AppRoutes />
    </AppErrorBoundary>
  )
}

function AppRoutes() {
  const surface = getHostSurface()

  // 1. app.saisfi.my.id — Dashboard Customer
  if (surface === 'app') {
    return (
      <BrowserRouter>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<RoleRedirect />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/dashboard" element={<RequireAuth><InvitationsPage /></RequireAuth>} />
            <Route path="/invitation" element={<RequireAuth><NewInvitationPage /></RequireAuth>} />
            <Route path="/invitation/:id/builder" element={<RequireAuth><BuilderPage /></RequireAuth>} />
            <Route path="/invitation/:id/guests" element={<RequireAuth><GuestsPage /></RequireAuth>} />
            <Route path="/invitation/:id/checkin" element={<RequireAuth><CheckInPage /></RequireAuth>} />
            <Route path="/pages" element={<RequireAuth><PagesListPage /></RequireAuth>} />
            <Route path="/pages/:id/editor" element={PageEditorSuspense} />

            {/* Kompatibilitas URL lama */}
            <Route path="/invitations" element={<Navigate to="/dashboard" replace />} />
            <Route path="/invitations/new" element={<Navigate to="/invitation" replace />} />
            <Route path="/invitations/*" element={<LegacyAdminLocalRedirect />} />
            <Route path="/admin" element={<Navigate to="/" replace />} />
            <Route path="/admin/*" element={<LegacyAdminLocalRedirect />} />
            <Route path="/superadmin" element={<ExternalRedirect to={superAdminUrl('/')} />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    )
  }

  // 2. admin.saisfi.my.id — Portal Super Admin
  if (surface === 'superadmin') {
    return (
      <BrowserRouter>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<RequireSuperAdmin><SuperAdminPage /></RequireSuperAdmin>} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/superadmin" element={<Navigate to="/" replace />} />
            {/* Akses langsung builder/pages bagi Super Admin di origin yang sama */}
            <Route path="/dashboard" element={<RequireAuth><InvitationsPage /></RequireAuth>} />
            <Route path="/invitation" element={<RequireAuth><NewInvitationPage /></RequireAuth>} />
            <Route path="/invitation/:id/builder" element={<RequireAuth><BuilderPage /></RequireAuth>} />
            <Route path="/invitation/:id/guests" element={<RequireAuth><GuestsPage /></RequireAuth>} />
            <Route path="/invitation/:id/checkin" element={<RequireAuth><CheckInPage /></RequireAuth>} />
            <Route path="/pages" element={<RequireAuth><PagesListPage /></RequireAuth>} />
            <Route path="/pages/:id/editor" element={PageEditorSuspense} />
            {/* Kompatibilitas URL lama */}
            <Route path="/invitations" element={<LegacyAdminLocalRedirect />} />
            <Route path="/invitations/*" element={<LegacyAdminLocalRedirect />} />
            <Route path="/admin/*" element={<LegacyAdminLocalRedirect />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    )
  }

  // 3. saisfi.my.id (public) atau localhost / *.pages.dev (unified)
  return (
    <BrowserRouter>
      <Suspense fallback={<PageLoader />}>
        <Routes>
        {/* Landing Page & Halaman Informasi SAISFI */}
        <Route element={<LandingShell />}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/invitation" element={<InvitationLanding />} />
          <Route path="/page" element={<PageLanding />} />
          <Route path="/harga" element={<InvitationLanding />} />
        </Route>
        <Route path="/contoh" element={<ExamplesPage />} />
        <Route path="/syarat-ketentuan" element={<LegalPage kind="terms" />} />
        <Route path="/kebijakan-privasi" element={<LegalPage kind="privacy" />} />
        <Route path="/terms" element={<LegalPage kind="terms" />} />
        <Route path="/privacy" element={<LegalPage kind="privacy" />} />

        {surface === 'public' ? (
          <>
            {/* Redirect domain utama saisfi.my.id/admin & /superadmin ke subdomain masing-masing */}
            <Route path="/superadmin" element={<ExternalRedirect to={superAdminUrl('/')} />} />
            <Route path="/admin" element={<ExternalRedirect to={appUrl('/')} />} />
            <Route path="/admin/*" element={<LegacyAdminToAppRedirect />} />
          </>
        ) : (
          <>
            {/* Unified mode (localhost & *.pages.dev preview) */}
            <Route path="/superadmin" element={<RequireSuperAdmin><SuperAdminPage /></RequireSuperAdmin>} />
            <Route path="/admin/login" element={<LoginPage />} />
            <Route path="/admin" element={<RoleRedirect />} />
            <Route path="/admin/dashboard" element={<RequireAuth><InvitationsPage /></RequireAuth>} />
            <Route path="/admin/invitation" element={<RequireAuth><NewInvitationPage /></RequireAuth>} />
            <Route path="/admin/invitation/:id/builder" element={<RequireAuth><BuilderPage /></RequireAuth>} />
            <Route path="/admin/invitation/:id/guests" element={<RequireAuth><GuestsPage /></RequireAuth>} />
            <Route path="/admin/invitation/:id/checkin" element={<RequireAuth><CheckInPage /></RequireAuth>} />
            <Route path="/admin/pages" element={<RequireAuth><PagesListPage /></RequireAuth>} />
            <Route path="/admin/pages/:id/editor" element={PageEditorSuspense} />
            {/* Kompatibilitas URL lama (unified) */}
            <Route path="/admin/invitations" element={<LegacyAdminLocalRedirect />} />
            <Route path="/admin/invitations/*" element={<LegacyAdminLocalRedirect />} />
          </>
        )}

        {/* Publik (Halaman Page Builder, Undangan & Tamu & Berbagi Daftar) */}
        {/* URL lama /p/{slug} dialihkan ke /{slug} */}
        <Route path="/p/:pageSlug" element={<LegacyPageSlugRedirect />} />
        <Route path="/share/:shareToken" element={<SharedGuestsPage />} />
        {/* Undangan: /invite/{slug} dan /invite/{slug}/{tamu} */}
        <Route path="/invite/:invSlug" element={<InvitationPage />} />
        <Route path="/invite/:invSlug/:guestSlug" element={<InvitationPage />} />
        {/* /:slug = halaman Page Builder tayang; jika bukan halaman, dialihkan ke /invite/{slug} (link undangan lama) */}
        <Route path="/:invSlug" element={<CustomPageView />} />
        <Route path="/:invSlug/:guestSlug" element={<LegacyInvitationRedirect />} />

          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}
