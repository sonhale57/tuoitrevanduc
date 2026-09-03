import React, { useState } from "react";
import { Link, Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import {
  Sidebar as ShadcnSidebar,
  SidebarContent as ShadcnSidebarContent,
  SidebarGroup as ShadcnSidebarGroup,
  SidebarGroupContent as ShadcnSidebarGroupContent,
  SidebarHeader as ShadcnSidebarHeader,
  SidebarMenu as ShadcnSidebarMenu,
  SidebarMenuButton as ShadcnSidebarMenuButton,
  SidebarMenuItem as ShadcnSidebarMenuItem,
  SidebarProvider as ShadcnSidebarProvider,
  SidebarTrigger as ShadcnSidebarTrigger,
  SidebarFooter as ShadcnSidebarFooter,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import {
  LayoutDashboard,
  FileText,
  Folder,
  CalendarRange,
  UserCheck,
  Settings,
  LogOut,
  ShieldAlert,
  Bus,
  Image,
  Users,
  Home,
  Palette,
  History,
  FileSpreadsheet,
  Shirt,
  UsersRound,
  ChevronRight,
  Wallet
} from "lucide-react";

interface MenuItemConfig {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  path: string;
  permission?: string;
}

interface MenuSectionConfig {
  groupTitle: string;
  icon: React.ComponentType<{ className?: string }>;
  items: MenuItemConfig[];
}

export const AdminLayout: React.FC = () => {
  const { isAuthenticated, isAdmin, user, logout, loading, hasPermission } = useAuth();
  const location = useLocation();
  const [isLogoutConfirmOpen, setIsLogoutConfirmOpen] = useState(false);

  // Collapsible state for each section
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    "Tổng Quan": true,
    "Quản Lý Khóa Tu & Tu Sinh": true,
    "Tài Chính & Thu Chi": true,
    "Nội Dung & Sự Kiện": true,
    "Hệ Thống & Cài Đặt": true,
  });

  const toggleSection = (groupTitle: string) => {
    setOpenSections((prev) => ({
      ...prev,
      [groupTitle]: !prev[groupTitle],
    }));
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50 font-sans">
        <div className="flex flex-col items-center gap-3">
          <div className="animate-bounce text-4xl">🪷</div>
          <p className="text-stone-600 text-sm font-bold animate-pulse">Đang nạp hệ thống quản trị...</p>
        </div>
      </div>
    );
  }

  // Redirect to login if not authenticated or not admin
  if (!isAuthenticated || !isAdmin) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  // Structured Menu according to Shadcn Sidebar-07 spec with dedicated permissions
  const menuSectionsConfig: MenuSectionConfig[] = [
    {
      groupTitle: "Tổng Quan",
      icon: LayoutDashboard,
      items: [{ title: "Trang Tổng quan", icon: LayoutDashboard, path: "/admin" }],
    },
    {
      groupTitle: "Quản Lý Khóa Tu & Tu Sinh",
      icon: Bus,
      items: [
        { title: "Quản lý Khóa tu", icon: Bus, path: "/admin/retreats", permission: "ManageRetreats" },
        { title: "Check-in Tu Sinh", icon: UserCheck, path: "/admin/retreat-checkin", permission: "ManageCheckIn" },
        { title: "Chia Gia Đình", icon: UsersRound, path: "/admin/retreat-groups", permission: "ManageGroups" },
        { title: "Quản lý Áo Tràng", icon: Shirt, path: "/admin/retreat-aotrang", permission: "ManageAoTrang" },
        { title: "Hồ sơ Tu Sinh", icon: Users, path: "/admin/members", permission: "ManageMembers" },
      ],
    },
    {
      groupTitle: "Tài Chính & Thu Chi",
      icon: Wallet,
      items: [
        { title: "Sổ Quỹ & Thu Chi", icon: Wallet, path: "/admin/finance", permission: "ManageFinance" },
      ],
    },
    {
      groupTitle: "Nội Dung & Sự Kiện",
      icon: FileText,
      items: [
        { title: "Quản trị Bài viết", icon: FileText, path: "/admin/content", permission: "ManageContent" },
        { title: "Danh mục Bài viết", icon: Folder, path: "/admin/categories", permission: "ManageCategories" },
        { title: "Quản lý Sự kiện", icon: CalendarRange, path: "/admin/events", permission: "ManageEvents" },
        { title: "Thư viện Media", icon: Image, path: "/admin/media", permission: "ManageMedia" },
        { title: "Form Đăng ký", icon: FileSpreadsheet, path: "/admin/forms", permission: "ManageForms" },
      ],
    },
    {
      groupTitle: "Hệ Thống & Cài Đặt",
      icon: Settings,
      items: [
        { title: "Cài đặt Trang chủ", icon: Home, path: "/admin/homepage", permission: "ManageHomepage" },
        { title: "Cấu hình Giao diện", icon: Palette, path: "/admin/settings", permission: "ManageSettings" },
        { title: "Quản trị Users", icon: Settings, path: "/admin/system", permission: "ManageSystem" },
        { title: "Nhật ký Hệ thống", icon: History, path: "/admin/audit-logs", permission: "ManageAuditLogs" },
      ],
    },
  ];

  // Filter menu sections and items based on permissions
  const menuSections = menuSectionsConfig
    .map((sec) => ({
      ...sec,
      items: sec.items.filter((item) => !item.permission || hasPermission(item.permission, "read")),
    }))
    .filter((sec) => sec.items.length > 0);

  // Flatten items for path lookup
  const allMenuItems = menuSectionsConfig.flatMap((s) => s.items);
  const currentMenuItem = allMenuItems.find(
    (item) => item.path === location.pathname || (item.path !== "/admin" && location.pathname.startsWith(item.path))
  );
  const hasAccessToCurrentPage = !currentMenuItem?.permission || hasPermission(currentMenuItem.permission, "read");

  return (
    <ShadcnSidebarProvider defaultOpen={true}>
      <div className="h-screen overflow-hidden flex w-full bg-stone-50/60 font-sans text-stone-900 selection:bg-emerald-100 selection:text-emerald-900">
        {/* Sidebar Shadcn Sidebar-07 Clone */}
        <ShadcnSidebar collapsible="icon" className="border-r border-stone-200 bg-white transition-all duration-200 h-screen">
          <ShadcnSidebarHeader className="border-b border-stone-100 p-3 shrink-0">
            <Link to="/" className="flex items-center gap-3 overflow-hidden group">
              <div className="flex flex-col group-data-[collapsible=icon]:hidden">
                <img src="/images/logo3.png" alt="Logo Tuổi trẻ Vạn Đức" className="h-10" />
              </div>
            </Link>
          </ShadcnSidebarHeader>

          <ShadcnSidebarContent className="px-2 py-3 space-y-3">
            {menuSections.map((sec) => {
              const isGroupOpen = openSections[sec.groupTitle] ?? true;
              const hasActiveChild = sec.items.some(
                (item) =>
                  location.pathname === item.path ||
                  (item.path !== "/admin" && location.pathname.startsWith(item.path))
              );

              // Single item section (e.g. Tổng quan)
              if (sec.items.length === 1) {
                const item = sec.items[0];
                const isActive = location.pathname === item.path;
                return (
                  <ShadcnSidebarGroup key={sec.groupTitle} className="p-0">
                    <ShadcnSidebarMenu>
                      <ShadcnSidebarMenuItem>
                        <ShadcnSidebarMenuButton
                          render={<Link to={item.path} />}
                          isActive={isActive}
                          tooltip={item.title}
                          className={`flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold transition-all duration-150 ${isActive
                            ? "bg-emerald-600 text-white shadow-sm shadow-emerald-600/20 font-extrabold"
                            : "text-stone-700 hover:bg-emerald-50/70 hover:text-emerald-700 font-semibold"
                            }`}
                        >
                          <item.icon className={`h-4 w-4 shrink-0 ${isActive ? "text-white" : "text-stone-500"}`} />
                          <span className="group-data-[collapsible=icon]:hidden truncate">{item.title}</span>
                        </ShadcnSidebarMenuButton>
                      </ShadcnSidebarMenuItem>
                    </ShadcnSidebarMenu>
                  </ShadcnSidebarGroup>
                );
              }

              // Multi-item section with collapsible header
              return (
                <ShadcnSidebarGroup key={sec.groupTitle} className="p-0 space-y-1">
                  <button
                    type="button"
                    onClick={() => toggleSection(sec.groupTitle)}
                    className="w-full flex items-center justify-between px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-stone-400 hover:text-stone-600 transition-colors group-data-[collapsible=icon]:hidden"
                  >
                    <span>{sec.groupTitle}</span>
                    <ChevronRight
                      className={`h-3 w-3 transition-transform duration-200 ${isGroupOpen ? "rotate-90 text-stone-600" : ""
                        }`}
                    />
                  </button>

                  {(isGroupOpen || hasActiveChild) && (
                    <ShadcnSidebarGroupContent>
                      <ShadcnSidebarMenu className="space-y-0.5">
                        {sec.items.map((item) => {
                          const isActive =
                            location.pathname === item.path ||
                            (item.path !== "/admin" && location.pathname.startsWith(item.path));
                          return (
                            <ShadcnSidebarMenuItem key={item.title}>
                              <ShadcnSidebarMenuButton
                                render={<Link to={item.path} />}
                                isActive={isActive}
                                tooltip={item.title}
                                className={`flex items-center gap-3 px-3 py-2 rounded-xl text-xs transition-all duration-150 ${isActive
                                  ? "bg-emerald-600 text-white shadow-sm shadow-emerald-600/20 font-extrabold"
                                  : "text-stone-700 hover:bg-emerald-50/70 hover:text-emerald-700 font-semibold"
                                  }`}
                              >
                                <item.icon className={`h-4 w-4 shrink-0 ${isActive ? "text-white" : "text-stone-500"}`} />
                                <span className="group-data-[collapsible=icon]:hidden truncate">{item.title}</span>
                              </ShadcnSidebarMenuButton>
                            </ShadcnSidebarMenuItem>
                          );
                        })}
                      </ShadcnSidebarMenu>
                    </ShadcnSidebarGroupContent>
                  )}
                </ShadcnSidebarGroup>
              );
            })}
          </ShadcnSidebarContent>

          <ShadcnSidebarFooter className="border-t border-stone-100 p-3 shrink-0">
            <div className="flex flex-col gap-2 group-data-[collapsible=icon]:items-center">
              <div className="flex items-center gap-2.5 p-2 rounded-xl bg-stone-50 border border-stone-100 group-data-[collapsible=icon]:hidden">
                <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center font-extrabold text-xs shrink-0">
                  {user?.fullName?.charAt(0) || "A"}
                </div>
                <div className="overflow-hidden flex-1">
                  <p className="text-xs font-bold text-stone-900 truncate leading-tight">{user?.fullName}</p>
                  <p className="text-[10px] font-medium text-stone-500 truncate">Quản trị viên</p>
                </div>
              </div>

              <Button
                variant="ghost"
                size="sm"
                className="w-full justify-start gap-2 text-xs font-bold text-rose-600 hover:bg-rose-50 hover:text-rose-700 rounded-xl"
                onClick={() => setIsLogoutConfirmOpen(true)}
              >
                <LogOut className="h-4 w-4 shrink-0" />
                <span className="group-data-[collapsible=icon]:hidden">Đăng xuất</span>
              </Button>
            </div>
          </ShadcnSidebarFooter>
        </ShadcnSidebar>

        <ConfirmModal
          isOpen={isLogoutConfirmOpen}
          onClose={() => setIsLogoutConfirmOpen(false)}
          onConfirm={() => {
            setIsLogoutConfirmOpen(false);
            logout();
          }}
          title="Xác nhận đăng xuất"
          description="Bạn có chắc chắn muốn đăng xuất khỏi hệ thống quản trị Tuổi trẻ Vạn Đức?"
          confirmText="Đăng Xuất"
          cancelText="Ở lại"
          variant="warning"
        />

        {/* Content Wrapper - Fixed 100vh with non-scrolling header */}
        <div className="flex-1 flex flex-col h-screen overflow-hidden min-w-0 transition-all duration-200">
          <header className="h-14 shrink-0 flex items-center justify-between border-b border-stone-200 px-6 bg-white sticky top-0 z-30 shadow-xs">
            <div className="flex items-center gap-3">
              <ShadcnSidebarTrigger className="h-8 w-8 text-stone-600 hover:text-stone-900 hover:bg-stone-100 rounded-lg transition-colors" />
              <div className="h-4 w-[1px] bg-stone-200" />
              <h1 className="font-heading text-base font-bold text-stone-900">
                {currentMenuItem?.title || "Bảng Quan Trị Admin"}
              </h1>
            </div>

            <div className="flex items-center gap-2">
              <Link to="/" target="_blank" rel="noopener noreferrer">
                <Button variant="outline" size="sm" className="h-8 text-xs font-bold border-stone-300 text-stone-700 hover:bg-stone-100 rounded-xl">
                  Xem Trang Chủ ↗
                </Button>
              </Link>
            </div>
          </header>

          <main className="flex-1 overflow-hidden p-6 max-w-7xl w-full mx-auto flex flex-col space-y-6">
            {hasAccessToCurrentPage ? (
              <Outlet />
            ) : (
              <div className="flex flex-col items-center justify-center py-20 text-center gap-4 bg-white rounded-2xl border border-stone-200 p-8 shadow-xs">
                <div className="p-4 bg-rose-50 text-rose-600 rounded-2xl">
                  <ShieldAlert className="h-10 w-10" />
                </div>
                <h2 className="font-heading text-lg font-bold text-stone-900">Không có quyền truy cập</h2>
                <p className="text-stone-500 text-xs max-w-md">
                  Tài khoản của bạn chưa được cấp quyền quản trị mục này. Vui lòng liên hệ Trưởng ban Quản trị.
                </p>
                <Link to="/admin">
                  <Button className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl">
                    Quay Về Trang Tổng Quan
                  </Button>
                </Link>
              </div>
            )}
          </main>
        </div>
      </div>
    </ShadcnSidebarProvider>
  );
};
