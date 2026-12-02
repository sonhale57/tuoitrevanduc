import React, { useEffect, useState } from "react";
import { api } from "@/services/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DataTable, type DataTableColumn } from "@/components/admin/DataTable";
import { RowActionMenu } from "@/components/admin/RowActionMenu";
import { Input } from "@/components/ui/input";
import { DatePicker } from "@/components/ui/DatePicker";
import { Label } from "@/components/ui/label";
import { CalendarRange, Trash2, Edit2, Loader2, Heart, Users, ExternalLink, Globe, UploadCloud, X, Image as ImageIcon } from "lucide-react";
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
  const [uploadingThumbnail, setUploadingThumbnail] = useState(false);

  const handleThumbnailUpload = async (file: File) => {
    if (!file || !file.type.startsWith("image/")) {
      showToast("Vui lòng chọn tệp hình ảnh hợp lệ.", "error");
      return;
    }
    setUploadingThumbnail(true);
    try {
      const res = await api.media.upload(file, "events");
      if (res?.url) {
        setThumbnail(res.url);
        showToast("Tải ảnh đại diện thành công!", "success");
      }
    } catch (err: any) {
      showToast(err.message || "Lỗi tải ảnh đại diện.", "error");
    } finally {
      setUploadingThumbnail(false);
    }
  };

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
    <div className="flex-1 flex flex-col min-h-0 overflow-y-auto lg:overflow-hidden font-sans">
      <Toast toast={toast} onClose={() => setToast(null)} />

      <div className={`flex-1 min-h-0 lg:overflow-hidden ${canManage ? "grid grid-cols-1 lg:grid-cols-3 lg:grid-rows-[minmax(0,1fr)] gap-5" : "grid grid-cols-1 lg:grid-rows-[minmax(0,1fr)]"}`}>
        {/* Form Container */}
        {canManage && (
          <Card className="border border-stone-200 bg-white shadow-xs rounded-lg h-fit lg:max-h-full lg:overflow-y-auto">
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
                    className="text-xs h-9 rounded-lg border-stone-300 font-semibold"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="evt-date" className="text-xs font-bold text-stone-700">Thời gian diễn ra <span className="text-rose-500">*</span></Label>
                  <DatePicker
                    id="evt-date"
                    includeTime
                    value={date}
                    onChange={setDate}
                    required
                    className="font-semibold"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="evt-loc" className="text-xs font-bold text-stone-700">Địa điểm</Label>
                  <Input
                    id="evt-loc"
                    placeholder="Chùa Vạn Đức..."
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="text-xs h-9 rounded-lg border-stone-300"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="evt-thumb" className="text-xs font-bold text-stone-700 flex items-center gap-1.5">
                    <ImageIcon className="h-3.5 w-3.5 text-stone-500" />
                    <span>Ảnh đại diện (Thumbnail)</span>
                  </Label>
                  <div className="flex items-center gap-2">
                    <Input
                      id="evt-thumb"
                      placeholder="Dán URL ảnh (https://...)"
                      value={thumbnail}
                      onChange={(e) => setThumbnail(e.target.value)}
                      className="text-xs h-9 rounded-lg border-stone-300 flex-1"
                    />
                    <input
                      type="file"
                      id="evt-thumb-file-input"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleThumbnailUpload(file);
                        e.target.value = "";
                      }}
                    />
                    <label
                      htmlFor="evt-thumb-file-input"
                      className="cursor-pointer inline-flex items-center gap-1 px-3 h-9 bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-medium rounded-lg border border-stone-200 shadow-2xs transition-colors shrink-0"
                      title="Tải ảnh từ máy tính"
                    >
                      {uploadingThumbnail ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <UploadCloud className="h-3.5 w-3.5 text-primary" />}
                      <span className="hidden sm:inline">Tải lên</span>
                    </label>
                  </div>

                  {thumbnail ? (
                    <div className="relative aspect-video rounded-lg overflow-hidden border border-stone-200 bg-stone-50 group">
                      <img src={thumbnail} alt="Preview" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setThumbnail("")}
                        className="absolute top-2 right-2 p-1 bg-black/60 hover:bg-rose-600 text-white rounded-full transition-colors opacity-0 group-hover:opacity-100 shadow-sm"
                        title="Xóa ảnh đại diện"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <label
                      htmlFor="evt-thumb-file-input"
                      onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); }}
                      onDrop={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        const file = e.dataTransfer.files?.[0];
                        if (file) handleThumbnailUpload(file);
                      }}
                      className="aspect-video rounded-lg border border-dashed border-stone-300 bg-stone-50 hover:bg-stone-100/80 hover:border-emerald-400 transition-colors flex flex-col items-center justify-center text-stone-400 hover:text-stone-600 text-xs cursor-pointer p-4 text-center"
                    >
                      {uploadingThumbnail ? (
                        <Loader2 className="h-6 w-6 mb-2 animate-spin text-primary" />
                      ) : (
                        <UploadCloud className="h-6 w-6 mb-2 text-stone-400" />
                      )}
                      <span className="font-medium text-stone-600">Bấm hoặc kéo thả ảnh vào đây</span>
                      <span className="text-[11px] text-stone-400 mt-0.5">JPG, PNG, WebP (Tối đa 15MB)</span>
                    </label>
                  )}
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
                    className="text-xs h-9 rounded-lg border-stone-300"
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
                    className="w-full p-2 text-xs border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 font-medium"
                  />
                </div>

                <div className="flex gap-2 pt-2">
                  <Button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg h-9 shadow-xs"
                  >
                    {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : editingId ? "Cập nhật" : "Tạo sự kiện"}
                  </Button>
                  {editingId && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={resetForm}
                      className="text-xs rounded-lg h-9 border-stone-300 font-bold"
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
        <Card className={`border border-stone-200 bg-white shadow-xs rounded-lg flex flex-col min-h-[420px] lg:min-h-0 lg:h-full overflow-hidden ${canManage ? "lg:col-span-2" : ""}`}>
          <CardHeader className="bg-stone-50/70 border-b border-stone-200 px-4 py-3 shrink-0">
            <CardTitle className="text-sm font-bold text-stone-900">
              Danh Sách Sự Kiện ({events.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 flex-1 min-h-0 flex flex-col overflow-hidden">
            <DataTable
              data={events}
              loading={loading}
              loadingMessage="Đang tải danh sách sự kiện..."
              emptyMessage="Chưa có sự kiện nào."
              rowKey={(event) => event.id}
              columns={[
                {
                  key: "title",
                  header: "Tên sự kiện",
                  cellClassName: "font-bold text-stone-900 max-w-[220px]",
                  render: (event) => (
                    <>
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
                    </>
                  ),
                },
                {
                  key: "location",
                  header: "Địa điểm",
                  cellClassName: "text-stone-600 max-w-[140px] truncate",
                  render: (event) => event.location || "—",
                },
                {
                  key: "date",
                  header: "Thời gian",
                  cellClassName: "text-stone-600 font-medium",
                  render: (event) =>
                    event.date
                      ? new Date(event.date).toLocaleDateString("vi-VN", {
                          day: "2-digit",
                          month: "2-digit",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })
                      : "—",
                },
                {
                  key: "interactions",
                  header: "Tương tác",
                  headerClassName: "text-center",
                  cellClassName: "text-center font-bold",
                  render: (event) => (
                    <div className="flex gap-3 items-center justify-center text-[11px]">
                      <span className="flex items-center gap-1 text-rose-600">
                        <Heart className="h-3.5 w-3.5 fill-rose-100" /> {event.interestedCount || 0}
                      </span>
                      <span className="flex items-center gap-1 text-emerald-700">
                        <Users className="h-3.5 w-3.5" /> {event.attendingCount || 0}
                      </span>
                    </div>
                  ),
                },
                ...(canManage
                  ? [
                      {
                        key: "actions",
                        header: "Thao tác",
                        headerClassName: "text-right w-20",
                        cellClassName: "text-right",
                        render: (event: any) => (
                          <RowActionMenu
                            actions={[
                              {
                                label: "Sửa",
                                icon: <Edit2 className="h-3.5 w-3.5" />,
                                hidden: !hasPermission("ManageEvents", "update"),
                                onClick: () => handleEdit(event),
                              },
                              {
                                label: "Xóa",
                                icon: <Trash2 className="h-3.5 w-3.5" />,
                                variant: "danger",
                                hidden: !hasPermission("ManageEvents", "delete"),
                                onClick: () => setDeletingEvent(event),
                              },
                            ]}
                          />
                        ),
                      } satisfies DataTableColumn<any>,
                    ]
                  : []),
              ]}
            />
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
