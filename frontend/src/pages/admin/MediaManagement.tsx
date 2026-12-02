import React, { useEffect, useState } from "react";
import { api } from "@/services/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, ImagePlus, Copy, Trash2, AlertCircle, Eye, Folder } from "lucide-react";
import { cn } from "@/lib/utils";
import { Toast, type ToastMessage } from "@/components/ui/Toast";
import { AdminTabs } from "@/components/admin/AdminTabs";
import { useAuth } from "@/context/AuthContext";

export const MediaManagement: React.FC = () => {
  const { hasPermission } = useAuth();
  const canCreate = hasPermission("ManageMedia", "create");
  const canDelete = hasPermission("ManageMedia", "delete");

  const [mediaList, setMediaList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<string>("all");

  // Toast & Confirm state
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    folder: string;
    fileName: string;
    onConfirm: () => void;
  } | null>(null);

  const showToast = (message: string, type: "success" | "error" | "info" = "success") => {
    setToast({ id: Date.now().toString(), message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchMedia = async (folderType = activeTab) => {
    setLoading(true);
    try {
      const data = await api.media.getAll(folderType === "all" ? "" : folderType);
      setMediaList(data);
    } catch (err) {
      console.error("Error loading media files", err);
      showToast("Lỗi khi tải danh sách hình ảnh!", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMedia(activeTab);
  }, [activeTab]);

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      // Determine upload destination folder based on active tab
      const uploadDest = activeTab === "all" ? "general" : activeTab;
      await api.media.upload(file, uploadDest);
      showToast("Tải ảnh lên thành công!");
      fetchMedia(activeTab);
    } catch (err) {
      console.error("Error uploading file", err);
      showToast("Tải ảnh lên thất bại!", "error");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    showToast("Đã copy liên kết hình ảnh!");
  };

  const handleDelete = (folder: string, fileName: string) => {
    setConfirmDialog({
      isOpen: true,
      folder,
      fileName,
      onConfirm: async () => {
        try {
          await api.media.delete(folder, fileName);
          showToast("Xóa hình ảnh thành công!");
          fetchMedia(activeTab);
        } catch (err) {
          console.error("Error deleting file", err);
          showToast("Lỗi khi xóa hình ảnh!", "error");
        }
      }
    });
  };

  const getFolderBadgeStyle = (folder: string) => {
    switch (folder) {
      case "posts":
        return "bg-sky-100 text-sky-850 border-sky-200";
      case "community":
        return "bg-emerald-100 text-emerald-850 border-emerald-200";
      default:
        return "bg-stone-100 text-stone-700 border-stone-200";
    }
  };

  const getFolderLabel = (folder: string) => {
    switch (folder) {
      case "posts":
        return "Bài viết chính";
      case "community":
        return "Bài cộng đồng";
      default:
        return "Cấu hình / Khác";
    }
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden font-sans space-y-4">
      {/* Toast Notification */}
      <Toast toast={toast} onClose={() => setToast(null)} />

      {/* Confirm Dialog */}
      {confirmDialog?.isOpen && (
        <div className="fixed inset-0 !mt-0 bg-black/40 flex items-center justify-center z-50 animate-in fade-in duration-200 p-4">
          <Card className="w-full max-w-sm bg-white border border-stone-200 shadow-xl p-5 rounded-lg">
            <CardHeader className="p-0 pb-3">
              <CardTitle className="text-base font-bold text-neutral-800 flex items-center gap-2">
                <AlertCircle className="h-5 w-5 text-rose-500" /> Xác nhận xóa ảnh
              </CardTitle>
              <CardDescription className="text-xs mt-1">
                Bạn có chắc muốn xóa vĩnh viễn tệp <b>{confirmDialog.fileName}</b>? Hành động này không thể hoàn tác.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0 pt-4 flex justify-end gap-2">
              <Button size="sm" variant="outline" className="rounded-lg h-9 text-xs font-bold" onClick={() => setConfirmDialog(null)}>Hủy</Button>
              <Button size="sm" className="bg-rose-600 hover:bg-rose-700 text-white rounded-lg h-9 text-xs font-bold shadow-xs" onClick={() => {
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
          className="fixed inset-0 !mt-0 bg-black/70 flex items-center justify-center z-50 animate-in fade-in duration-200 p-4 cursor-zoom-out"
          onClick={() => setPreviewImage(null)}
        >
          <div className="relative max-w-3xl max-h-[85vh] overflow-hidden rounded-lg border border-white/10 shadow-2xl bg-stone-900">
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

      <Card className="border border-stone-200 bg-white flex flex-col flex-1 min-h-0 overflow-hidden shadow-xs rounded-lg">
        {/* Tab Buttons & Upload bar */}
        <div className="shrink-0 bg-stone-50/70 border-b border-stone-200 p-2.5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <AdminTabs
            tabs={[
              { id: "all", label: "Tất cả ảnh", count: mediaList.length },
              { id: "posts", label: "Ảnh bài viết chính" },
              { id: "community", label: "Ảnh Communicate Post" },
              { id: "general", label: "Ảnh hệ thống / khác" },
            ]}
            activeTab={activeTab}
            onChange={(tab) => setActiveTab(tab)}
          />

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => fetchMedia(activeTab)}
              disabled={loading}
              className="h-9 px-3 text-xs font-bold border-stone-300 text-stone-700 hover:bg-stone-100 rounded-lg flex items-center gap-1.5 shadow-xs shrink-0"
            >
              <Loader2 className={`h-3.5 w-3.5 ${loading ? "animate-spin text-emerald-600" : "text-stone-500"}`} />
              <span className="hidden sm:inline">Tải lại</span>
            </Button>
            {canCreate && (
              <>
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
                  className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg h-9 px-3.5 flex items-center gap-1.5 shadow-xs shrink-0"
                  disabled={uploading}
                >
                  {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
                  <span>Tải ảnh lên {activeTab !== "all" ? `(${getFolderLabel(activeTab)})` : ""}</span>
                </Button>
              </>
            )}
          </div>
        </div>

        <CardContent className="flex-1 overflow-y-auto p-4 min-h-0 bg-stone-50/20">
          {loading ? (
            <div className="py-20 text-center text-stone-400 text-sm animate-pulse flex items-center justify-center h-full">
              Đang tải danh sách media...
            </div>
          ) : mediaList.length === 0 ? (
            <div className="text-center py-20 border border-dashed rounded-lg bg-white text-stone-400 flex flex-col items-center justify-center gap-3 h-full">
              <Folder className="h-10 w-10 text-stone-300" />
              <span>Chưa có hình ảnh nào trong danh mục này.</span>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6">
              {mediaList.map((media, idx) => (
                <div
                  key={idx}
                  className="group bg-white border border-stone-200 rounded-lg overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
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
                      {canDelete && (
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => handleDelete(media.folder || "general", media.fileName)}
                          className="h-8 w-8 p-0 rounded-full"
                          title="Xóa ảnh"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                    {/* Source directory badge overlay */}
                    <div className={cn(
                      "absolute top-2 left-2 px-2 py-0.5 rounded text-[8px] font-bold uppercase tracking-wider border shadow-sm",
                      getFolderBadgeStyle(media.folder)
                    )}>
                      {getFolderLabel(media.folder)}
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
