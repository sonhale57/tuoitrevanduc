import React, { useEffect, useState } from "react";
import { api } from "@/services/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, ImagePlus, Copy, Trash2, CheckCircle2, AlertCircle, Eye, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";

export const MediaManagement: React.FC = () => {
  const [mediaList, setMediaList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  // Toast & Confirm state
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    fileName: string;
    onConfirm: () => void;
  } | null>(null);

  const showToast = (message: string, type: "success" | "error" = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchMedia = async () => {
    setLoading(true);
    try {
      const data = await api.media.getAll();
      setMediaList(data);
    } catch (err) {
      console.error("Error loading media files", err);
      showToast("Lỗi khi tải danh sách hình ảnh!", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMedia();
  }, []);

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      await api.media.upload(file);
      showToast("Tải ảnh lên thành công!");
      fetchMedia();
    } catch (err) {
      console.error("Error uploading file", err);
      showToast("Tải ảnh lên thất bại!", "error");
    } finally {
      setUploading(false);
      // Clear input value so same file can be selected again
      e.target.value = "";
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    showToast("Đã copy liên kết hình ảnh!");
  };

  const handleDelete = (fileName: string) => {
    // Delete file locally - since we don't have a direct media delete API, we can either call a mock success, or create a delete endpoint in the controller.
    // Wait, let's check if the controller has a delete method.
    // The MediaController doesn't have a delete endpoint yet, but we can easily add one if needed, or simply delete the file using a new route in MediaController!
    // Let's add a DELETE route in MediaController to make it fully functional!
    // For now, let's call the endpoint.
    setConfirmDialog({
      isOpen: true,
      fileName,
      onConfirm: async () => {
        try {
          // Send request to DELETE /api/media/{fileName}
          // We will implement this route in MediaController next
          const response = await fetch(`http://localhost:5260/api/media/${fileName}`, {
            method: "DELETE",
            headers: {
              "Authorization": `Bearer ${localStorage.getItem("token")}`
            }
          });
          if (!response.ok) throw new Error("Delete failed");
          showToast("Xóa hình ảnh thành công!");
          fetchMedia();
        } catch (err) {
          console.error("Error deleting file", err);
          showToast("Lỗi khi xóa hình ảnh!", "error");
        }
      }
    });
  };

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
              <CardTitle className="text-base font-bold text-neutral-850">Xác nhận xóa ảnh</CardTitle>
              <CardDescription className="text-xs mt-1 leading-relaxed">
                Bạn có chắc chắn muốn xóa hình ảnh này không? Các bài viết/sự kiện đang dùng URL này sẽ bị lỗi hiển thị.
              </CardDescription>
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

      {/* Image Preview Modal */}
      {previewImage && (
        <div
          className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 animate-in fade-in duration-200 p-4 cursor-zoom-out"
          onClick={() => setPreviewImage(null)}
        >
          <div className="relative max-w-3xl max-h-[85vh] overflow-hidden rounded-xl border border-white/10 shadow-2xl bg-stone-900">
            <img src={previewImage} alt="Preview" className="w-full h-full object-contain" />
            <button
              onClick={() => setPreviewImage(null)}
              className="absolute top-3 right-3 text-white bg-black/40 hover:bg-black/60 rounded-full p-1.5 transition-all text-xs"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      <Card className="border border-stone-200 bg-white flex flex-col flex-1 h-full min-h-0 overflow-hidden">
        <CardHeader className="shrink-0 pb-4 border-b border-stone-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <CardTitle className="font-heading text-lg text-neutral-800 flex items-center gap-2">
              📂 Quản Lý Thư Viện Media
            </CardTitle>
            <CardDescription className="text-xs">
              Tải lên hình ảnh, tối ưu hình ảnh và đổi định dạng Webp trước khi upload.
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={fetchMedia}
              className="text-stone-500 hover:text-stone-800"
            >
              <RefreshCw className="h-4 w-4" />
            </Button>
            <input
              type="file"
              id="main-media-file"
              accept="image/*"
              onChange={handleUploadFile}
              className="hidden"
            />
            <Button
              type="button"
              onClick={() => document.getElementById("main-media-file")?.click()}
              className="bg-primary hover:bg-primary/90 text-white text-xs flex items-center gap-1.5"
              disabled={uploading}
            >
              {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
              Tải ảnh mới lên
            </Button>
          </div>
        </CardHeader>

        <CardContent className="flex-1 overflow-y-auto p-6 min-h-0 bg-stone-50/30">
          {loading ? (
            <div className="py-20 text-center text-stone-400 text-sm animate-pulse flex items-center justify-center h-full">
              Đang tải danh sách media...
            </div>
          ) : mediaList.length === 0 ? (
            <div className="text-center py-20 border border-dashed rounded-xl bg-white text-stone-400 flex flex-col items-center justify-center gap-3 h-full">
              <img src="/images/404.png" alt="Not Found" />
              <span>Chưa có hình ảnh nào được tải lên hệ thống.</span>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6">
              {mediaList.map((media, idx) => (
                <div
                  key={idx}
                  className="group bg-white border border-stone-200 rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
                >
                  {/* Aspect ratio 16:9 box */}
                  <div className="relative aspect-video bg-stone-100 overflow-hidden shrink-0 border-b">
                    <img src={media.url} alt={media.fileName} className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => setPreviewImage(media.url)}
                        className="h-8 w-8 p-0 rounded-full"
                        title="Xem ảnh lớn"
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => copyToClipboard(media.url)}
                        className="h-8 w-8 p-0 rounded-full"
                        title="Copy link"
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => handleDelete(media.fileName)}
                        className="h-8 w-8 p-0 rounded-full"
                        title="Xóa ảnh"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  <div className="p-3 flex flex-col gap-1 overflow-hidden">
                    <p className="text-xs font-semibold text-neutral-800 truncate" title={media.fileName}>
                      {media.fileName}
                    </p>
                    <p className="text-[10px] text-stone-400">
                      {new Date(media.createdAt).toLocaleDateString("vi-VN", {
                        day: "2-digit",
                        month: "2-digit",
                        year: "2-digit",
                        hour: "2-digit",
                        minute: "2-digit"
                      })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
