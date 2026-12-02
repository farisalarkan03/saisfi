import { BrowserRouter, Route, Routes } from 'react-router-dom'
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
import SuperAdminPage from '@/pages/superadmin/SuperAdminPage'
import NotFound from '@/pages/NotFound'
import ExamplesPage from '@/pages/public/ExamplesPage'
import InvitationPage from '@/pages/public/InvitationPage'
import LegalPage from '@/pages/public/LegalPage'
import SharedGuestsPage from '@/pages/public/SharedGuestsPage'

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

        {/* Publik (Undangan & Tamu & Berbagi Daftar) */}
        <Route path="/share/:shareToken" element={<SharedGuestsPage />} />
        <Route path="/:invSlug" element={<InvitationPage />} />
        <Route path="/:invSlug/:guestSlug" element={<InvitationPage />} />

        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  )
}
