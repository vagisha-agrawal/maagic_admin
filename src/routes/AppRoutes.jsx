import { Navigate, Route, Routes } from 'react-router-dom';
import { AdminLayout } from '../components/layout/AdminLayout.jsx';
import { AuditLogsPage } from '../pages/AuditLogsPage.jsx';
import { ContactPage } from '../pages/ContactPage.jsx';
import { ContributionsPage } from '../pages/ContributionsPage.jsx';
import { DashboardPage } from '../pages/DashboardPage.jsx';
import { EventDetailPage } from '../pages/EventDetailPage.jsx';
import { EventFormPage } from '../pages/EventFormPage.jsx';
import { EventsPage } from '../pages/EventsPage.jsx';
import { ExpensesPage } from '../pages/ExpensesPage.jsx';
import { GeneralMembersPage } from '../pages/GeneralMembersPage.jsx';
import { LifeMembersPage } from '../pages/LifeMembersPage.jsx';
import { LoginPage } from '../pages/LoginPage.jsx';
import { MemberContributionsPage } from '../pages/MemberContributionsPage.jsx';
import { MemberDetailPage } from '../pages/MemberDetailPage.jsx';
import { MemberFormPage } from '../pages/MemberFormPage.jsx';
import { MembersPage } from '../pages/MembersPage.jsx';
import { PrivacyPolicyPage } from '../pages/PrivacyPolicyPage.jsx';
import { ReportsPage } from '../pages/ReportsPage.jsx';
import { SettingsPage } from '../pages/SettingsPage.jsx';
import { ProtectedRoute } from './ProtectedRoute.jsx';

export function AppRoutes() {
  return (
    <Routes>
      {/* Public Route */}
      <Route path="/login" element={<LoginPage />} />

      {/* Protected Admin Routes */}
      <Route element={<ProtectedRoute />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="dashboard" element={<DashboardPage />} />

          {/* Members */}
          <Route path="members" element={<MembersPage />} />
          <Route path="members/new" element={<MemberFormPage />} />
          <Route path="members/:id" element={<MemberDetailPage />} />
          <Route path="members/:id/edit" element={<MemberFormPage />} />

          <Route path="life-members" element={<LifeMembersPage />} />
          <Route
            path="life-members/contributions"
            element={<MemberContributionsPage mode="life" />}
          />

          <Route path="general-members" element={<GeneralMembersPage />} />
          <Route
            path="general-members/contributions"
            element={<MemberContributionsPage mode="general" />}
          />

          {/* Contributions / Donations */}
          <Route path="contributions" element={<ContributionsPage />} />

          {/* Events */}
          <Route path="events" element={<EventsPage />} />
          <Route path="events/new" element={<EventFormPage />} />
          <Route path="events/:id" element={<EventDetailPage />} />
          <Route path="events/:id/edit" element={<EventFormPage />} />

          {/* Expenses & Reports */}
          <Route path="expenses" element={<ExpensesPage />} />
          <Route path="reports" element={<ReportsPage />} />

          {/* Governance & Settings */}
          <Route path="contact" element={<ContactPage />} />
          <Route path="privacy-policy" element={<PrivacyPolicyPage />} />
          <Route path="audit-logs" element={<AuditLogsPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
      </Route>

      {/* Default & Fallback */}
      <Route path="/" element={<Navigate to="/admin/dashboard" replace />} />
      <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
    </Routes>
  );
}
