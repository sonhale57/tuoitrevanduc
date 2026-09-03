import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/context/AuthContext";
import { AuthModal } from "@/components/AuthModal";
import { PublicLayout } from "@/layouts/PublicLayout";
import { AdminLayout } from "@/layouts/AdminLayout";

// Public Pages
import { Home } from "@/pages/Home";
import { Login } from "@/pages/Login";
import { Register } from "@/pages/Register";
import { RegisterRetreat } from "@/pages/RegisterRetreat";
import { CategoryArchive } from "@/pages/CategoryArchive";
import { SinglePost } from "@/pages/SinglePost";
import { SinglePage } from "@/pages/SinglePage";
import { Contact } from "@/pages/Contact";
import { Search } from "@/pages/Search";

import { PermissionDenied } from "@/pages/PermissionDenied";
import { NotFound } from "@/pages/NotFound";
import { AuditLogsManagement } from "@/pages/admin/AuditLogsManagement";
import { HomepageSettings } from "@/pages/admin/HomepageSettings";
import { SystemSettingsConfig } from "@/pages/admin/SystemSettingsConfig";

import { PublicDynamicForm } from "@/pages/PublicDynamicForm";

// Admin Pages
import { Dashboard } from "@/pages/admin/Dashboard";
import { ContentManagement } from "@/pages/admin/ContentManagement";
import { CategoryManagement } from "@/pages/admin/CategoryManagement";
import { EventManagement } from "@/pages/admin/EventManagement";
import { RetreatManagement } from "@/pages/admin/RetreatManagement";
import { RetreatCheckIn } from "@/pages/admin/RetreatCheckIn";
import { RetreatAoTrang } from "@/pages/admin/RetreatAoTrang";
import { RetreatGroupDivision } from "@/pages/admin/RetreatGroupDivision";
import { SystemManagement } from "@/pages/admin/SystemManagement";
import { MediaManagement } from "@/pages/admin/MediaManagement";
import { MemberManagement } from "@/pages/admin/MemberManagement";
import { DynamicFormManagement } from "@/pages/admin/DynamicFormManagement";
import { DynamicFormSubmissionsView } from "@/pages/admin/DynamicFormSubmissionsView";
import { FinanceManagement } from "@/pages/admin/FinanceManagement";

function App() {
  return (
    <AuthProvider>
      <AuthModal />
      <BrowserRouter>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<PublicLayout />}>
            <Route index element={<Home />} />
            <Route path="login" element={<Login />} />
            <Route path="register" element={<Register />} />
            <Route path="register-retreat" element={<RegisterRetreat />} />
            <Route path="community" element={<Navigate to="/#community" replace />} />
            <Route path="category/:slug" element={<CategoryArchive />} />
            <Route path="post/:slug" element={<SinglePost />} />
            <Route path="page/:slug" element={<SinglePage />} />
            <Route path="contact" element={<Contact />} />
            <Route path="lien-he" element={<Contact />} />
            <Route path="search" element={<Search />} />
            <Route path="form/:slug" element={<PublicDynamicForm />} />
            <Route path="permission-denied" element={<PermissionDenied />} />
            <Route path="*" element={<NotFound />} />
          </Route>

          {/* Admin Routes */}
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="content" element={<ContentManagement />} />
            <Route path="categories" element={<CategoryManagement />} />
            <Route path="events" element={<EventManagement />} />
            <Route path="retreats" element={<RetreatManagement />} />
            <Route path="retreat-checkin" element={<RetreatCheckIn />} />
            <Route path="retreat-aotrang" element={<RetreatAoTrang />} />
            <Route path="retreat-groups" element={<RetreatGroupDivision />} />
            <Route path="finance" element={<FinanceManagement />} />
            <Route path="media" element={<MediaManagement />} />
            <Route path="members" element={<MemberManagement />} />
            <Route path="forms" element={<DynamicFormManagement />} />
            <Route path="forms/:id/submissions" element={<DynamicFormSubmissionsView />} />
            <Route path="system" element={<SystemManagement />} />
            <Route path="settings" element={<SystemSettingsConfig />} />
            <Route path="homepage" element={<HomepageSettings />} />
            <Route path="audit-logs" element={<AuditLogsManagement />} />
            <Route path="permission-denied" element={<PermissionDenied />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
