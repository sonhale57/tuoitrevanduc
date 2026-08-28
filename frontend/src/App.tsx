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
import { RetreatStatusLookup } from "@/pages/RetreatStatusLookup";
import { SocialPage } from "@/pages/SocialPage";
import { CategoryArchive } from "@/pages/CategoryArchive";
import { SinglePost } from "@/pages/SinglePost";

import { PermissionDenied } from "@/pages/PermissionDenied";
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
            <Route path="tra-cuu-dang-ky" element={<RetreatStatusLookup />} />
            <Route path="community" element={<SocialPage />} />
            <Route path="category/:slug" element={<CategoryArchive />} />
            <Route path="post/:slug" element={<SinglePost />} />
            <Route path="form/:slug" element={<PublicDynamicForm />} />
            <Route path="permission-denied" element={<PermissionDenied />} />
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
            <Route path="media" element={<MediaManagement />} />
            <Route path="members" element={<MemberManagement />} />
            <Route path="forms" element={<DynamicFormManagement />} />
            <Route path="forms/:id/submissions" element={<DynamicFormSubmissionsView />} />
            <Route path="system" element={<SystemManagement />} />
            <Route path="settings" element={<SystemSettingsConfig />} />
            <Route path="homepage" element={<HomepageSettings />} />
            <Route path="audit-logs" element={<AuditLogsManagement />} />
            <Route path="permission-denied" element={<PermissionDenied />} />
          </Route>

          {/* Fallback Catch-all Route */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
