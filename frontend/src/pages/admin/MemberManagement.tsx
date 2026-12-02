import React, { useState, useEffect } from "react";
import { api } from "@/services/api";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Users, Search, Loader2, Edit2, X } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Toast, type ToastMessage } from "@/components/ui/Toast";
import { DataTable, type DataTableColumn } from "@/components/admin/DataTable";
import { RowActionMenu } from "@/components/admin/RowActionMenu";

export const MemberManagement: React.FC = () => {
  const [members, setMembers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [editingMember, setEditingMember] = useState<any | null>(null);
  const [saving, setSaving] = useState(false);

  const handleOpenEdit = (member: any) => {
    setEditingMember({
      id: member.id,
      fullName: member.fullName || "",
      dharmaName: member.dharmaName || "",
      birthYear: member.birthYear ? String(member.birthYear) : "",
      gender: member.gender || "Nam",
      phoneNumber: member.phoneNumber || "",
      emergencyPhone: member.emergencyPhone || "",
      identityCard: member.identityCard || "",
    });
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMember) return;
    setSaving(true);
    try {
      await api.retreats.updateMember(editingMember.id, {
        fullName: editingMember.fullName,
        dharmaName: editingMember.dharmaName || null,
        birthYear: editingMember.birthYear ? parseInt(editingMember.birthYear, 10) : null,
        gender: editingMember.gender || null,
        phoneNumber: editingMember.phoneNumber,
        emergencyPhone: editingMember.emergencyPhone || null,
        identityCard: editingMember.identityCard,
      });
      setToast({ message: "Cập nhật thông tin tu sinh thành công!", type: "success" });
      setEditingMember(null);
      fetchMembers();
    } catch (err: any) {
      setToast({ message: err.message || "Lỗi khi cập nhật thông tin tu sinh.", type: "error" });
    } finally {
      setSaving(false);
    }
  };

  const fetchMembers = async () => {
    setLoading(true);
    try {
      const data = await api.retreats.getMembers();
      setMembers(data);
    } catch (err) {
      console.error("Error fetching members", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMembers();
  }, []);

  const filteredMembers = members.filter((member) => {
    const query = searchQuery.toLowerCase().trim();
    if (!query) return true;
    return (
      member.fullName.toLowerCase().includes(query) ||
      (member.dharmaName && member.dharmaName.toLowerCase().includes(query)) ||
      (member.identityCard && member.identityCard.includes(query)) ||
      (member.phoneNumber && member.phoneNumber.includes(query))
    );
  });

  const columns: DataTableColumn<any>[] = [
    {
      key: "fullName",
      header: "Họ & Tên",
      cellClassName: "font-bold text-stone-900",
      render: (m) => m.fullName,
    },
    {
      key: "dharmaName",
      header: "Pháp Danh",
      cellClassName: "text-stone-600 font-medium italic",
      render: (m) => m.dharmaName || "—",
    },
    {
      key: "birthYear",
      header: "Năm Sinh",
      headerClassName: "text-center w-24",
      cellClassName: "text-center text-stone-600",
      render: (m) => m.birthYear || "—",
    },
    {
      key: "gender",
      header: "Giới Tính",
      headerClassName: "text-center w-24",
      cellClassName: "text-center font-medium text-stone-700",
      render: (m) => m.gender || "—",
    },
    {
      key: "phoneNumber",
      header: "Số Điện Thoại",
      cellClassName: "text-stone-700",
      render: (m) => (
        <div>
          <div>{m.phoneNumber}</div>
          {m.emergencyPhone && (
            <div className="text-[10px] text-stone-400 font-normal">KC: {m.emergencyPhone}</div>
          )}
        </div>
      ),
    },
    {
      key: "identityCard",
      header: "Số CCCD",
      cellClassName: "text-stone-600 text-[11px]",
      render: (m) => m.identityCard,
    },
    {
      key: "totalRegistrations",
      header: "Số Khóa Đăng Ký",
      headerClassName: "text-center w-36",
      cellClassName: "text-center font-bold text-emerald-700 text-xs",
      render: (m) => (
        <span className="inline-flex px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
          {m.totalRegistrations} khóa
        </span>
      ),
    },
    {
      key: "actions",
      header: "Thao Tác",
      headerClassName: "text-right w-20",
      cellClassName: "text-right",
      render: (m) => (
        <RowActionMenu
          actions={[
            {
              label: "Sửa thông tin",
              icon: <Edit2 className="h-3.5 w-3.5" />,
              onClick: () => handleOpenEdit(m),
            },
          ]}
        />
      ),
    },
  ];

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden font-sans">
      <Card className="border border-stone-200 shadow-xs bg-white rounded-lg flex flex-col flex-1 min-h-0 overflow-hidden">
        <CardHeader className="bg-stone-50/70 border-b border-stone-200 px-4 py-3 shrink-0 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-emerald-600" />
            <CardTitle className="text-sm font-bold text-stone-900">
              Danh Sách Tu Sinh ({filteredMembers.length})
            </CardTitle>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="relative w-full sm:w-80">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
              <Input
                placeholder="Tìm theo Tên, Pháp danh, CCCD, SĐT..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 h-9 text-xs rounded-lg border-stone-300 font-medium bg-white"
              />
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={fetchMembers}
              disabled={loading}
              className="h-9 px-3 text-xs font-bold border-stone-300 text-stone-700 hover:bg-stone-100 rounded-lg flex items-center gap-1.5 shadow-xs shrink-0"
            >
              <Loader2 className={`h-3.5 w-3.5 ${loading ? "animate-spin text-emerald-600" : "text-stone-500"}`} />
              <span className="hidden sm:inline">Tải lại</span>
            </Button>
          </div>
        </CardHeader>

        <CardContent className="p-4 flex-1 min-h-0 flex flex-col overflow-hidden">
          <DataTable
            data={filteredMembers}
            columns={columns}
            loading={loading}
            loadingMessage="Đang tải danh sách thành viên..."
            emptyMessage="Không tìm thấy tu sinh nào phù hợp với từ khóa tìm kiếm."
            rowKey={(m, idx) => m.id || idx}
          />
        </CardContent>
      </Card>

      {editingMember && (
        <div className="fixed inset-0 !mt-0 z-50 bg-black/50 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-white rounded-lg shadow-xl border border-stone-200 w-full max-w-md overflow-hidden">
            <div className="px-5 py-3.5 border-b border-stone-200 flex items-center justify-between bg-stone-50/80">
              <h3 className="text-sm font-bold text-stone-900">Sửa Thông Tin Tu Sinh</h3>
              <button
                type="button"
                onClick={() => setEditingMember(null)}
                className="p-1 text-stone-400 hover:text-stone-600 rounded-lg hover:bg-stone-200/60"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSaveEdit} className="p-5 space-y-3">
              <div className="space-y-1">
                <Label className="text-xs font-semibold text-stone-700">Họ & Tên *</Label>
                <Input
                  required
                  value={editingMember.fullName}
                  onChange={(e) => setEditingMember({ ...editingMember, fullName: e.target.value })}
                  className="h-9 text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs font-semibold text-stone-700">Pháp Danh</Label>
                  <Input
                    value={editingMember.dharmaName}
                    onChange={(e) => setEditingMember({ ...editingMember, dharmaName: e.target.value })}
                    className="h-9 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-semibold text-stone-700">Năm Sinh</Label>
                  <Input
                    type="number"
                    value={editingMember.birthYear}
                    onChange={(e) => setEditingMember({ ...editingMember, birthYear: e.target.value })}
                    className="h-9 text-xs"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs font-semibold text-stone-700">Giới Tính</Label>
                  <select
                    value={editingMember.gender}
                    onChange={(e) => setEditingMember({ ...editingMember, gender: e.target.value })}
                    className="w-full h-9 px-2.5 text-xs border border-stone-200 rounded-md bg-white text-stone-800"
                  >
                    <option value="Nam">Nam</option>
                    <option value="Nữ">Nữ</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-semibold text-stone-700">Số CCCD *</Label>
                  <Input
                    required
                    value={editingMember.identityCard}
                    onChange={(e) => setEditingMember({ ...editingMember, identityCard: e.target.value })}
                    className="h-9 text-xs"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs font-semibold text-stone-700">Số Điện Thoại *</Label>
                  <Input
                    required
                    value={editingMember.phoneNumber}
                    onChange={(e) => setEditingMember({ ...editingMember, phoneNumber: e.target.value })}
                    className="h-9 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-semibold text-stone-700">SĐT Khẩn Cấp</Label>
                  <Input
                    value={editingMember.emergencyPhone}
                    onChange={(e) => setEditingMember({ ...editingMember, emergencyPhone: e.target.value })}
                    className="h-9 text-xs"
                  />
                </div>
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <Button type="button" variant="outline" size="sm" onClick={() => setEditingMember(null)} className="h-9 text-xs">
                  Hủy
                </Button>
                <Button type="submit" size="sm" disabled={saving} className="h-9 text-xs bg-emerald-600 hover:bg-emerald-700 text-white">
                  {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" /> : null}
                  Lưu thay đổi
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && <Toast toast={toast} onClose={() => setToast(null)} />}
    </div>
  );
};
