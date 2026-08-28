import React, { useEffect, useState } from "react";
import { api } from "@/services/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Search, RefreshCw, AlertCircle, Loader2 } from "lucide-react";

interface AuditLogItem {
  id: string;
  userId: string | null;
  userName: string;
  userFullName: string;
  action: string;
  entityName: string;
  entityId: string;
  description: string;
  oldValue: string | null;
  newValue: string | null;
  ipAddress: string | null;
  timestamp: string;
}

export const AuditLogsManagement: React.FC = () => {
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [actionFilter, setActionFilter] = useState("");

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const data = await api.auditLogs.getAll(search.trim(), actionFilter, 100, 0);
      setLogs(data.items || []);
      setTotalCount(data.totalCount || 0);
    } catch (err) {
      console.error("Failed to load audit logs", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [actionFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchLogs();
  };

  const formatDate = (isoStr: string) => {
    if (!isoStr) return "—";
    try {
      if (!isoStr.endsWith("Z") && !isoStr.includes("+")) {
        const [datePart, timePart] = isoStr.split("T");
        if (datePart && timePart) {
          const [year, month, day] = datePart.split("-");
          const timeClean = timePart.split(".")[0];
          return `${day}/${month}/${year} ${timeClean}`;
        }
      }
      const d = new Date(isoStr);
      return d.toLocaleString("vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });
    } catch {
      return isoStr;
    }
  };

  const getActionBadge = (action: string) => {
    switch (action) {
      case "UPDATE_REGISTRATION_STATUS":
        return <span className="bg-emerald-100 text-emerald-800 text-[11px] font-bold px-2.5 py-0.5 rounded-full">Đổi Trạng Thái Tu Sinh</span>;
      case "DELETE_REGISTRATION":
        return <span className="bg-rose-100 text-rose-800 text-[11px] font-bold px-2.5 py-0.5 rounded-full">Xóa Đăng Ký</span>;
      case "REGISTER_RETREAT":
      case "CREATE_REGISTRATION":
        return <span className="bg-sky-100 text-sky-800 text-[11px] font-bold px-2.5 py-0.5 rounded-full">Đăng Ký Khóa Tu</span>;
      case "CHECKIN_MEMBER":
      case "CHECKIN":
        return <span className="bg-teal-100 text-teal-800 text-[11px] font-bold px-2.5 py-0.5 rounded-full">Điểm Danh Check-in</span>;
      case "UPDATE_AOTRANG":
      case "BORROW_AOTRANG":
      case "RETURN_AOTRANG":
        return <span className="bg-amber-100 text-amber-800 text-[11px] font-bold px-2.5 py-0.5 rounded-full">Quản Lý Áo Tràng</span>;
      case "SAVE_FAMILY_GROUPS":
      case "ASSIGN_FAMILY_GROUP":
        return <span className="bg-indigo-100 text-indigo-800 text-[11px] font-bold px-2.5 py-0.5 rounded-full">Phân Chia Gia Đình</span>;
      case "UPDATE_MEMBER":
        return <span className="bg-purple-100 text-purple-800 text-[11px] font-bold px-2.5 py-0.5 rounded-full">Sửa Hồ Sơ Tu Sinh</span>;
      case "MANAGE_RETREAT":
      case "CREATE_RETREAT":
      case "UPDATE_RETREAT":
      case "DELETE_RETREAT":
        return <span className="bg-blue-100 text-blue-800 text-[11px] font-bold px-2.5 py-0.5 rounded-full">Quản Lý Khóa Tu</span>;
      case "LOGIN":
      case "SYSTEM_LOGIN":
        return <span className="bg-stone-200 text-stone-800 text-[11px] font-bold px-2.5 py-0.5 rounded-full">Đăng Nhập Hệ Thống</span>;
      default:
        return <span className="bg-stone-100 text-stone-700 text-[11px] font-bold px-2.5 py-0.5 rounded-full">{action}</span>;
    }
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden space-y-4 font-sans">
      {/* Filter & Search Bar */}
      <Card className="border border-stone-200 shadow-xs bg-white rounded-2xl shrink-0">
        <CardContent className="p-2.5">
          <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row items-center gap-2.5">
            <div className="relative flex-1 w-full">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
              <Input
                placeholder="Tìm theo tên Admin, tên tu sinh, số CCCD, mô tả..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 text-xs rounded-xl border-stone-300 h-9 font-medium"
              />
            </div>

            <select
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              className="w-full sm:w-64 h-9 px-3 border border-stone-300 rounded-xl text-xs bg-white text-stone-800 font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500/20 cursor-pointer"
            >
              <option value="">Tất cả loại thao tác</option>
              <option value="UPDATE_REGISTRATION_STATUS">Cập nhật trạng thái tu sinh</option>
              <option value="DELETE_REGISTRATION">Xóa bản đăng ký tu sinh</option>
              <option value="REGISTER_RETREAT">Đăng ký khóa tu mới</option>
              <option value="CHECKIN_MEMBER">Điểm danh Check-in</option>
              <option value="UPDATE_AOTRANG">Quản lý Mượn / Trả Áo tràng</option>
              <option value="SAVE_FAMILY_GROUPS">Chia & Lưu gia đình</option>
              <option value="UPDATE_MEMBER">Cập nhật hồ sơ tu sinh</option>
              <option value="MANAGE_RETREAT">Tạo / Sửa / Xóa Khóa tu</option>
              <option value="SYSTEM_LOGIN">Đăng nhập hệ thống</option>
            </select>

            <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl h-9 px-5 w-full sm:w-auto shadow-xs shrink-0">
              Tìm kiếm
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={fetchLogs}
              disabled={loading}
              className="h-9 px-3 text-xs font-bold border-stone-300 text-stone-700 hover:bg-stone-100 rounded-xl flex items-center gap-1.5 shadow-xs shrink-0"
            >
              <Loader2 className={`h-3.5 w-3.5 ${loading ? "animate-spin text-emerald-600" : "text-stone-500"}`} />
              <span className="hidden sm:inline">Tải lại</span>
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Logs Table - Fixed Thead & Padding */}
      <Card className="border border-stone-200 shadow-xs bg-white rounded-2xl flex flex-col flex-1 min-h-0 overflow-hidden">
        <CardHeader className="bg-stone-50/70 border-b border-stone-200 px-4 py-3 shrink-0">
          <CardTitle className="text-sm font-bold text-stone-900">
            Lịch Sử Thao Tác ({totalCount})
          </CardTitle>
        </CardHeader>

        <CardContent className="p-4 flex-1 min-h-0 overflow-hidden">
          {loading ? (
            <div className="p-12 text-center text-stone-400 text-xs">
              <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2 text-emerald-600" />
              <span>Đang tải nhật ký thao tác...</span>
            </div>
          ) : logs.length === 0 ? (
            <div className="p-12 text-center text-stone-400 text-xs space-y-2">
              <AlertCircle className="h-8 w-8 mx-auto text-stone-300" />
              <p className="font-semibold text-stone-600">Chưa có lịch sử thao tác nào khớp với tìm kiếm.</p>
            </div>
          ) : (
            <div className="h-full overflow-y-auto border border-stone-200 rounded-xl relative">
              <Table>
                <TableHeader className="sticky top-0 bg-stone-100/95 z-20 border-b border-stone-200 shadow-xs">
                  <TableRow className="h-10">
                    <TableHead className="text-[11px] font-extrabold text-stone-700 uppercase tracking-wider w-44">Thời gian</TableHead>
                    <TableHead className="text-[11px] font-extrabold text-stone-700 uppercase tracking-wider w-48">Admin Thao tác</TableHead>
                    <TableHead className="text-[11px] font-extrabold text-stone-700 uppercase tracking-wider w-48">Loại thao tác</TableHead>
                    <TableHead className="text-[11px] font-extrabold text-stone-700 uppercase tracking-wider">Mô tả chi tiết</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {logs.map((log) => (
                    <TableRow key={log.id} className="hover:bg-emerald-50/40 text-xs transition-colors border-b border-stone-100">
                      <TableCell className="text-stone-600 text-[11px] whitespace-nowrap">
                        {formatDate(log.timestamp)}
                      </TableCell>

                      <TableCell>
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-800 font-bold flex items-center justify-center text-[10px]">
                            {log.userFullName?.charAt(0) || "A"}
                          </div>
                          <div>
                            <span className="font-bold text-stone-900 block leading-tight">{log.userFullName || "Ban Quản Trị"}</span>
                            <span className="text-[10px] text-stone-400">@{log.userName || "admin"}</span>
                          </div>
                        </div>
                      </TableCell>

                      <TableCell>{getActionBadge(log.action)}</TableCell>

                      <TableCell className="text-stone-700 leading-relaxed max-w-lg">
                        {log.description}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
