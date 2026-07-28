import React, { useEffect, useState } from "react";
import { api } from "@/services/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Settings, Key, ShieldCheck, UserPlus, Edit, Trash2, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export const SystemManagement: React.FC = () => {
  const { hasPermission } = useAuth();
  const [users, setUsers] = useState<any[]>([]);
  const [permissions, setPermissions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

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
          alert("Vui lòng nhập đầy đủ thông tin!");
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
      await fetchData();
    } catch (err: any) {
      console.error("Error saving user", err);
      alert(err.message || "Lưu thông tin thành viên thất bại!");
    } finally {
      setSavingUser(false);
    }
  };

  const handleDeleteUser = async (user: any) => {
    const currentAdmin = api.auth.getCurrentUser();
    if (user.id === currentAdmin?.id) {
      alert("Bạn không thể tự xóa tài khoản của chính mình!");
      return;
    }

    if (confirm(`Bạn có chắc chắn muốn xóa tài khoản "${user.fullName}" (${user.username}) không? Hành động này sẽ xóa mọi phân quyền liên kết.`)) {
      try {
        await api.system.deleteUser(user.id);
        await fetchData();
      } catch (err: any) {
        console.error("Error deleting user", err);
        alert(err.message || "Xóa thành viên thất bại!");
      }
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
      await fetchData();
    } catch (err) {
      console.error("Error updating user permissions", err);
      alert("Cập nhật quyền chức năng thất bại!");
    } finally {
      setSavingPermissions(false);
    }
  };

  return (
    <div className="font-sans">
      <Card className="border border-stone-200 bg-white">
        <CardHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-stone-100">
          <div className="space-y-1">
            <CardTitle className="font-heading text-lg text-neutral-800 flex items-center gap-2">
              <Settings className="h-5 w-5 text-primary" /> Quản Lý Thành Viên & Phân Quyền
            </CardTitle>
            <CardDescription className="text-xs">
              Xem danh sách người dùng đã đăng ký, thêm mới, sửa đổi thông tin hoặc gán ma trận phân quyền chi tiết (CRUD) cho từng tài khoản.
            </CardDescription>
          </div>
          {hasPermission("ManageSystem", "create") && (
            <Button onClick={handleOpenCreateUser} className="text-xs bg-primary hover:bg-primary/90 flex items-center gap-1.5 h-9 shrink-0 text-white">
              <UserPlus className="h-4 w-4" /> Thêm thành viên
            </Button>
          )}
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="py-20 text-center text-stone-400 text-sm animate-pulse">
              Đang tải danh sách người dùng...
            </div>
          ) : users.length === 0 ? (
            <div className="py-20 text-center text-stone-400 text-sm">
              Không tìm thấy tài khoản người dùng nào.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-center">#</TableHead>
                  <TableHead>Tên đầy đủ</TableHead>
                  <TableHead>Tên đăng nhập</TableHead>
                  <TableHead>Vai trò</TableHead>
                  <TableHead>Trạng thái</TableHead>
                  <TableHead className="text-right">Hành động</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((u, index) => {
                  return (
                    <TableRow key={u.id}>
                      <TableCell className="font-medium text-stone-850 text-center text-sm">{index + 1}</TableCell>
                      <TableCell className="font-medium text-stone-850 text-sm">{u.fullName}</TableCell>
                      <TableCell className="text-xs text-stone-500 font-semibold">{u.username}</TableCell>
                      <TableCell>
                        <div className="flex gap-1.5 flex-wrap">
                          {u.roles && u.roles.map((role: string) => (
                            <span
                              key={role}
                              className={`px-1.5 py-0.5 rounded text-[10px] font-semibold tracking-wider ${role.toLowerCase() === "admin"
                                ? "bg-rose-50 text-rose-600 border border-rose-100"
                                : "bg-primary/10 text-primary"
                                }`}
                            >
                              {role.toUpperCase()}
                            </span>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell>
                        {u.isActive ? (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold tracking-wider bg-emerald-50 text-emerald-600 border border-emerald-100">
                            HOẠT ĐỘNG
                          </span>
                        ) : (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold tracking-wider bg-rose-50 text-rose-600 border border-rose-100">
                            BỊ KHÓA
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1.5">
                          {hasPermission("ManageSystem", "update") && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleOpenPermissionModal(u)}
                              title="Phân quyền chức năng"
                              className="text-xs h-8 px-2.5 flex items-center gap-1 border-stone-200 hover:bg-stone-50"
                            >
                              <Key className="h-3.5 w-3.5 text-stone-500" />
                              Phân quyền
                            </Button>
                          )}
                          {hasPermission("ManageSystem", "update") && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleOpenEditUser(u)}
                              title="Chỉnh sửa thông tin"
                              className="text-xs h-8 px-2.5 flex items-center border-stone-200 hover:bg-stone-50"
                            >
                              <Edit className="h-3.5 w-3.5 text-stone-500" />
                            </Button>
                          )}
                          {hasPermission("ManageSystem", "delete") && (
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => handleDeleteUser(u)}
                              title="Xóa tài khoản"
                              className="text-xs h-8 px-2.5 flex items-center bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-100"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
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
          <Card className="w-full max-w-xl bg-white border border-stone-200 overflow-hidden animate-in zoom-in-95 duration-100">
            <CardHeader className="bg-stone-50 border-b border-stone-100">
              <CardTitle className="font-heading text-base text-stone-900 flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-primary" /> Phân quyền Users
              </CardTitle>
              <CardDescription className="text-xs">
                Cấp quyền chi tiết cho tài khoản <strong className="text-stone-850">{selectedUser.fullName}</strong> ({selectedUser.username})
              </CardDescription>
            </CardHeader>
            <CardContent className="px-6 py-2 space-y-4 max-h-[70vh] overflow-y-auto">
              <div className="space-y-2.5">
                <div className="overflow-hidden border border-stone-200 rounded-lg">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead className="bg-stone-50 text-stone-600 uppercase tracking-wider text-[10px] border-b border-stone-200">
                      <tr>
                        <th className="py-3 px-4 font-semibold">Chức năng</th>
                        <th className="py-3 px-2 text-center font-semibold w-[75px]">Xem (Read)</th>
                        <th className="py-3 px-2 text-center font-semibold w-[75px]">Tạo (Create)</th>
                        <th className="py-3 px-2 text-center font-semibold w-[75px]">Sửa (Update)</th>
                        <th className="py-3 px-2 text-center font-semibold w-[75px]">Xóa (Delete)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-200">
                      {tempPermissions.map((tp) => (
                        <tr key={tp.permissionName} className="hover:bg-stone-50/50">
                          <td className="py-3 px-4 font-medium">
                            <div className="font-semibold text-stone-850 text-xs">{tp.description}</div>
                            <div className="text-[9px] text-stone-400 font-mono leading-none mt-0.5">{tp.permissionName}</div>
                          </td>
                          <td className="py-3 px-2 text-center">
                            <input
                              type="checkbox"
                              checked={tp.canRead}
                              onChange={() => handleTogglePermissionTemp(tp.permissionName, "canRead")}
                              className="rounded border-stone-300 text-primary focus:ring-primary h-4.5 w-4.5 cursor-pointer"
                            />
                          </td>
                          <td className="py-3 px-2 text-center">
                            <input
                              type="checkbox"
                              checked={tp.canCreate}
                              onChange={() => handleTogglePermissionTemp(tp.permissionName, "canCreate")}
                              className="rounded border-stone-300 text-primary focus:ring-primary h-4.5 w-4.5 cursor-pointer"
                            />
                          </td>
                          <td className="py-3 px-2 text-center">
                            <input
                              type="checkbox"
                              checked={tp.canUpdate}
                              onChange={() => handleTogglePermissionTemp(tp.permissionName, "canUpdate")}
                              className="rounded border-stone-300 text-primary focus:ring-primary h-4.5 w-4.5 cursor-pointer"
                            />
                          </td>
                          <td className="py-3 px-2 text-center">
                            <input
                              type="checkbox"
                              checked={tp.canDelete}
                              onChange={() => handleTogglePermissionTemp(tp.permissionName, "canDelete")}
                              className="rounded border-stone-300 text-primary focus:ring-primary h-4.5 w-4.5 cursor-pointer"
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
              <div className="flex justify-end gap-2.5 pt-4 border-t border-stone-100">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedUser(null)}
                  disabled={savingPermissions}
                  className="text-xs h-9 text-stone-700"
                >
                  Hủy bỏ
                </Button>
                <Button
                  size="sm"
                  onClick={handleSavePermissions}
                  disabled={savingPermissions}
                  className="text-xs h-9 bg-primary hover:bg-primary/90 text-white"
                >
                  {savingPermissions ? "Đang lưu..." : "Lưu thay đổi"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};
