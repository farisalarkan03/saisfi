import { Suspense, lazy } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import RequireAuth from '@/components/RequireAuth'
import RequireSuperAdmin from '@/components/RequireSuperAdmin'
import RoleRedirect from '@/components/RoleRedirect'
import LandingPage from '@/pages/LandingPage'
import BuilderPage from '@/pages/admin/BuilderPage'
import CheckInPage from '@/pages/admin/CheckInPage'
import GuestsPage from '@/pages/admin/GuestsPage'
import InvitationsPage from '@/pages/admin/InvitationsPage'
import LoginPage from '@/pages/admin/LoginPage'
import NewInvitationPage from '@/pages/admin/NewInvitationPage'
import PagesListPage from '@/pages/admin/PagesListPage'
import SuperAdminPage from '@/pages/superadmin/SuperAdminPage'
import NotFound from '@/pages/NotFound'
import CustomPageView from '@/pages/public/CustomPageView'
import ExamplesPage from '@/pages/public/ExamplesPage'
import InvitationPage from '@/pages/public/InvitationPage'
import LegalPage from '@/pages/public/LegalPage'
import SharedGuestsPage from '@/pages/public/SharedGuestsPage'

const PageEditorPage = lazy(() => import('@/pages/admin/PageEditorPage'))

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Landing Page & Halaman Informasi SAISFI */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/harga" element={<LandingPage />} />
        <Route path="/contoh" element={<ExamplesPage />} />
        <Route path="/syarat-ketentuan" element={<LegalPage kind="terms" />} />
        <Route path="/kebijakan-privasi" element={<LegalPage kind="privacy" />} />

        {/* Super Admin */}
        <Route
          path="/superadmin"
          element={
            <RequireSuperAdmin>
              <SuperAdminPage />
            </RequireSuperAdmin>
          }
        />

        {/* Admin / Customer */}
        <Route path="/admin/login" element={<LoginPage />} />
        <Route path="/admin" element={<RoleRedirect />} />
        <Route
          path="/admin/invitations"
          element={
            <RequireAuth>
              <InvitationsPage />
            </RequireAuth>
          }
        />
        <Route
          path="/admin/invitations/new"
          element={
            <RequireAuth>
              <NewInvitationPage />
            </RequireAuth>
          }
        />
        <Route
          path="/admin/invitations/:id/builder"
          element={
            <RequireAuth>
              <BuilderPage />
            </RequireAuth>
          }
        />
        <Route
          path="/admin/invitations/:id/guests"
          element={
            <RequireAuth>
              <GuestsPage />
            </RequireAuth>
          }
        />
        <Route
          path="/admin/invitations/:id/checkin"
          element={
            <RequireAuth>
              <CheckInPage />
            </RequireAuth>
          }
        />
        <Route
          path="/admin/pages"
          element={
            <RequireAuth>
              <PagesListPage />
            </RequireAuth>
          }
        />
        <Route
          path="/admin/pages/:id/editor"
          element={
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
          }
        />

        {/* Publik (Halaman Page Builder, Undangan & Tamu & Berbagi Daftar) */}
        <Route path="/p/:pageSlug" element={<CustomPageView />} />
        <Route path="/share/:shareToken" element={<SharedGuestsPage />} />
        <Route path="/:invSlug" element={<InvitationPage />} />
        <Route path="/:invSlug/:guestSlug" element={<InvitationPage />} />

        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  )
}
