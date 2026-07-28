import React, { useEffect, useState } from "react";
import { api } from "@/services/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CalendarRange, Loader2, Edit2, Trash2, CheckCircle2, AlertCircle, ImagePlus, Users, Heart } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";

export const EventManagement: React.FC = () => {
  const { hasPermission } = useAuth();
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Form states
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [location, setLocation] = useState("");
  const [thumbnail, setThumbnail] = useState("");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Toast & Confirm state
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  } | null>(null);

  // Media Manager state
  const [isMediaOpen, setIsMediaOpen] = useState(false);
  const [mediaList, setMediaList] = useState<any[]>([]);
  const [uploadingMedia, setUploadingMedia] = useState(false);

  const showToast = (message: string, type: "success" | "error" = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchEvents = async () => {
    setLoading(true);
    try {
      const data = await api.events.getAll();
      setEvents(data);
    } catch (err) {
      console.error("Error loading events", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchMedia = async () => {
    try {
      const data = await api.media.getAll();
      setMediaList(data);
    } catch (err) {
      console.error("Error loading media files", err);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  useEffect(() => {
    if (isMediaOpen) {
      fetchMedia();
    }
  }, [isMediaOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !date || !location.trim()) return;

    setSubmitting(true);
    try {
      // Send the local datetime string directly (or append seconds) to prevent timezone conversion on save
      const formattedDate = date.includes("T") && date.split(":").length === 2 ? `${date}:00` : date;
      if (editingId) {
        await api.events.update(editingId, { title, date: formattedDate, location, thumbnail });
        showToast("Cập nhật sự kiện thành công!");
      } else {
        await api.events.create({ title, date: formattedDate, location, thumbnail });
        showToast("Tạo sự kiện thành công!");
      }
      resetForm();
      fetchEvents();
    } catch (err) {
      console.error("Error saving event", err);
      showToast("Lỗi khi lưu sự kiện!", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (event: any) => {
    setEditingId(event.id);
    setTitle(event.title);

    // Format date string to YYYY-MM-DDThh:mm (local client time representation) to prevent offset issues
    const dObj = new Date(event.date);
    const offset = dObj.getTimezoneOffset() * 60000;
    const localDateStr = new Date(dObj.getTime() - offset).toISOString().slice(0, 16);

    setDate(localDateStr);
    setLocation(event.location);
    setThumbnail(event.thumbnail || "");
  };

  const handleDelete = (id: string) => {
    setConfirmDialog({
      isOpen: true,
      title: "Xác nhận xóa sự kiện",
      message: "Bạn có chắc chắn muốn xóa sự kiện này? Hành động này không thể hoàn tác.",
      onConfirm: async () => {
        try {
          await api.events.delete(id);
          showToast("Xóa sự kiện thành công!");
          fetchEvents();
        } catch (err) {
          console.error("Error deleting event", err);
          showToast("Lỗi khi xóa sự kiện!", "error");
        }
      }
    });
  };

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingMedia(true);
    try {
      const result = await api.media.upload(file);
      showToast("Tải ảnh lên thành công!");
      fetchMedia();
      setThumbnail(result.url); // Automatically select newly uploaded image
    } catch (err) {
      console.error("Error uploading file", err);
      showToast("Tải ảnh thất bại!", "error");
    } finally {
      setUploadingMedia(false);
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setTitle("");
    setDate("");
    setLocation("");
    setThumbnail("");
  };

  const showForm = hasPermission("ManageEvents", "create") || (editingId && hasPermission("ManageEvents", "update"));

  return (
    <div className="h-[calc(100vh-112px)] flex flex-col font-sans overflow-hidden">
      {/* Toast Alert */}
      {toast && (
        <div className="fixed top-4 right-4 z-50 animate-in slide-in-from-top-4 duration-300">
          <div className={cn(
            "flex items-center gap-2 px-4 py-3 rounded-lg shadow-lg text-sm font-semibold border",
            toast.type === "success"
              ? "bg-emerald-50 border-emerald-250 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-800"
          )}>
            {toast.type === "success" ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : <AlertCircle className="h-4 w-4 text-rose-600" />}
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      {/* Confirm Dialog */}
      {confirmDialog?.isOpen && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 animate-in fade-in duration-200 p-4">
          <Card className="w-full max-w-sm bg-white border border-stone-200 shadow-xl p-5">
            <CardHeader className="p-0 pb-3">
              <CardTitle className="text-base font-bold text-neutral-800">{confirmDialog.title}</CardTitle>
              <CardDescription className="text-xs mt-1 leading-relaxed">{confirmDialog.message}</CardDescription>
            </CardHeader>
            <CardContent className="p-0 pt-4 flex justify-end gap-2">
              <Button size="sm" variant="outline" onClick={() => setConfirmDialog(null)}>Hủy</Button>
              <Button size="sm" className="bg-rose-600 hover:bg-rose-700 text-white font-medium text-xs" onClick={() => {
                confirmDialog.onConfirm();
                setConfirmDialog(null);
              }}>Xác nhận</Button>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Media Manager Modal */}
      {isMediaOpen && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 animate-in fade-in duration-200 p-4">
          <Card className="w-full max-w-2xl bg-white border border-stone-200 shadow-xl p-5 flex flex-col h-[80vh]">
            <CardHeader className="p-0 pb-3 flex flex-row items-center justify-between border-b shrink-0">
              <div>
                <CardTitle className="text-base font-bold text-neutral-800">Thư viện Media</CardTitle>
                <CardDescription className="text-xs mt-1">Chọn ảnh từ thư viện hoặc tải ảnh mới từ máy tính.</CardDescription>
              </div>
              <Button size="sm" variant="ghost" onClick={() => setIsMediaOpen(false)} className="h-8 w-8 p-0 text-stone-500">
                ✕
              </Button>
            </CardHeader>
            <CardContent className="p-0 py-4 flex-1 overflow-y-auto min-h-0 flex flex-col gap-4">
              <div className="flex items-center gap-3 shrink-0">
                <input
                  type="file"
                  id="media-file"
                  accept="image/*"
                  onChange={handleUploadFile}
                  className="hidden"
                />
                <Button
                  type="button"
                  onClick={() => document.getElementById("media-file")?.click()}
                  className="bg-primary hover:bg-primary/90 text-white text-xs flex items-center gap-1.5"
                  disabled={uploadingMedia}
                >
                  {uploadingMedia ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ImagePlus className="h-3.5 w-3.5" />}
                  Tải ảnh từ máy tính
                </Button>
                <span className="text-[11px] text-stone-400">Định dạng hỗ trợ: JPG, PNG, GIF, WebP.</span>
              </div>

              {mediaList.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center py-10 border border-dashed rounded-lg bg-stone-50 text-stone-400 text-xs">
                  Thư viện chưa có hình ảnh nào. Hãy tải lên ảnh đầu tiên của bạn!
                </div>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                  {mediaList.map((media, idx) => (
                    <div
                      key={idx}
                      onClick={() => {
                        setThumbnail(media.url);
                        setIsMediaOpen(false);
                      }}
                      className={cn(
                        "group relative aspect-video border rounded-lg overflow-hidden cursor-pointer hover:border-primary transition-all",
                        thumbnail === media.url ? "ring-2 ring-primary border-primary" : "border-stone-200"
                      )}
                    >
                      <img src={media.url} alt={media.fileName} className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity text-white text-[10px] font-semibold">
                        Chọn ảnh
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
            <CardContent className="p-0 pt-4 border-t shrink-0 flex justify-end gap-2">
              <Button size="sm" variant="outline" onClick={() => setIsMediaOpen(false)}>Đóng</Button>
            </CardContent>
          </Card>
        </div>
      )}

      <div className={showForm ? "flex flex-col lg:grid lg:grid-cols-3 gap-6 flex-1 min-h-0" : "flex flex-1 min-h-0 flex flex-col"}>
        {/* Event Form */}
        {showForm && (
          <Card className={cn(
            "border border-stone-200 bg-white flex-1 lg:h-full min-h-0 flex flex-col justify-between transition-all duration-300 overflow-hidden",
            editingId ? "ring-2 ring-inset ring-primary shadow-md" : ""
          )}>
            <div className="flex flex-col flex-1 overflow-hidden">
              <CardHeader className="shrink-0 pb-4">
                <CardTitle className="font-heading text-lg text-neutral-800 flex items-center gap-1.5">
                  <CalendarRange className="h-5 w-5 text-primary" />
                  {editingId ? "Cập Nhật Sự Kiện" : "Khởi Tạo Sự Kiện"}
                </CardTitle>
                <CardDescription className="text-xs">
                  Lên lịch trình tổ chức khóa tu học, dã ngoại tâm linh hoặc buổi pháp thoại định kỳ.
                </CardDescription>
              </CardHeader>
              <form onSubmit={handleSubmit} className="flex-1 flex flex-col justify-between overflow-hidden">
                <CardContent className="space-y-4 overflow-y-auto pb-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="e-title">Tên sự kiện / Khóa tu</Label>
                    <Input
                      id="e-title"
                      placeholder="VD: Khóa tu Một Ngày An Lạc..."
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="e-date">Thời gian tổ chức</Label>
                    <Input
                      id="e-date"
                      type="datetime-local"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="e-loc">Địa điểm</Label>
                    <Input
                      id="e-loc"
                      placeholder="VD: Chùa Vạn Đức..."
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="e-thumb">Thumbnail URL (Ảnh đại diện)</Label>
                    <div className="flex gap-2">
                      <Input
                        id="e-thumb"
                        placeholder="VD: https://example.com/image.jpg..."
                        value={thumbnail}
                        onChange={(e) => setThumbnail(e.target.value)}
                        className="flex-1"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setIsMediaOpen(true)}
                        className="shrink-0 text-xs flex items-center gap-1"
                      >
                        <ImagePlus className="h-4 w-4 text-stone-500" />
                        Chọn từ Media
                      </Button>
                    </div>
                  </div>
                </CardContent>
                <CardContent className="pt-4 border-t shrink-0 flex gap-2">
                  <Button type="submit" className="flex-1 bg-primary hover:bg-primary/90 text-white font-medium" disabled={submitting}>
                    {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : editingId ? "Cập nhật" : "Khởi tạo"}
                  </Button>
                  {editingId && (
                    <Button type="button" variant="outline" onClick={resetForm}>
                      Hủy
                    </Button>
                  )}
                </CardContent>
              </form>
            </div>
          </Card>
        )}

        {/* Events Table list */}
        <Card className={cn(
          "border border-stone-200 bg-white flex flex-col flex-1 lg:h-full min-h-0 overflow-hidden",
          showForm ? "lg:col-span-2" : ""
        )}>
          <CardHeader className="shrink-0 pb-4">
            <CardTitle className="font-heading text-base text-neutral-800">Danh Sách Sự Kiện Đang Lên Lịch</CardTitle>
            <CardDescription className="text-xs">Theo dõi số lượng quan tâm và đăng ký từ tu sinh</CardDescription>
          </CardHeader>
          <CardContent className="flex-1 overflow-hidden p-0 px-4 flex flex-col">
            {loading ? (
              <div className="py-20 text-center text-stone-400 text-sm animate-pulse flex-1 flex items-center justify-center">
                Đang tải danh sách sự kiện...
              </div>
            ) : events.length === 0 ? (
              <div className="py-20 text-center text-stone-400 text-sm flex-1 flex items-center justify-center">
                Chưa có sự kiện nào được tạo ra.
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto border border-stone-100 relative mb-4">
                <Table wrapperClassName="overflow-visible">
                  <TableHeader className="sticky top-0 bg-primary z-10 shadow-[inset_0_-1px_0_rgba(0,0,0,0.05)]">
                    <TableRow>
                      <TableHead className="font-semibold text-white">Tên sự kiện</TableHead>
                      <TableHead className="font-semibold text-white">Địa điểm</TableHead>
                      <TableHead className="font-semibold text-white">Thời gian</TableHead>
                      <TableHead className="font-semibold text-white text-center">Số lượng</TableHead>
                      <TableHead className="text-right font-semibold text-white">Hành động</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {events.map((event) => (
                      <TableRow key={event.id}>
                        <TableCell className="font-medium text-stone-850 max-w-[200px] truncate text-sm">
                          {event.title}
                        </TableCell>
                        <TableCell className="text-xs text-stone-500 max-w-[120px] truncate">{event.location}</TableCell>
                        <TableCell className="text-xs text-stone-500">
                          {new Date(event.date).toLocaleDateString("vi-VN", {
                            day: "2-digit",
                            month: "2-digit",
                            year: "2-digit",
                            hour: "2-digit",
                            minute: "2-digit"
                          })}
                        </TableCell>
                        <TableCell className="text-xs font-semibold text-primary text-center">
                          <div className="flex gap-3 items-center justify-center">
                            <span className="flex items-center gap-1 text-stone-500 font-semibold">
                              <Heart className="h-3.5 w-3.5 text-rose-500" /> {event.interestedCount}
                            </span>
                            <span className="flex items-center gap-1 text-stone-500 font-semibold">
                              <Users className="h-3.5 w-3.5 text-primary" /> {event.attendingCount}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex gap-0 justify-end">
                            {hasPermission("ManageEvents", "update") && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleEdit(event)}
                                className="p-1 text-stone-500 hover:text-primary hover:bg-primary/5 h-8 w-8"
                              >
                                <Edit2 className="h-3.5 w-3.5" />
                              </Button>
                            )}
                            {hasPermission("ManageEvents", "delete") && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleDelete(event.id)}
                                className="p-1 text-rose-600 hover:text-rose-700 hover:bg-rose-50 h-8 w-8"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            )}
                          </div>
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
    </div>
  );
};
