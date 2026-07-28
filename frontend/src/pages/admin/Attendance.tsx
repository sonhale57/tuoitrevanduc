import React, { useEffect, useState } from "react";
import { api } from "@/services/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { UserCheck, Search, Plus, Trash2, Edit2, Check, X, ShieldAlert } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export const Attendance: React.FC = () => {
  const { hasPermission } = useAuth();
  const [events, setEvents] = useState<any[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string>("");
  const [attendanceRecords, setAttendanceRecords] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  // Form states to record new attendance
  const [newTuSinhName, setNewTuSinhName] = useState("");
  const [newStatus, setNewStatus] = useState("Present");
  const [newNotes, setNewNotes] = useState("");
  const [saving, setSaving] = useState(false);

  // Editing states
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editStatus, setEditStatus] = useState("Present");
  const [editNotes, setEditNotes] = useState("");

  const loadEvents = async () => {
    try {
      const data = await api.events.getAll();
      setEvents(data);
      if (data.length > 0) {
        setSelectedEventId(data[0].id);
      }
    } catch (err) {
      console.error("Error loading events", err);
    }
  };

  const loadAttendance = async (eventId: string) => {
    if (!eventId) return;
    setLoading(true);
    try {
      const data = await api.attendance.getAll(eventId);
      setAttendanceRecords(data);
    } catch (err) {
      console.error("Error loading attendance records", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEvents();
  }, []);

  useEffect(() => {
    if (selectedEventId) {
      loadAttendance(selectedEventId);
    }
  }, [selectedEventId]);

  const handleAddAttendance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEventId) return;
    if (!newTuSinhName.trim()) return;

    setSaving(true);
    try {
      await api.attendance.record({
        tuSinhName: newTuSinhName,
        eventId: selectedEventId,
        status: newStatus,
        notes: newNotes,
      });
      setNewTuSinhName("");
      setNewNotes("");
      setNewStatus("Present");
      loadAttendance(selectedEventId);
    } catch (err) {
      console.error("Error saving attendance", err);
    } finally {
      setSaving(false);
    }
  };

  const handleStartEdit = (record: any) => {
    setEditingId(record.id);
    setEditStatus(record.status);
    setEditNotes(record.notes || "");
  };

  const handleCancelEdit = () => {
    setEditingId(null);
  };

  const handleSaveEdit = async (recordId: string) => {
    try {
      await api.attendance.update(recordId, {
        status: editStatus,
        notes: editNotes,
      });
      setEditingId(null);
      loadAttendance(selectedEventId);
    } catch (err) {
      console.error("Error updating attendance", err);
    }
  };

  const handleDelete = async (recordId: string) => {
    if (!window.confirm("Bạn có chắc chắn muốn xóa lượt điểm danh này?")) return;
    try {
      await api.attendance.delete(recordId);
      loadAttendance(selectedEventId);
    } catch (err) {
      console.error("Error deleting attendance record", err);
    }
  };

  const filteredRecords = attendanceRecords.filter((record) =>
    record.tuSinhName.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-8 font-sans">
      {/* Event Selection */}
      <Card className="border border-stone-200 bg-white">
        <CardHeader>
          <CardTitle className="font-heading text-lg text-neutral-800 flex items-center gap-2">
            <UserCheck className="h-5 w-5 text-primary" /> Điểm Danh Tu Học
          </CardTitle>
          <CardDescription className="text-xs">Chọn sự kiện/khóa tu để bắt đầu thực hiện điểm danh</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col sm:flex-row gap-4 items-end">
          <div className="flex-1 space-y-1.5">
            <Label htmlFor="event-select">Khóa tu / Sự kiện</Label>
            <select
              id="event-select"
              value={selectedEventId}
              onChange={(e) => setSelectedEventId(e.target.value)}
              className="w-full h-10 px-3 border border-stone-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            >
              {events.length === 0 ? (
                <option value="">-- Chưa có sự kiện --</option>
              ) : (
                events.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.title} - {new Date(e.date).toLocaleDateString("vi-VN")}
                  </option>
                ))
              )}
            </select>
          </div>
          <div className="w-full sm:w-auto flex gap-2">
            <Button
              variant="outline"
              onClick={() => {
                if (selectedEventId) loadAttendance(selectedEventId);
              }}
              className="w-full sm:w-auto"
            >
              Tải lại
            </Button>
          </div>
        </CardContent>
      </Card>

      {selectedEventId ? (
        <div className={hasPermission("ManageAttendance", "create") ? "grid lg:grid-cols-3 gap-8" : "grid grid-cols-1 gap-8"}>
          {/* Data Grid list */}
          <Card className={hasPermission("ManageAttendance", "create") ? "lg:col-span-2 border border-stone-200 bg-white flex flex-col" : "border border-stone-200 bg-white flex flex-col"}>
            <CardHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b">
              <div>
                <CardTitle className="font-heading text-base text-neutral-800">Danh sách Check-in</CardTitle>
                <CardDescription className="text-xs">Các tu sinh đã được điểm danh cho sự kiện này</CardDescription>
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
                <Input
                  placeholder="Tìm tu sinh..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 h-9 text-xs"
                />
              </div>
            </CardHeader>
            <CardContent className="flex-1 p-0">
              {loading ? (
                <div className="py-20 text-center text-stone-400 text-sm animate-pulse">
                  Đang tải danh sách điểm danh...
                </div>
              ) : filteredRecords.length === 0 ? (
                <div className="py-20 text-center text-stone-400 text-sm">
                  Chưa có lượt điểm danh nào khớp với tìm kiếm.
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Họ & Tên Tu Sinh</TableHead>
                      <TableHead>Trạng thái</TableHead>
                      <TableHead className="hidden md:table-cell">Ghi chú</TableHead>
                      <TableHead className="hidden sm:table-cell">Thời gian</TableHead>
                      <TableHead className="text-right">Hành động</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredRecords.map((record) => {
                      const isEditing = editingId === record.id;
                      return (
                        <TableRow key={record.id}>
                          <TableCell className="font-medium text-stone-850 text-sm">
                            {record.tuSinhName}
                          </TableCell>
                          <TableCell>
                            {isEditing ? (
                              <select
                                value={editStatus}
                                onChange={(e) => setEditStatus(e.target.value)}
                                className="h-8 px-2 border border-stone-200 rounded text-xs focus:outline-none"
                              >
                                <option value="Present">Có mặt</option>
                                <option value="Absent">Vắng</option>
                                <option value="Excused">Phép</option>
                              </select>
                            ) : (
                              <span
                                className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                                  record.status === "Present"
                                    ? "bg-primary/10 text-primary"
                                    : record.status === "Absent"
                                    ? "bg-rose-105 text-rose-700"
                                    : "bg-amber-105 text-amber-800"
                                }`}
                              >
                                {record.status === "Present" ? "Có mặt" : record.status === "Absent" ? "Vắng" : "Phép"}
                              </span>
                            )}
                          </TableCell>
                          <TableCell className="hidden md:table-cell text-xs text-stone-500 max-w-[150px] truncate">
                            {isEditing ? (
                              <Input
                                value={editNotes}
                                onChange={(e) => setEditNotes(e.target.value)}
                                className="h-8 text-xs"
                              />
                            ) : (
                              record.notes || "—"
                            )}
                          </TableCell>
                          <TableCell className="hidden sm:table-cell text-xs text-stone-400">
                            {new Date(record.checkInTime).toLocaleTimeString("vi-VN", {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex gap-2 justify-end">
                              {isEditing ? (
                                <>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleSaveEdit(record.id)}
                                    className="p-1 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 h-8 w-8"
                                  >
                                    <Check className="h-4 w-4" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={handleCancelEdit}
                                    className="p-1 text-rose-600 hover:text-rose-700 hover:bg-rose-50 h-8 w-8"
                                  >
                                    <X className="h-4 w-4" />
                                  </Button>
                                </>
                              ) : (
                               <>
                                  {hasPermission("ManageAttendance", "update") && (
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => handleStartEdit(record)}
                                      className="p-1 text-stone-500 hover:text-primary hover:bg-primary/5 h-8 w-8"
                                    >
                                      <Edit2 className="h-3.5 w-3.5" />
                                    </Button>
                                  )}
                                  {hasPermission("ManageAttendance", "delete") && (
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => handleDelete(record.id)}
                                      className="p-1 text-rose-600 hover:text-rose-700 hover:bg-rose-50 h-8 w-8"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </Button>
                                  )}
                                </>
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

          {/* Quick Check-in form */}
          {hasPermission("ManageAttendance", "create") && (
            <Card className="border border-stone-200 bg-white h-fit">
              <CardHeader>
                <CardTitle className="font-heading text-base text-neutral-800 flex items-center gap-1">
                  <Plus className="h-4.5 w-4.5 text-primary" /> Check-in Nhanh
                </CardTitle>
                <CardDescription className="text-xs">Thêm thông tin tu sinh điểm danh thủ công</CardDescription>
              </CardHeader>
              <form onSubmit={handleAddAttendance}>
                <CardContent className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="ts-name">Họ và Tên Tu sinh</Label>
                    <Input
                      id="ts-name"
                      placeholder="Nhập tên tu sinh..."
                      value={newTuSinhName}
                      onChange={(e) => setNewTuSinhName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="ts-status">Trạng thái điểm danh</Label>
                    <select
                      id="ts-status"
                      value={newStatus}
                      onChange={(e) => setNewStatus(e.target.value)}
                      className="w-full h-10 px-3 border border-stone-200 rounded-lg text-sm bg-white focus:outline-none"
                    >
                      <option value="Present">Có mặt (Present)</option>
                      <option value="Absent">Vắng mặt (Absent)</option>
                      <option value="Excused">Phép (Excused)</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="ts-notes">Ghi chú</Label>
                    <Input
                      id="ts-notes"
                      placeholder="VD: Đến muộn 15p, chúng phó..."
                      value={newNotes}
                      onChange={(e) => setNewNotes(e.target.value)}
                    />
                  </div>
                </CardContent>
                <CardContent className="pt-0">
                  <Button type="submit" className="w-full bg-primary hover:bg-primary/90" disabled={saving}>
                    {saving ? "Đang ghi nhận..." : "Ghi nhận Điểm danh"}
                  </Button>
                </CardContent>
              </form>
            </Card>
          )}
        </div>
      ) : (
        <Card className="border border-stone-200 bg-white p-12 text-center text-stone-500 flex flex-col items-center gap-4">
          <ShieldAlert className="h-10 w-10 text-amber-500" />
          <p className="font-heading font-semibold text-lg text-stone-800">Không có sự kiện hoạt động nào</p>
          <p className="text-xs text-stone-400 max-w-sm">
            Vui lòng sang mục **Quản lý Sự kiện** để khởi tạo ít nhất một sự kiện trước khi thực hiện điểm danh tu sinh.
          </p>
        </Card>
      )}
    </div>
  );
};
