import React, { useEffect, useState } from "react";
import { api } from "@/services/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Settings, Key, ShieldCheck, UserPlus, Edit, Trash2, X, Loader2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { Toast, type ToastMessage } from "@/components/ui/Toast";

export const SystemManagement: React.FC = () => {
  const { hasPermission } = useAuth();
  const [users, setUsers] = useState<any[]>([]);
  const [permissions, setPermissions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = (message: string, type: "success" | "error" | "info" = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  // Confirm delete state
  const [deletingUserItem, setDeletingUserItem] = useState<any | null>(null);
  const [deletingLoading, setDeletingLoading] = useState(false);

  // User Add/Edit Modal states
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<any | null>(null);
  const [userForm, setUserForm] = useState({
    username: "",
    fullName: "",
    email: "",
    password: "",
    role: "User",
    isActive: true,
  });
  const [savingUser, setSavingUser] = useState(false);

  // Permission Modal states
  const [selectedUser, setSelectedUser] = useState<any | null>(null);
  const [tempPermissions, setTempPermissions] = useState<any[]>([]);
  const [savingPermissions, setSavingPermissions] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const usersData = await api.system.getUsers();
      setUsers(usersData);

      const permissionsData = await api.system.getPermissions();
      setPermissions(permissionsData);
    } catch (err) {
      console.error("Error loading system data", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleOpenCreateUser = () => {
    setEditingUser(null);
    setUserForm({
      username: "",
      fullName: "",
      email: "",
      password: "",
      role: "User",
      isActive: true,
    });
    setIsUserModalOpen(true);
  };

  const handleOpenEditUser = (user: any) => {
    setEditingUser(user);
    setUserForm({
      username: user.username,
      fullName: user.fullName,
      email: user.email,
      password: "",
      role: user.roles && user.roles.some((r: string) => r.toLowerCase() === "admin") ? "admin" : "user",
      isActive: user.isActive !== undefined ? user.isActive : true,
    });
    setIsUserModalOpen(true);
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingUser(true);
    try {
      if (editingUser) {
        // Edit mode
        await api.system.updateUser(editingUser.id, {
          fullName: userForm.fullName,
          email: userForm.email,
          password: userForm.password || null,
          isActive: userForm.isActive,
        });

        // Update role if changed
        const currentRole = editingUser.roles && editingUser.roles.some((r: string) => r.toLowerCase() === "admin") ? "admin" : "user";
        if (currentRole !== userForm.role) {
          const rolesList = userForm.role === "admin" ? ["admin"] : ["user"];
          await api.system.updateUserRoles(editingUser.id, rolesList);
        }
      } else {
        // Create mode
        if (!userForm.username || !userForm.password || !userForm.fullName || !userForm.email) {
          showToast("Vui lòng nhập đầy đủ thông tin!", "error");
          setSavingUser(false);
          return;
        }

        const rolesList = userForm.role === "admin" ? ["admin"] : ["user"];
        const defaultPerms = userForm.role === "admin"
          ? permissions.map((p) => ({
            permissionName: p.name,
            canRead: true,
            canCreate: true,
            canUpdate: true,
            canDelete: true
          }))
          : [];

        await api.system.createUser({
          username: userForm.username,
          password: userForm.password,
          fullName: userForm.fullName,
          email: userForm.email,
          isActive: userForm.isActive,
          roles: rolesList,
          permissions: defaultPerms
        });
      }
      setIsUserModalOpen(false);
      showToast("Lưu thông tin thành viên thành công!");
      await fetchData();
    } catch (err: any) {
      console.error("Error saving user", err);
      showToast(err.message || "Lưu thông tin thành viên thất bại!", "error");
    } finally {
      setSavingUser(false);
    }
  };

  const handleDeleteUser = (user: any) => {
    const currentAdmin = api.auth.getCurrentUser();
    if (user.id === currentAdmin?.id) {
      showToast("Bạn không thể tự xóa tài khoản của chính mình!", "error");
      return;
    }
    setDeletingUserItem(user);
  };

  const confirmDeleteUser = async () => {
    if (!deletingUserItem) return;
    setDeletingLoading(true);
    try {
      await api.system.deleteUser(deletingUserItem.id);
      setDeletingUserItem(null);
      await fetchData();
    } catch (err: any) {
      console.error("Error deleting user", err);
    } finally {
      setDeletingLoading(false);
    }
  };

  const handleOpenPermissionModal = (user: any) => {
    setSelectedUser(user);
    const initialTemp = permissions.map((p) => {
      const existing = user.permissions?.find((up: any) => up.permissionName === p.name);
      return {
        permissionName: p.name,
        canRead: existing ? existing.canRead : false,
        canCreate: existing ? existing.canCreate : false,
        canUpdate: existing ? existing.canUpdate : false,
        canDelete: existing ? existing.canDelete : false,
        description: p.description,
        groupName: p.groupName
      };
    });
    setTempPermissions(initialTemp);
  };

  const handleTogglePermissionTemp = (permName: string, field: "canRead" | "canCreate" | "canUpdate" | "canDelete") => {
    setTempPermissions(
      tempPermissions.map((tp) => {
        if (tp.permissionName === permName) {
          return {
            ...tp,
            [field]: !tp[field]
          };
        }
        return tp;
      })
    );
  };

  const handleSetAllPermissions = (type: "all" | "none" | "readOnly") => {
    setTempPermissions(
      tempPermissions.map((tp) => ({
        ...tp,
        canRead: type === "all" || type === "readOnly",
        canCreate: type === "all",
        canUpdate: type === "all",
        canDelete: type === "all",
      }))
    );
  };

  const handleToggleColumn = (field: "canRead" | "canCreate" | "canUpdate" | "canDelete") => {
    const allChecked = tempPermissions.every((tp) => tp[field]);
    setTempPermissions(
      tempPermissions.map((tp) => ({
        ...tp,
        [field]: !allChecked,
      }))
    );
  };

  const handleSavePermissions = async () => {
    if (!selectedUser) return;
    setSavingPermissions(true);
    try {
      const payload = tempPermissions.map(({ permissionName, canRead, canCreate, canUpdate, canDelete }) => ({
        permissionName,
        canRead,
        canCreate,
        canUpdate,
        canDelete
      }));
      await api.system.updateUserPermissions(selectedUser.id, payload);
      setSelectedUser(null);
      showToast("Cập nhật quyền chức năng thành công!");
      await fetchData();
    } catch (err) {
      console.error("Error updating user permissions", err);
      showToast("Cập nhật quyền chức năng thất bại!", "error");
    } finally {
      setSavingPermissions(false);
    }
  };

  // Group permissions for modal rendering
  const groupedPermissions = React.useMemo(() => {
    const groups: Record<string, typeof tempPermissions> = {};
    tempPermissions.forEach((tp) => {
      const g = tp.groupName || "Chức năng khác";
      if (!groups[g]) groups[g] = [];
      groups[g].push(tp);
    });
    return groups;
  }, [tempPermissions]);

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden font-sans">
      <Card className="border border-stone-200 bg-white flex flex-col flex-1 min-h-0 overflow-hidden shadow-xs rounded-2xl">
        <CardHeader className="bg-stone-50/70 border-b border-stone-200 px-4 py-3 shrink-0 flex flex-row items-center justify-between">
          <div className="flex items-center gap-2">
            <Settings className="h-4 w-4 text-emerald-600" />
            <CardTitle className="text-sm font-bold text-stone-900">
              Danh Sách Tài Khoản ({users.length})
            </CardTitle>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={fetchData}
              disabled={loading}
              className="h-9 px-3 text-xs font-bold border-stone-300 text-stone-700 hover:bg-stone-100 rounded-xl flex items-center gap-1.5 shadow-xs shrink-0"
            >
              <Loader2 className={`h-3.5 w-3.5 ${loading ? "animate-spin text-emerald-600" : "text-stone-500"}`} />
              <span className="hidden sm:inline">Tải lại</span>
            </Button>
            {hasPermission("ManageSystem", "create") && (
              <Button
                onClick={handleOpenCreateUser}
                className="text-xs bg-emerald-600 hover:bg-emerald-700 font-bold rounded-xl flex items-center gap-1.5 h-9 px-3.5 shrink-0 text-white shadow-xs"
              >
                <UserPlus className="h-4 w-4" />
                <span>Thêm thành viên</span>
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="p-4 flex-1 min-h-0 overflow-hidden">
          {loading ? (
            <div className="py-20 text-center text-stone-400 text-sm animate-pulse">
              Đang tải danh sách người dùng...
            </div>
          ) : users.length === 0 ? (
            <div className="py-20 text-center text-stone-400 text-sm">
              Không tìm thấy tài khoản người dùng nào.
            </div>
          ) : (
            <div className="h-full overflow-y-auto border border-stone-200 rounded-xl relative">
              <Table>
                <TableHeader className="sticky top-0 bg-stone-100/95 z-20 border-b border-stone-200 shadow-xs">
                  <TableRow className="h-10">
                  <TableHead className="text-[11px] font-extrabold text-stone-700 uppercase tracking-wider text-center w-12">STT</TableHead>
                  <TableHead className="text-[11px] font-extrabold text-stone-700 uppercase tracking-wider">Tên đầy đủ</TableHead>
                  <TableHead className="text-[11px] font-extrabold text-stone-700 uppercase tracking-wider">Tên đăng nhập</TableHead>
                  <TableHead className="text-[11px] font-extrabold text-stone-700 uppercase tracking-wider">Vai trò</TableHead>
                  <TableHead className="text-[11px] font-extrabold text-stone-700 uppercase tracking-wider">Trạng thái</TableHead>
                  <TableHead className="text-[11px] font-extrabold text-stone-700 uppercase tracking-wider text-right">Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((u, index) => {
                  return (
                    <TableRow key={u.id} className="hover:bg-emerald-50/40 text-xs transition-colors border-b border-stone-100">
                      <TableCell className="font-bold text-stone-700 text-center">{index + 1}</TableCell>
                      <TableCell className="font-bold text-stone-900">{u.fullName}</TableCell>
                      <TableCell className="text-xs text-stone-600 font-semibold">{u.username}</TableCell>
                      <TableCell>
                        <div className="flex gap-1.5 flex-wrap">
                          {u.roles && u.roles.map((role: string) => (
                            <span
                              key={role}
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wider ${role.toLowerCase() === "admin"
                                ? "bg-rose-50 text-rose-700 border border-rose-200"
                                : "bg-emerald-50 text-emerald-800 border border-emerald-200"
                                }`}
                            >
                              {role.toUpperCase()}
                            </span>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell>
                        {u.isActive ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
                            HOẠT ĐỘNG
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wider bg-rose-50 text-rose-700 border border-rose-200">
                            BỊ KHÓA
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          {hasPermission("ManageSystem", "update") && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleOpenPermissionModal(u)}
                              title="Phân quyền chức năng"
                              className="h-7 px-2.5 bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100 rounded-lg text-xs font-bold"
                            >
                              <Key className="h-3 w-3 mr-1" /> Phân quyền
                            </Button>
                          )}
                          {hasPermission("ManageSystem", "update") && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleOpenEditUser(u)}
                              title="Chỉnh sửa thông tin"
                              className="h-7 px-2.5 bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100 rounded-lg text-xs font-bold"
                            >
                              <Edit className="h-3 w-3 mr-1" /> Sửa
                            </Button>
                          )}
                          {hasPermission("ManageSystem", "delete") && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleDeleteUser(u)}
                              title="Xóa tài khoản"
                              className="h-7 px-2.5 bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100 rounded-lg text-xs font-bold"
                            >
                              <Trash2 className="h-3 w-3 mr-1" /> Xóa
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
          )}
        </CardContent>
      </Card>

      {/* User Information Modal (Create/Edit) */}
      {isUserModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in-0 duration-100">
          <Card className="w-full max-w-xl bg-white border border-stone-200 overflow-hidden animate-in zoom-in-95 duration-100">
            <CardHeader className="bg-stone-50 border-b border-stone-100 flex flex-row items-center justify-between py-2 px-6">
              <div>
                <CardTitle className="font-heading text-base text-stone-900 flex items-center gap-2">
                  <UserPlus className="h-5 w-5 text-primary" /> {editingUser ? "Cập nhật thành viên" : "Thêm thành viên mới"}
                </CardTitle>
                <CardDescription className="text-xs">
                  {editingUser ? "Sửa đổi thông tin tài khoản người dùng" : "Tạo tài khoản mới và gán vai trò ban đầu"}
                </CardDescription>
              </div>
              <Button variant="ghost" size="icon-sm" onClick={() => setIsUserModalOpen(false)} className="-mt-2 -mr-2 text-stone-400 hover:text-stone-600">
                <X className="h-4 w-4" />
              </Button>
            </CardHeader>
            <form onSubmit={handleSaveUser}>
              <CardContent className="py-2 space-y-2 max-h-[70vh] overflow-y-auto">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-stone-600">Tên đăng nhập (Username)</label>
                  <input
                    type="text"
                    disabled={!!editingUser}
                    value={userForm.username}
                    onChange={(e) => setUserForm({ ...userForm, username: e.target.value })}
                    placeholder="Ví dụ: nguyenvanad"
                    className="w-full text-xs rounded border border-stone-250 p-2.5 focus:border-primary focus:ring-1 focus:ring-primary outline-none disabled:bg-stone-50 disabled:text-stone-400"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-stone-600">Tên đầy đủ (Full Name)</label>
                  <input
                    type="text"
                    value={userForm.fullName}
                    onChange={(e) => setUserForm({ ...userForm, fullName: e.target.value })}
                    placeholder="Ví dụ: Nguyễn Văn A"
                    className="w-full text-xs rounded border border-stone-250 p-2.5 focus:border-primary focus:ring-1 focus:ring-primary outline-none"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-stone-600">Email liên hệ</label>
                  <input
                    type="email"
                    value={userForm.email}
                    onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                    placeholder="Ví dụ: nguyenvana@gmail.com"
                    className="w-full text-xs rounded border border-stone-250 p-2.5 focus:border-primary focus:ring-1 focus:ring-primary outline-none"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-stone-600">
                    Mật khẩu {editingUser && <span className="text-stone-400 font-normal">(Để trống nếu không đổi)</span>}
                  </label>
                  <input
                    type="password"
                    value={userForm.password}
                    onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                    placeholder={editingUser ? "Nhập mật khẩu mới nếu muốn thay đổi" : "Nhập mật khẩu truy cập"}
                    className="w-full text-xs rounded border border-stone-250 p-2.5 focus:border-primary focus:ring-1 focus:ring-primary outline-none"
                    required={!editingUser}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-stone-600">Vai trò hệ thống</label>
                  <select
                    value={userForm.role}
                    onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}
                    className="w-full text-xs rounded border border-stone-250 p-2.5 bg-white focus:border-primary focus:ring-1 focus:ring-primary outline-none"
                  >
                    <option value="user">User (User khách)</option>
                    <option value="admin">Admin (Admin nội bộ)</option>
                  </select>
                </div>
                {(() => {
                  const currentAdmin = api.auth.getCurrentUser();
                  const isSelf = editingUser && currentAdmin && editingUser.id === currentAdmin.id;
                  return (
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-stone-600">Trạng thái tài khoản</label>
                      <select
                        disabled={isSelf}
                        value={userForm.isActive ? "true" : "false"}
                        onChange={(e) => setUserForm({ ...userForm, isActive: e.target.value === "true" })}
                        className="w-full text-xs rounded border border-stone-250 p-2.5 bg-white focus:border-primary focus:ring-1 focus:ring-primary outline-none disabled:bg-stone-50 disabled:text-stone-400"
                      >
                        <option value="true">Hoạt động (Active)</option>
                        <option value="false">Khóa tài khoản (Blocked)</option>
                      </select>
                      {isSelf && (
                        <p className="text-[10px] text-amber-600 italic">Bạn không thể tự khóa tài khoản của chính mình.</p>
                      )}
                    </div>
                  );
                })()}
              </CardContent>
              <div className="flex justify-end gap-2.5 px-6 py-2 border-t border-stone-100 bg-stone-50/50">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsUserModalOpen(false)}
                  disabled={savingUser}
                  className="text-xs h-9 text-stone-700"
                >
                  Hủy bỏ
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={savingUser}
                  className="text-xs h-9 bg-primary hover:bg-primary/90 text-white"
                >
                  {savingUser ? "Đang xử lý..." : editingUser ? "Lưu cập nhật" : "Tạo tài khoản"}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {/* Permission Modal */}
      {selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in-0 duration-100">
          <Card className="w-full max-w-3xl bg-white border border-stone-200 shadow-2xl rounded-2xl overflow-hidden animate-in zoom-in-95 duration-100 flex flex-col max-h-[85vh]">
            <CardHeader className="bg-stone-50/90 border-b border-stone-200 px-5 py-3.5 shrink-0 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base font-bold text-stone-900 flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-emerald-600" /> Phân Quyền Chi Tiết Từng Chức Năng
                </CardTitle>
                <CardDescription className="text-xs text-stone-500 mt-0.5">
                  Tài khoản: <strong className="text-stone-850 font-bold">{selectedUser.fullName}</strong> (@{selectedUser.username})
                </CardDescription>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => handleSetAllPermissions("all")}
                  className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 transition-colors"
                >
                  Cấp toàn quyền
                </button>
                <button
                  onClick={() => handleSetAllPermissions("readOnly")}
                  className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-sky-50 text-sky-700 hover:bg-sky-100 border border-sky-200 transition-colors"
                >
                  Chỉ cho xem
                </button>
                <button
                  onClick={() => handleSetAllPermissions("none")}
                  className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 transition-colors"
                >
                  Xóa tất cả
                </button>
              </div>
            </CardHeader>

            <CardContent className="p-4 space-y-4 overflow-y-auto flex-1 min-h-0">
              {Object.entries(groupedPermissions).map(([groupTitle, perms]) => (
                <div key={groupTitle} className="border border-stone-200 rounded-xl overflow-hidden shadow-2xs">
                  <div className="bg-stone-100/90 px-3.5 py-2 font-bold text-xs text-stone-800 flex items-center justify-between border-b border-stone-200">
                    <span>{groupTitle}</span>
                    <span className="text-[10px] text-stone-500 font-normal">{perms.length} chức năng</span>
                  </div>

                  <table className="w-full text-xs text-left border-collapse bg-white">
                    <thead className="bg-stone-50/70 text-stone-600 uppercase tracking-wider text-[10px] border-b border-stone-200">
                      <tr>
                        <th className="py-2.5 px-4 font-extrabold text-stone-700">Chức năng</th>
                        <th
                          onClick={() => handleToggleColumn("canRead")}
                          className="py-2.5 px-2 text-center font-extrabold text-stone-700 w-[80px] cursor-pointer hover:bg-stone-200/60 select-none"
                          title="Bấm để chọn/bỏ tất cả cột Xem"
                        >
                          Xem (R)
                        </th>
                        <th
                          onClick={() => handleToggleColumn("canCreate")}
                          className="py-2.5 px-2 text-center font-extrabold text-stone-700 w-[80px] cursor-pointer hover:bg-stone-200/60 select-none"
                          title="Bấm để chọn/bỏ tất cả cột Tạo"
                        >
                          Tạo (C)
                        </th>
                        <th
                          onClick={() => handleToggleColumn("canUpdate")}
                          className="py-2.5 px-2 text-center font-extrabold text-stone-700 w-[80px] cursor-pointer hover:bg-stone-200/60 select-none"
                          title="Bấm để chọn/bỏ tất cả cột Sửa"
                        >
                          Sửa (U)
                        </th>
                        <th
                          onClick={() => handleToggleColumn("canDelete")}
                          className="py-2.5 px-2 text-center font-extrabold text-stone-700 w-[80px] cursor-pointer hover:bg-stone-200/60 select-none"
                          title="Bấm để chọn/bỏ tất cả cột Xóa"
                        >
                          Xóa (D)
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {perms.map((tp) => (
                        <tr key={tp.permissionName} className="hover:bg-emerald-50/30 transition-colors">
                          <td className="py-2.5 px-4">
                            <div className="font-bold text-stone-850 text-xs">{tp.description}</div>
                            <div className="text-[10px] text-stone-400 leading-none mt-0.5">{tp.permissionName}</div>
                          </td>
                          <td className="py-2.5 px-2 text-center">
                            <input
                              type="checkbox"
                              checked={tp.canRead}
                              onChange={() => handleTogglePermissionTemp(tp.permissionName, "canRead")}
                              className="rounded border-stone-300 text-emerald-600 focus:ring-emerald-500 h-4 w-4 cursor-pointer accent-emerald-600"
                            />
                          </td>
                          <td className="py-2.5 px-2 text-center">
                            <input
                              type="checkbox"
                              checked={tp.canCreate}
                              onChange={() => handleTogglePermissionTemp(tp.permissionName, "canCreate")}
                              className="rounded border-stone-300 text-emerald-600 focus:ring-emerald-500 h-4 w-4 cursor-pointer accent-emerald-600"
                            />
                          </td>
                          <td className="py-2.5 px-2 text-center">
                            <input
                              type="checkbox"
                              checked={tp.canUpdate}
                              onChange={() => handleTogglePermissionTemp(tp.permissionName, "canUpdate")}
                              className="rounded border-stone-300 text-emerald-600 focus:ring-emerald-500 h-4 w-4 cursor-pointer accent-emerald-600"
                            />
                          </td>
                          <td className="py-2.5 px-2 text-center">
                            <input
                              type="checkbox"
                              checked={tp.canDelete}
                              onChange={() => handleTogglePermissionTemp(tp.permissionName, "canDelete")}
                              className="rounded border-stone-300 text-emerald-600 focus:ring-emerald-500 h-4 w-4 cursor-pointer accent-emerald-600"
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ))}
            </CardContent>

            <div className="flex justify-end gap-2.5 p-3.5 px-5 border-t border-stone-200 bg-stone-50/70 shrink-0">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSelectedUser(null)}
                disabled={savingPermissions}
                className="text-xs h-9 px-4 rounded-xl border-stone-300 font-bold text-stone-700 hover:bg-stone-100"
              >
                Hủy bỏ
              </Button>
              <Button
                size="sm"
                onClick={handleSavePermissions}
                disabled={savingPermissions}
                className="text-xs h-9 px-5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-xs"
              >
                {savingPermissions ? "Đang lưu..." : "Lưu phân quyền"}
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* Confirm Delete User Modal */}
      <ConfirmModal
        isOpen={!!deletingUserItem}
        onClose={() => setDeletingUserItem(null)}
        onConfirm={confirmDeleteUser}
        loading={deletingLoading}
        title="Xác nhận xóa tài khoản Admin"
        description="Hành động này sẽ xóa tài khoản người dùng và toàn bộ phân quyền liên kết khỏi hệ thống."
        itemName={deletingUserItem ? `${deletingUserItem.fullName} (@${deletingUserItem.username})` : undefined}
      />

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
};
