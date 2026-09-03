import React, { useEffect, useState } from "react";
import { api } from "@/services/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CalendarRange, Trash2, Edit2, Loader2, Heart, Users, ExternalLink, Globe } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Toast, type ToastMessage } from "@/components/ui/Toast";
import { ConfirmModal } from "@/components/ui/ConfirmModal";

export const EventManagement: React.FC = () => {
  const { hasPermission } = useAuth();
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  // Form states
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState("");
  const [location, setLocation] = useState("");
  const [thumbnail, setThumbnail] = useState("");
  const [url, setUrl] = useState("");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Confirm delete modal state
  const [deletingEvent, setDeletingEvent] = useState<any | null>(null);
  const [deletingLoading, setDeletingLoading] = useState(false);

  const showToast = (message: string, type: "success" | "error" | "info" = "success") => {
    setToast({ message, type });
  };

  const fetchEvents = async () => {
    setLoading(true);
    try {
      const data = await api.events.getAll();
      setEvents(data);
    } catch (err) {
      console.error("Error loading events", err);
      showToast("Lỗi khi tải danh sách sự kiện!", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !date) {
      showToast("Vui lòng điền tiêu đề và thời gian diễn ra sự kiện!", "error");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        title,
        description,
        date: new Date(date).toISOString(),
        location,
        thumbnail,
        url: url.trim(),
      };

      if (editingId) {
        await api.events.update(editingId, payload);
        showToast("Cập nhật sự kiện thành công!");
      } else {
        await api.events.create(payload);
        showToast("Tạo sự kiện mới thành công!");
      }
      resetForm();
      fetchEvents();
    } catch (err) {
      console.error("Error saving event", err);
      showToast("Lưu sự kiện thất bại!", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (event: any) => {
    setEditingId(event.id);
    setTitle(event.title);
    setDescription(event.description || "");

    if (event.date) {
      const d = new Date(event.date);
      const isoLocal = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
      setDate(isoLocal);
    } else {
      setDate("");
    }

    setLocation(event.location || "");
    setThumbnail(event.thumbnail || "");
    setUrl(event.url || "");
  };

  const confirmDelete = async () => {
    if (!deletingEvent) return;
    setDeletingLoading(true);
    try {
      await api.events.delete(deletingEvent.id);
      showToast("Đã xóa sự kiện thành công!");
      setDeletingEvent(null);
      fetchEvents();
    } catch (err) {
      console.error("Error deleting event", err);
      showToast("Lỗi khi xóa sự kiện!", "error");
    } finally {
      setDeletingLoading(false);
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setTitle("");
    setDescription("");
    setDate("");
    setLocation("");
    setThumbnail("");
    setUrl("");
  };

  const canManage = hasPermission("ManageEvents", "create") || hasPermission("ManageEvents", "update");

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden font-sans">
      <Toast toast={toast} onClose={() => setToast(null)} />

      <div className={`flex-1 min-h-0 overflow-hidden ${canManage ? "grid grid-cols-1 lg:grid-cols-3 gap-5" : "grid grid-cols-1"}`}>
        {/* Form Container */}
        {canManage && (
          <Card className="border border-stone-200 bg-white shadow-xs rounded-2xl h-fit">
            <CardHeader className="p-4 pb-3 border-b border-stone-100">
              <CardTitle className="font-heading text-base font-bold text-stone-900 flex items-center gap-2">
                <CalendarRange className="h-4 w-4 text-emerald-600" />
                {editingId ? "Cập Nhật Sự Kiện" : "Tạo Sự Kiện Mới"}
              </CardTitle>
              <CardDescription className="text-xs">
                Nhập chi tiết về ngày giờ và địa điểm diễn ra sự kiện.
              </CardDescription>
            </CardHeader>
            <form onSubmit={handleSubmit}>
              <CardContent className="space-y-4 p-4 pt-3">
                <div className="space-y-1.5">
                  <Label htmlFor="evt-title" className="text-xs font-bold text-stone-700">Tên sự kiện <span className="text-rose-500">*</span></Label>
                  <Input
                    id="evt-title"
                    placeholder="Ví dụ: Đại Lễ Phật Đản 2026"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                    className="text-xs h-9 rounded-xl border-stone-300 font-semibold"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="evt-date" className="text-xs font-bold text-stone-700">Thời gian diễn ra <span className="text-rose-500">*</span></Label>
                  <Input
                    id="evt-date"
                    type="datetime-local"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    required
                    className="text-xs h-9 rounded-xl border-stone-300 font-semibold"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="evt-loc" className="text-xs font-bold text-stone-700">Địa điểm</Label>
                  <Input
                    id="evt-loc"
                    placeholder="Chùa Vạn Đức..."
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="text-xs h-9 rounded-xl border-stone-300"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="evt-thumb" className="text-xs font-bold text-stone-700">Thumbnail URL</Label>
                  <Input
                    id="evt-thumb"
                    placeholder="https://..."
                    value={thumbnail}
                    onChange={(e) => setThumbnail(e.target.value)}
                    className="text-xs h-9 rounded-xl border-stone-300"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="evt-url" className="text-xs font-bold text-stone-700 flex items-center justify-between">
                    <span>Đường dẫn liên kết (URL)</span>
                    <span className="text-[10px] text-stone-400 font-normal">Chuyển hướng khi click</span>
                  </Label>
                  <Input
                    id="evt-url"
                    placeholder="Ví dụ: https://... hoặc /retreat/register"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    className="text-xs h-9 rounded-xl border-stone-300"
                  />
                  <p className="text-[10px] text-stone-400">Nhập link đích khi người dùng bấm vào sự kiện ở trang chủ / tìm kiếm.</p>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="evt-desc" className="text-xs font-bold text-stone-700">Mô tả sự kiện</Label>
                  <textarea
                    id="evt-desc"
                    rows={3}
                    placeholder="Thông tin thêm..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full p-2 text-xs border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 font-medium"
                  />
                </div>

                <div className="flex gap-2 pt-2">
                  <Button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl h-9 shadow-xs"
                  >
                    {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : editingId ? "Cập nhật" : "Tạo sự kiện"}
                  </Button>
                  {editingId && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={resetForm}
                      className="text-xs rounded-xl h-9 border-stone-300 font-bold"
                    >
                      Hủy
                    </Button>
                  )}
                </div>
              </CardContent>
            </form>
          </Card>
        )}

        {/* Table Container - Fixed Thead & Padding */}
        <Card className={`border border-stone-200 bg-white shadow-xs rounded-2xl flex flex-col flex-1 min-h-0 overflow-hidden ${canManage ? "lg:col-span-2" : ""}`}>
          <CardHeader className="bg-stone-50/70 border-b border-stone-200 px-4 py-3 shrink-0">
            <CardTitle className="text-sm font-bold text-stone-900">
              Danh Sách Sự Kiện ({events.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 flex-1 min-h-0 overflow-hidden">
            {loading ? (
              <div className="py-20 text-center text-stone-400 text-sm animate-pulse flex items-center justify-center">
                Đang tải danh sách sự kiện...
              </div>
            ) : events.length === 0 ? (
              <div className="py-20 text-center text-stone-400 text-sm flex items-center justify-center">
                Chưa có sự kiện nào.
              </div>
            ) : (
              <div className="h-full overflow-y-auto border border-stone-200 rounded-xl relative">
                <Table>
                  <TableHeader className="sticky top-0 bg-stone-100/95 z-20 border-b border-stone-200 shadow-xs">
                    <TableRow className="h-10">
                      <TableHead className="text-[11px] font-extrabold text-stone-700 uppercase tracking-wider">Tên sự kiện</TableHead>
                      <TableHead className="text-[11px] font-extrabold text-stone-700 uppercase tracking-wider">Địa điểm</TableHead>
                      <TableHead className="text-[11px] font-extrabold text-stone-700 uppercase tracking-wider">Thời gian</TableHead>
                      <TableHead className="text-[11px] font-extrabold text-stone-700 uppercase tracking-wider text-center">Tương tác</TableHead>
                      {canManage && <TableHead className="text-[11px] font-extrabold text-stone-700 uppercase tracking-wider text-right w-24">Thao tác</TableHead>}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {events.map((event) => (
                      <TableRow key={event.id} className="hover:bg-emerald-50/40 text-xs transition-colors border-b border-stone-100">
                        <TableCell className="font-bold text-stone-900 max-w-[220px]">
                          <div className="truncate" title={event.title}>{event.title}</div>
                          {event.url ? (
                            <a
                              href={event.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] text-emerald-600 hover:text-emerald-700 hover:underline max-w-[200px] truncate font-normal mt-0.5"
                              title={event.url}
                            >
                              <Globe className="h-3 w-3 shrink-0" />
                              <span className="truncate">{event.url}</span>
                              <ExternalLink className="h-2.5 w-2.5 shrink-0 opacity-70" />
                            </a>
                          ) : (
                            <span className="text-[10px] text-stone-400 font-normal block">Mặc định (/retreat)</span>
                          )}
                        </TableCell>
                        <TableCell className="text-stone-600 max-w-[140px] truncate">{event.location || "—"}</TableCell>
                        <TableCell className="text-stone-600 font-medium">
                          {event.date ? new Date(event.date).toLocaleDateString("vi-VN", {
                            day: "2-digit",
                            month: "2-digit",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit"
                          }) : "—"}
                        </TableCell>
                        <TableCell className="text-center font-bold">
                          <div className="flex gap-3 items-center justify-center text-[11px]">
                            <span className="flex items-center gap-1 text-rose-600">
                              <Heart className="h-3.5 w-3.5 fill-rose-100" /> {event.interestedCount || 0}
                            </span>
                            <span className="flex items-center gap-1 text-emerald-700">
                              <Users className="h-3.5 w-3.5" /> {event.attendingCount || 0}
                            </span>
                          </div>
                        </TableCell>
                        {canManage && (
                          <TableCell className="text-right">
                            <div className="flex gap-1 justify-end">
                              {hasPermission("ManageEvents", "update") && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleEdit(event)}
                                  className="h-7 px-2.5 bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100 rounded-lg text-xs font-bold"
                                >
                                  <Edit2 className="h-3 w-3 mr-1" /> Sửa
                                </Button>
                              )}
                              {hasPermission("ManageEvents", "delete") && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => setDeletingEvent(event)}
                                  className="h-7 px-2.5 bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100 rounded-lg text-xs font-bold"
                                >
                                  <Trash2 className="h-3 w-3 mr-1" /> Xóa
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        )}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Confirm Delete Modal */}
      <ConfirmModal
        isOpen={!!deletingEvent}
        onClose={() => setDeletingEvent(null)}
        onConfirm={confirmDelete}
        loading={deletingLoading}
        title="Xác nhận xóa sự kiện"
        description="Bạn có chắc chắn muốn xóa sự kiện này? Hành động này sẽ không thể khôi phục."
        itemName={deletingEvent?.title}
      />
    </div>
  );
};
