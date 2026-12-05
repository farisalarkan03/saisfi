import { Suspense, lazy, useEffect } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import RequireAuth from '@/components/RequireAuth'
import RequireSuperAdmin from '@/components/RequireSuperAdmin'
import RoleRedirect from '@/components/RoleRedirect'
import { appUrl, getHostSurface, stripAdminPrefix, superAdminUrl } from '@/lib/domains'
import LandingPage from '@/pages/LandingPage'
import BuilderPage from '@/pages/admin/BuilderPage'
import CheckInPage from '@/pages/admin/CheckInPage'
import GuestsPage from '@/pages/admin/GuestsPage'
import InvitationsPage from '@/pages/admin/InvitationsPage'
import LoginPage from '@/pages/admin/LoginPage'
import NewInvitationPage from '@/pages/admin/NewInvitationPage'
import PagesListPage from '@/pages/admin/PagesListPage'
import FormsListPage from '@/pages/admin/FormsListPage'
import FormWorkspacePage from '@/pages/admin/FormWorkspacePage'
import SuperAdminPage from '@/pages/superadmin/SuperAdminPage'
import NotFound from '@/pages/NotFound'
import CustomPageView from '@/pages/public/CustomPageView'
import ExamplesPage from '@/pages/public/ExamplesPage'
import InvitationPage from '@/pages/public/InvitationPage'
import LegalPage from '@/pages/public/LegalPage'
import PublicFormPage from '@/pages/public/PublicFormPage'
import SharedGuestsPage from '@/pages/public/SharedGuestsPage'

const PageEditorPage = lazy(() => import('@/pages/admin/PageEditorPage'))
const FormEditorPage = lazy(() => import('@/pages/admin/FormEditorPage'))

const PageEditorSuspense = (
  <RequireAuth>
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-[#F6F8FB]">
          <Loader2 size={28} className="animate-spin text-[#1E7AD2]" />
        </div>
      }
    >
      <PageEditorPage />
    </Suspense>
  </RequireAuth>
)

const FormEditorSuspense = (
  <RequireAuth>
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-[#F6F8FB]">
          <Loader2 size={28} className="animate-spin text-[#1E7AD2]" />
        </div>
      }
    >
      <FormEditorPage />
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

export default function App() {
  const surface = getHostSurface()

  // 1. app.saisfi.my.id — Dashboard Customer
  if (surface === 'app') {
    return (
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<RoleRedirect />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/invitations" element={<RequireAuth><InvitationsPage /></RequireAuth>} />
          <Route path="/invitations/new" element={<RequireAuth><NewInvitationPage /></RequireAuth>} />
          <Route path="/invitations/:id/builder" element={<RequireAuth><BuilderPage /></RequireAuth>} />
          <Route path="/invitations/:id/guests" element={<RequireAuth><GuestsPage /></RequireAuth>} />
          <Route path="/invitations/:id/checkin" element={<RequireAuth><CheckInPage /></RequireAuth>} />
          <Route path="/pages" element={<RequireAuth><PagesListPage /></RequireAuth>} />
          <Route path="/pages/:id/editor" element={PageEditorSuspense} />
          <Route path="/forms" element={<RequireAuth><FormsListPage /></RequireAuth>} />
          <Route path="/forms/:id" element={<RequireAuth><FormWorkspacePage /></RequireAuth>} />
          <Route path="/forms/:id/editor" element={FormEditorSuspense} />

          {/* Kompatibilitas URL lama /admin/* */}
          <Route path="/admin" element={<Navigate to="/" replace />} />
          <Route path="/admin/*" element={<LegacyAdminLocalRedirect />} />
          <Route path="/superadmin" element={<ExternalRedirect to={superAdminUrl('/')} />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    )
  }

  // 2. admin.saisfi.my.id — Portal Super Admin
  if (surface === 'superadmin') {
    return (
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<RequireSuperAdmin><SuperAdminPage /></RequireSuperAdmin>} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/superadmin" element={<Navigate to="/" replace />} />
          {/* Akses langsung builder/pages bagi Super Admin di origin yang sama */}
          <Route path="/invitations" element={<RequireAuth><InvitationsPage /></RequireAuth>} />
          <Route path="/invitations/new" element={<RequireAuth><NewInvitationPage /></RequireAuth>} />
          <Route path="/invitations/:id/builder" element={<RequireAuth><BuilderPage /></RequireAuth>} />
          <Route path="/invitations/:id/guests" element={<RequireAuth><GuestsPage /></RequireAuth>} />
          <Route path="/invitations/:id/checkin" element={<RequireAuth><CheckInPage /></RequireAuth>} />
          <Route path="/pages" element={<RequireAuth><PagesListPage /></RequireAuth>} />
          <Route path="/pages/:id/editor" element={PageEditorSuspense} />
          <Route path="/forms" element={<RequireAuth><FormsListPage /></RequireAuth>} />
          <Route path="/forms/:id" element={<RequireAuth><FormWorkspacePage /></RequireAuth>} />
          <Route path="/forms/:id/editor" element={FormEditorSuspense} />
          <Route path="/admin/*" element={<LegacyAdminLocalRedirect />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    )
  }

  // 3. saisfi.my.id (public) atau localhost / *.pages.dev (unified)
  return (
    <BrowserRouter>
      <Routes>
        {/* Landing Page & Halaman Informasi SAISFI */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/harga" element={<LandingPage />} />
        <Route path="/contoh" element={<ExamplesPage />} />
        <Route path="/syarat-ketentuan" element={<LegalPage kind="terms" />} />
        <Route path="/kebijakan-privasi" element={<LegalPage kind="privacy" />} />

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
            <Route path="/admin/invitations" element={<RequireAuth><InvitationsPage /></RequireAuth>} />
            <Route path="/admin/invitations/new" element={<RequireAuth><NewInvitationPage /></RequireAuth>} />
            <Route path="/admin/invitations/:id/builder" element={<RequireAuth><BuilderPage /></RequireAuth>} />
            <Route path="/admin/invitations/:id/guests" element={<RequireAuth><GuestsPage /></RequireAuth>} />
            <Route path="/admin/invitations/:id/checkin" element={<RequireAuth><CheckInPage /></RequireAuth>} />
            <Route path="/admin/pages" element={<RequireAuth><PagesListPage /></RequireAuth>} />
            <Route path="/admin/pages/:id/editor" element={PageEditorSuspense} />
            <Route path="/admin/forms" element={<RequireAuth><FormsListPage /></RequireAuth>} />
            <Route path="/admin/forms/:id" element={<RequireAuth><FormWorkspacePage /></RequireAuth>} />
            <Route path="/admin/forms/:id/editor" element={FormEditorSuspense} />
          </>
        )}

        {/* Publik (Halaman Page Builder, Form Builder, Undangan & Tamu & Berbagi Daftar) */}
        <Route path="/p/:pageSlug" element={<CustomPageView />} />
        <Route path="/f/:formSlug" element={<PublicFormPage />} />
        <Route path="/share/:shareToken" element={<SharedGuestsPage />} />
        <Route path="/:invSlug" element={<InvitationPage />} />
        <Route path="/:invSlug/:guestSlug" element={<InvitationPage />} />

        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  )
}
