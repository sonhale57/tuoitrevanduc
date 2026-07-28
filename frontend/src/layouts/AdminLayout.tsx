import React from "react";
import { Link, Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import {
  Sidebar as ShadcnSidebar,
  SidebarContent as ShadcnSidebarContent,
  SidebarGroup as ShadcnSidebarGroup,
  SidebarGroupContent as ShadcnSidebarGroupContent,
  SidebarGroupLabel as ShadcnSidebarGroupLabel,
  SidebarHeader as ShadcnSidebarHeader,
  SidebarMenu as ShadcnSidebarMenu,
  SidebarMenuButton as ShadcnSidebarMenuButton,
  SidebarMenuItem as ShadcnSidebarMenuItem,
  SidebarProvider as ShadcnSidebarProvider,
  SidebarTrigger as ShadcnSidebarTrigger,
  SidebarFooter as ShadcnSidebarFooter,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { LayoutDashboard, FileText, Folder, CalendarRange, UserCheck, Settings, LogOut, ShieldAlert, Bus, Image, Users, Home, Palette } from "lucide-react";

export const AdminLayout: React.FC = () => {
  const { isAuthenticated, isAdmin, user, logout, loading, hasPermission } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50 font-sans">
        <div className="flex flex-col items-center gap-4">
          <div className="animate-spin text-4xl text-primary">🌸</div>
          <p className="text-stone-500 font-semibold">Đang tải thông tin...</p>
        </div>
      </div>
    );
  }

  // Redirect to login if not authenticated or not admin
  if (!isAuthenticated || !isAdmin) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  const menuItemsConfig = [
    { title: "Tổng quan", icon: LayoutDashboard, path: "/admin" },
    { title: "Quản trị Nội dung", icon: FileText, path: "/admin/content", permission: "ManageContent" },
    { title: "Danh mục Bài viết", icon: Folder, path: "/admin/categories", permission: "ManageContent" },
    { title: "Quản lý Sự kiện", icon: CalendarRange, path: "/admin/events", permission: "ManageEvents" },
    { title: "Quản lý Khóa tu", icon: Bus, path: "/admin/retreats", permission: "ManageEvents" },
    { title: "Quản lý Tu Sinh", icon: Users, path: "/admin/members", permission: "ManageEvents" },
    { title: "Điểm danh Tu học", icon: UserCheck, path: "/admin/attendance", permission: "ManageAttendance" },
    { title: "Thư viện Media", icon: Image, path: "/admin/media" },
    { title: "Cài đặt Trang chủ", icon: Home, path: "/admin/homepage" },
    { title: "Cấu hình Giao diện", icon: Palette, path: "/admin/settings", permission: "ManageSystem" },
    { title: "Quản trị Users", icon: Settings, path: "/admin/system", permission: "ManageSystem" },
  ];

  // Filter menu items based on permissions
  const menuItems = menuItemsConfig.filter(
    (item) => !item.permission || hasPermission(item.permission, "read")
  );

  // Check if user has access to current path
  const currentMenuItem = menuItemsConfig.find((item) => item.path === location.pathname);
  const hasAccessToCurrentPage = !currentMenuItem?.permission || hasPermission(currentMenuItem.permission, "read");

  return (
    <ShadcnSidebarProvider>
      <div className="min-h-screen flex w-full bg-background font-sans">
        {/* Sidebar */}
        <ShadcnSidebar collapsible="icon" className="border-r border-stone-200">
          <ShadcnSidebarHeader className="border-b border-stone-100 p-4">
            <Link to="/" className="font-logo text-lg font-bold text-primary flex items-center gap-2">
              <span className="group-data-[collapsible=icon]:hidden">Tuổi trẻ Vạn Đức</span>
            </Link>
          </ShadcnSidebarHeader>

          <ShadcnSidebarContent>
            <ShadcnSidebarGroup>
              <ShadcnSidebarGroupLabel className="px-4 py-2 text-xs font-semibold text-stone-400 group-data-[collapsible=icon]:hidden">
                Hệ thống Quản lý
              </ShadcnSidebarGroupLabel>
              <ShadcnSidebarGroupContent>
                <ShadcnSidebarMenu>
                  {menuItems.map((item) => {
                    const isActive = location.pathname === item.path;
                    return (
                      <ShadcnSidebarMenuItem key={item.title}>
                        <ShadcnSidebarMenuButton
                          render={<Link to={item.path} />}
                          isActive={isActive}
                          tooltip={item.title}
                          className={`flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm transition-all duration-200 ${isActive
                            ? "bg-primary text-white shadow-sm"
                            : "text-stone-600 hover:bg-primary/5 hover:text-primary"
                            }`}
                        >
                          <item.icon className="h-4 w-4" />
                          <span className="group-data-[collapsible=icon]:hidden">{item.title}</span>
                        </ShadcnSidebarMenuButton>
                      </ShadcnSidebarMenuItem>
                    );
                  })}
                </ShadcnSidebarMenu>
              </ShadcnSidebarGroupContent>
            </ShadcnSidebarGroup>
          </ShadcnSidebarContent>

          <ShadcnSidebarFooter className="border-t border-stone-100 p-4">
            <div className="flex flex-col gap-2 group-data-[collapsible=icon]:items-center">
              <div className="flex items-center gap-2 group-data-[collapsible=icon]:hidden">
                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center font-bold text-primary">
                  {user?.fullName.charAt(0) || "A"}
                </div>
                <div className="overflow-hidden">
                  <p className="text-xs font-semibold truncate text-stone-800">{user?.fullName}</p>
                  <p className="text-[10px] text-stone-400 truncate">Admin</p>
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="w-full justify-start gap-2 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                onClick={logout}
              >
                <LogOut className="h-4 w-4" />
                <span className="group-data-[collapsible=icon]:hidden">Đăng xuất</span>
              </Button>
            </div>
          </ShadcnSidebarFooter>
        </ShadcnSidebar>

        {/* Content Wrapper */}
        <div className="flex-1 flex flex-col min-w-0">
          <header className="h-16 flex items-center gap-4 border-b px-6 bg-white sticky top-0 z-30">
            <ShadcnSidebarTrigger className="text-stone-500 hover:text-stone-800" />
            <h1 className="font-heading text-lg font-semibold text-stone-800">
              {menuItemsConfig.find((item) => item.path === location.pathname)?.title || "Admin Dashboard"}
            </h1>
          </header>

          <main className="flex-1 p-6 overflow-y-auto max-w-7xl w-full mx-auto">
            {hasAccessToCurrentPage ? (
              <Outlet />
            ) : (
              <div className="flex flex-col items-center justify-center py-20 text-center gap-4">
                <div className="p-4 bg-rose-50 text-rose-600 rounded-full">
                  <ShieldAlert className="h-12 w-12" />
                </div>
                <h2 className="font-heading text-xl font-bold text-neutral-850">Không có quyền truy cập</h2>
                <p className="text-stone-500 text-sm max-w-md">
                  Tài khoản của bạn không được phân quyền truy cập mục này. Vui lòng liên hệ Ban Quản Trị để cấp quyền.
                </p>
                <Link to="/admin">
                  <Button className="bg-primary hover:bg-primary/90 mt-2 text-white">Về trang tổng quan</Button>
                </Link>
              </div>
            )}
          </main>
        </div>
      </div>
    </ShadcnSidebarProvider>
  );
};
