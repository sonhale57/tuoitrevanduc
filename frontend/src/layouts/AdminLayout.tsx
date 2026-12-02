import React, { useState } from "react";
import { Link, Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/services/api";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { Toast, type ToastMessage } from "@/components/ui/Toast";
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
  Wallet,
  ChevronsUpDown,
  KeyRound,
  Bell,
  X,
  Loader2,
  ExternalLink,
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
  const [toast, setToast] = useState<ToastMessage | null>(null);

  // Change Password Modal
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  // Notifications Modal
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loadingNotifications, setLoadingNotifications] = useState(false);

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

  const handleOpenNotifications = async () => {
    setIsNotificationsOpen(true);
    setLoadingNotifications(true);
    try {
      const logs = await api.auditLogs?.getAll?.().catch(() => []);
      setNotifications(Array.isArray(logs) ? logs.slice(0, 15) : []);
    } catch {
      setNotifications([]);
    } finally {
      setLoadingNotifications(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      setToast({ message: "Mật khẩu mới phải có ít nhất 6 ký tự.", type: "error" });
      return;
    }
    if (newPassword !== confirmPassword) {
      setToast({ message: "Xác nhận mật khẩu mới không khớp.", type: "error" });
      return;
    }
    setSavingPassword(true);
    try {
      await api.auth.changePassword(currentPassword, newPassword);
      setToast({ message: "Đổi mật khẩu thành công!", type: "success" });
      setIsPasswordModalOpen(false);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: any) {
      setToast({ message: err.message || "Đổi mật khẩu thất bại. Kiểm tra lại mật khẩu hiện tại.", type: "error" });
    } finally {
      setSavingPassword(false);
    }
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

  if (!isAuthenticated || !isAdmin) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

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

  const menuSections = menuSectionsConfig
    .map((sec) => ({
      ...sec,
      items: sec.items.filter((item) => !item.permission || hasPermission(item.permission, "read")),
    }))
    .filter((sec) => sec.items.length > 0);

  const allMenuItems = menuSectionsConfig.flatMap((s) => s.items);
  const currentMenuItem = allMenuItems.find(
    (item) => item.path === location.pathname || (item.path !== "/admin" && location.pathname.startsWith(item.path))
  );
  const hasAccessToCurrentPage = !currentMenuItem?.permission || hasPermission(currentMenuItem.permission, "read");

  return (
    <ShadcnSidebarProvider defaultOpen={true}>
      <div className="h-screen overflow-hidden flex w-full bg-stone-50/70 font-sans text-stone-900 selection:bg-emerald-100 selection:text-emerald-900">
        {/* Sidebar-07: Collapses to icons, Site Identity header, NavUser footer */}
        <ShadcnSidebar collapsible="icon" className="border-r border-stone-200 bg-white transition-all duration-200 h-screen">
          {/* Site Identity (replaces Team Switcher) */}
          <ShadcnSidebarHeader className="border-b border-stone-100 p-2.5 shrink-0">
            <ShadcnSidebarMenu>
              <ShadcnSidebarMenuItem>
                <ShadcnSidebarMenuButton
                  size="lg"
                  render={<Link to="/" />}
                  tooltip="Tuổi Trẻ Vạn Đức"
                  className="rounded-lg hover:bg-stone-100/80 transition-colors"
                >
                  <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-emerald-600 text-white shrink-0 shadow-xs overflow-hidden">
                    <img src="/images/logo3.png" alt="Logo" className="h-6 w-6 object-contain brightness-0 invert" onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none"; }} />
                  </div>
                  <div className="grid flex-1 text-left text-xs leading-tight group-data-[collapsible=icon]:hidden">
                    <span className="truncate font-extrabold text-stone-900">Tuổi Trẻ Vạn Đức</span>
                    <span className="truncate text-[10px] font-medium text-stone-500">Quản trị hệ thống</span>
                  </div>
                </ShadcnSidebarMenuButton>
              </ShadcnSidebarMenuItem>
            </ShadcnSidebarMenu>
          </ShadcnSidebarHeader>

          {/* Navigation Groups */}
          <ShadcnSidebarContent className="px-2 py-2.5 space-y-2.5">
            {menuSections.map((sec) => {
              const isGroupOpen = openSections[sec.groupTitle] ?? true;
              const hasActiveChild = sec.items.some(
                (item) =>
                  location.pathname === item.path ||
                  (item.path !== "/admin" && location.pathname.startsWith(item.path))
              );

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
                          className={`flex items-center gap-3 px-2.5 py-2 rounded-lg text-xs transition-all duration-150 ${
                            isActive
                              ? "bg-emerald-600 text-white shadow-xs font-bold"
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

              return (
                <ShadcnSidebarGroup key={sec.groupTitle} className="p-0 space-y-1">
                  <button
                    type="button"
                    onClick={() => toggleSection(sec.groupTitle)}
                    className="w-full flex items-center justify-between px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-stone-400 hover:text-stone-600 transition-colors group-data-[collapsible=icon]:hidden"
                  >
                    <span className="truncate">{sec.groupTitle}</span>
                    <ChevronRight
                      className={`h-3 w-3 shrink-0 transition-transform duration-200 ${
                        isGroupOpen ? "rotate-90 text-stone-600" : ""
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
                                className={`flex items-center gap-3 px-2.5 py-2 rounded-lg text-xs transition-all duration-150 ${
                                  isActive
                                    ? "bg-emerald-600 text-white shadow-xs font-bold"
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

          {/* Sidebar-07 NavUser Footer: Change Password, Notification, Logout */}
          <ShadcnSidebarFooter className="border-t border-stone-100 p-2 shrink-0">
            <ShadcnSidebarMenu>
              <ShadcnSidebarMenuItem>
                <DropdownMenu>
                  <DropdownMenuTrigger
                    render={
                      <ShadcnSidebarMenuButton
                        size="lg"
                        tooltip={user?.fullName || "Tài khoản"}
                        className="rounded-lg data-[state=open]:bg-stone-100 hover:bg-stone-100/80 transition-colors"
                      />
                    }
                  >
                    <Avatar className="h-8 w-8 rounded-lg shrink-0">
                      <AvatarImage src={user?.avatarUrl} alt={user?.fullName || "Admin"} />
                      <AvatarFallback className="rounded-lg bg-emerald-100 text-emerald-800 font-extrabold text-xs">
                        {user?.fullName?.charAt(0)?.toUpperCase() || "A"}
                      </AvatarFallback>
                    </Avatar>
                    <div className="grid flex-1 text-left text-xs leading-tight group-data-[collapsible=icon]:hidden">
                      <span className="truncate font-bold text-stone-900">{user?.fullName || "Quản trị viên"}</span>
                      <span className="truncate text-[10px] font-medium text-stone-500">
                        {user?.username || "Quản trị viên"}
                      </span>
                    </div>
                    <ChevronsUpDown className="ml-auto size-4 text-stone-400 group-data-[collapsible=icon]:hidden" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    className="w-56 rounded-lg"
                    side="right"
                    align="end"
                    sideOffset={6}
                  >
                    <DropdownMenuLabel className="p-0 font-normal">
                      <div className="flex items-center gap-2.5 px-2 py-2 text-left text-xs">
                        <Avatar className="h-8 w-8 rounded-lg">
                          <AvatarImage src={user?.avatarUrl} alt={user?.fullName || "Admin"} />
                          <AvatarFallback className="rounded-lg bg-emerald-100 text-emerald-800 font-extrabold text-xs">
                            {user?.fullName?.charAt(0)?.toUpperCase() || "A"}
                          </AvatarFallback>
                        </Avatar>
                        <div className="grid flex-1 text-left leading-tight">
                          <span className="truncate font-bold text-stone-900">{user?.fullName || "Quản trị viên"}</span>
                          <span className="truncate text-[11px] text-stone-500">{user?.username || "Admin"}</span>
                        </div>
                      </div>
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuGroup>
                      <DropdownMenuItem
                        onClick={() => setIsPasswordModalOpen(true)}
                        className="gap-2 text-xs font-medium cursor-pointer rounded-md"
                      >
                        <KeyRound className="h-4 w-4 text-stone-500" />
                        <span>Đổi mật khẩu</span>
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={handleOpenNotifications}
                        className="gap-2 text-xs font-medium cursor-pointer rounded-md"
                      >
                        <Bell className="h-4 w-4 text-stone-500" />
                        <span>Thông báo</span>
                      </DropdownMenuItem>
                    </DropdownMenuGroup>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={() => setIsLogoutConfirmOpen(true)}
                      className="gap-2 text-xs font-semibold text-rose-600 focus:text-rose-700 focus:bg-rose-50 cursor-pointer rounded-md"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>Đăng xuất</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </ShadcnSidebarMenuItem>
            </ShadcnSidebarMenu>
          </ShadcnSidebarFooter>
        </ShadcnSidebar>

        {/* Logout Confirm Modal */}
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

        {/* Change Password Modal (Full-page backdrop without space-y-4) */}
        {isPasswordModalOpen && (
          <div className="fixed inset-0 !mt-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-lg shadow-xl border border-stone-200 w-full max-w-md overflow-hidden">
              <div className="px-5 py-3.5 border-b border-stone-200 flex items-center justify-between bg-stone-50/80">
                <div className="flex items-center gap-2">
                  <KeyRound className="h-4 w-4 text-emerald-600" />
                  <h3 className="text-sm font-bold text-stone-900">Đổi mật khẩu</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsPasswordModalOpen(false)}
                  className="p-1 text-stone-400 hover:text-stone-600 rounded-lg hover:bg-stone-200/60"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form onSubmit={handleChangePassword} className="p-5 space-y-3">
                <div className="space-y-1">
                  <Label className="text-xs font-semibold text-stone-700">Mật khẩu hiện tại *</Label>
                  <Input
                    type="password"
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="h-9 text-xs rounded-lg"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-semibold text-stone-700">Mật khẩu mới *</Label>
                  <Input
                    type="password"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="h-9 text-xs rounded-lg"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-semibold text-stone-700">Xác nhận mật khẩu mới *</Label>
                  <Input
                    type="password"
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="h-9 text-xs rounded-lg"
                  />
                </div>
                <div className="pt-2 flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setIsPasswordModalOpen(false)}
                    className="h-9 text-xs rounded-lg"
                  >
                    Hủy
                  </Button>
                  <Button
                    type="submit"
                    size="sm"
                    disabled={savingPassword}
                    className="h-9 text-xs bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg"
                  >
                    {savingPassword && <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />}
                    Cập nhật mật khẩu
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Notifications Modal */}
        {isNotificationsOpen && (
          <div className="fixed inset-0 !mt-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-lg shadow-xl border border-stone-200 w-full max-w-lg max-h-[85vh] flex flex-col overflow-hidden">
              <div className="px-5 py-3.5 border-b border-stone-200 flex items-center justify-between bg-stone-50/80">
                <div className="flex items-center gap-2">
                  <Bell className="h-4 w-4 text-emerald-600" />
                  <h3 className="text-sm font-bold text-stone-900">Thông báo hệ thống</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsNotificationsOpen(false)}
                  className="p-1 text-stone-400 hover:text-stone-600 rounded-lg hover:bg-stone-200/60"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="p-4 overflow-y-auto flex-1 space-y-2">
                {loadingNotifications ? (
                  <div className="py-10 text-center text-xs text-stone-400 flex items-center justify-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
                    <span>Đang tải thông báo...</span>
                  </div>
                ) : notifications.length === 0 ? (
                  <div className="py-10 text-center text-xs text-stone-400">
                    Hiện chưa có thông báo mới.
                  </div>
                ) : (
                  notifications.map((item, idx) => (
                    <div
                      key={item.id || idx}
                      className="p-3 rounded-lg border border-stone-200 bg-stone-50/60 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-stone-800">{item.action || "Hoạt động hệ thống"}</span>
                        <span className="text-[11px] text-stone-400">
                          {item.createdAt
                            ? new Date(item.createdAt).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })
                            : ""}
                        </span>
                      </div>
                      <p className="text-stone-600">{item.details || item.entityName || "—"}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* Content Wrapper */}
        <div className="flex-1 flex flex-col h-screen overflow-hidden min-w-0 transition-all duration-200">
          <header className="h-14 shrink-0 flex items-center justify-between border-b border-stone-200 px-6 bg-white sticky top-0 z-30 shadow-xs">
            <div className="flex items-center gap-3">
              <ShadcnSidebarTrigger className="h-8 w-8 text-stone-600 hover:text-stone-900 hover:bg-stone-100 rounded-lg transition-colors" />
              <div className="h-4 w-[1px] bg-stone-200" />
              <h1 className="font-heading text-base font-bold text-stone-900 truncate">
                {currentMenuItem?.title || "Bảng Quản Trị Admin"}
              </h1>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleOpenNotifications}
                className="h-8 w-8 p-0 border-stone-300 text-stone-600 hover:bg-stone-100 rounded-lg"
                title="Thông báo"
              >
                <Bell className="h-4 w-4" />
              </Button>
              <Link to="/" target="_blank" rel="noopener noreferrer">
                <Button variant="outline" size="sm" className="h-8 text-xs font-bold border-stone-300 text-stone-700 hover:bg-stone-100 rounded-lg gap-1.5">
                  <span>Xem Trang Chủ</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </div>
          </header>

          <main className="flex-1 overflow-hidden p-4 sm:p-6 max-w-7xl w-full mx-auto flex flex-col">
            {hasAccessToCurrentPage ? (
              <Outlet />
            ) : (
              <div className="flex flex-col items-center justify-center py-20 text-center gap-4 bg-white rounded-lg border border-stone-200 p-8 shadow-xs">
                <div className="p-4 bg-rose-50 text-rose-600 rounded-lg">
                  <ShieldAlert className="h-10 w-10" />
                </div>
                <h2 className="font-heading text-lg font-bold text-stone-900">Không có quyền truy cập</h2>
                <p className="text-stone-500 text-xs max-w-md">
                  Tài khoản của bạn chưa được cấp quyền quản trị mục này. Vui lòng liên hệ Trưởng ban Quản trị.
                </p>
                <Link to="/admin">
                  <Button variant="outline" size="sm" className="rounded-lg text-xs">
                    Về Trang Tổng quan
                  </Button>
                </Link>
              </div>
            )}
          </main>
        </div>

        {toast && <Toast toast={toast} onClose={() => setToast(null)} />}
      </div>
    </ShadcnSidebarProvider>
  );
};
