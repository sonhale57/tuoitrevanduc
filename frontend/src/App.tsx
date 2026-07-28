import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/context/AuthContext";
import { AuthModal } from "@/components/AuthModal";
import { PublicLayout } from "@/layouts/PublicLayout";
import { AdminLayout } from "@/layouts/AdminLayout";

// Public Pages
import { Home } from "@/pages/Home";
import { Events } from "@/pages/Events";
import { Login } from "@/pages/Login";
import { Register } from "@/pages/Register";
import { RegisterRetreat } from "@/pages/RegisterRetreat";
import { SocialPage } from "@/pages/SocialPage";
import { CategoryArchive } from "@/pages/CategoryArchive";
import { SinglePost } from "@/pages/SinglePost";

import { HomepageSettings } from "@/pages/admin/HomepageSettings";
import { SystemSettingsConfig } from "@/pages/admin/SystemSettingsConfig";

// Admin Pages
import { Dashboard } from "@/pages/admin/Dashboard";
import { Attendance } from "@/pages/admin/Attendance";
import { ContentManagement } from "@/pages/admin/ContentManagement";
import { CategoryManagement } from "@/pages/admin/CategoryManagement";
import { EventManagement } from "@/pages/admin/EventManagement";
import { RetreatManagement } from "@/pages/admin/RetreatManagement";
import { SystemManagement } from "@/pages/admin/SystemManagement";
import { MediaManagement } from "@/pages/admin/MediaManagement";
import { MemberManagement } from "@/pages/admin/MemberManagement";

function App() {
  return (
    <AuthProvider>
      <AuthModal />
      <BrowserRouter>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<PublicLayout />}>
            <Route index element={<Home />} />
            <Route path="events" element={<Events />} />
            <Route path="login" element={<Login />} />
            <Route path="register" element={<Register />} />
            <Route path="register-retreat" element={<RegisterRetreat />} />
            <Route path="community" element={<SocialPage />} />
            <Route path="category/:slug" element={<CategoryArchive />} />
            <Route path="post/:slug" element={<SinglePost />} />
          </Route>

          {/* Admin Routes */}
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="content" element={<ContentManagement />} />
            <Route path="categories" element={<CategoryManagement />} />
            <Route path="events" element={<EventManagement />} />
            <Route path="retreats" element={<RetreatManagement />} />
            <Route path="attendance" element={<Attendance />} />
            <Route path="media" element={<MediaManagement />} />
            <Route path="members" element={<MemberManagement />} />
            <Route path="system" element={<SystemManagement />} />
            <Route path="settings" element={<SystemSettingsConfig />} />
            <Route path="homepage" element={<HomepageSettings />} />
          </Route>

          {/* Fallback Catch-all Route */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
