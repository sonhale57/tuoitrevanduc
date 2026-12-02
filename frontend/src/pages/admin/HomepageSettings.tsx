import React, { useEffect, useState, useCallback } from "react";
import { api } from "@/services/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Image as ImageIcon,
  LayoutTemplate,
  PlayCircle,
  Plus,
  Trash2,
  Edit,
  Save,
  X,
  Eye,
  EyeOff,
  ExternalLink,
  ImageOff,
  Check,
  Play,
  Upload,
  ImagePlus,
  Loader2,
  LayoutGrid,
} from "lucide-react";

import { Toast, type ToastMessage } from "@/components/ui/Toast";
import { AdminTabs } from "@/components/admin/AdminTabs";
import { ConfirmModal } from "@/components/ui/ConfirmModal";

// ─── Utility: Extract YouTube video ID ────────────────────────────────────────
function extractYoutubeId(url: string): string | null {
  if (!url) return null;
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/v\/([a-zA-Z0-9_-]{11})/,
  ];
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return match[1];
  }
  return null;
}

// ─── Toast ────────────────────────────────────────────────────────────────────
function useToast() {
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const showToast = useCallback((message: string, type: "success" | "error" | "info" = "success") => {
    setToast({ id: Date.now().toString(), message, type });
    setTimeout(() => setToast(null), 4000);
  }, []);
  return { toast, setToast, showToast };
}

// ─── Image Selector Component ──────────────────────────────────────────────────
const ImageSelector: React.FC<{
  value: string;
  onChange: (url: string) => void;
  showToast: (msg: string, type?: "success" | "error") => void;
}> = ({ value, onChange, showToast }) => {
  const [uploading, setUploading] = useState(false);
  const [mediaList, setMediaList] = useState<any[]>([]);
  const [showPicker, setShowPicker] = useState(false);
  const [loadingMedia, setLoadingMedia] = useState(false);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const res = await api.media.upload(file);
      onChange(res.url);
      showToast("Tải ảnh lên thành công!");
    } catch (err) {
      showToast("Tải ảnh lên thất bại!", "error");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const openPicker = async () => {
    setShowPicker(true);
    setLoadingMedia(true);
    try {
      const data = await api.media.getAll();
      setMediaList(data);
    } catch (err) {
      showToast("Lỗi tải thư viện ảnh", "error");
    } finally {
      setLoadingMedia(false);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <Input
          placeholder="Nhập URL hoặc chọn ảnh..."
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="text-sm h-9 flex-1"
        />
        <div className="flex gap-1 shrink-0">
          <input
            type="file"
            id={`upload-img-${Math.random()}`}
            accept="image/*"
            onChange={handleUpload}
            className="hidden"
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={(e) => {
              const fileInput = e.currentTarget.previousElementSibling as HTMLInputElement;
              if (fileInput) fileInput.click();
            }}
            disabled={uploading}
          >
            {uploading ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Upload className="h-4 w-4 mr-1" />}
            Tải lên
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={openPicker}>
            <ImagePlus className="h-4 w-4 mr-1" />
            Media
          </Button>
        </div>
      </div>

      {showPicker && (
        <div className="fixed inset-0 !mt-0 bg-black/50 flex items-center justify-center z-[100] p-4" onClick={() => setShowPicker(false)}>
          <Card className="w-full max-w-3xl bg-white shadow-xl flex flex-col h-[80vh]" onClick={e => e.stopPropagation()}>
            <CardHeader className="border-b pb-3 flex flex-row items-center justify-between shrink-0">
              <CardTitle className="text-lg">Chọn ảnh từ thư viện</CardTitle>
              <Button variant="ghost" size="sm" onClick={() => setShowPicker(false)}><X className="h-4 w-4" /></Button>
            </CardHeader>
            <CardContent className="overflow-y-auto p-4 flex-1 bg-stone-50/50">
              {loadingMedia ? (
                <div className="py-10 text-center animate-pulse">Đang tải thư viện...</div>
              ) : mediaList.length === 0 ? (
                <div className="py-10 text-center text-stone-500">Thư viện trống</div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                  {mediaList.map((m, i) => (
                    <div
                      key={i}
                      className="aspect-square border rounded-lg cursor-pointer overflow-hidden hover:ring-2 hover:ring-primary shadow-sm bg-white"
                      onClick={() => { onChange(m.url); setShowPicker(false); }}
                    >
                      <img src={m.url} alt="media" className="w-full h-full object-cover" />
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};

// ─── HERO SECTION TAB ─────────────────────────────────────────────────────────
const HeroTab: React.FC<{ showToast: (msg: string, type?: "success" | "error") => void }> = ({ showToast }) => {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    title: "",
    subtitle: "",
    imageUrl: "",
    buttonText: "",
    buttonLink: "",
    isActive: true,
    displayOrder: 0,
  });

  const resetForm = () => setForm({ title: "", subtitle: "", imageUrl: "", buttonText: "", buttonLink: "", isActive: true, displayOrder: 0 });

  const load = async () => {
    try {
      const data = await api.heroSettings.getAll();
      setItems(data);
    } catch { showToast("Lỗi tải dữ liệu Hero", "error"); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const startEdit = (item: any) => {
    setEditingId(item.id);
    setForm({ title: item.title, subtitle: item.subtitle || "", imageUrl: item.imageUrl, buttonText: item.buttonText || "", buttonLink: item.buttonLink || "", isActive: item.isActive, displayOrder: item.displayOrder });
    setShowForm(true);
  };

  const handleSave = async () => {
    if (!form.title.trim() || !form.imageUrl.trim()) {
      showToast("Tiêu đề và URL ảnh không được trống!", "error");
      return;
    }
    try {
      if (editingId) {
        await api.heroSettings.update(editingId, form);
        showToast("Đã cập nhật slide Hero!");
      } else {
        await api.heroSettings.create(form);
        showToast("Đã thêm slide Hero mới!");
      }
      resetForm(); setEditingId(null); setShowForm(false);
      load();
    } catch { showToast("Lỗi lưu dữ liệu", "error"); }
  };

  const [deleteModal, setDeleteModal] = useState<{ isOpen: boolean; id: string; title: string; loading: boolean }>({
    isOpen: false,
    id: "",
    title: "",
    loading: false,
  });

  const handleDelete = (id: string, title?: string) => {
    setDeleteModal({ isOpen: true, id, title: title || "Slide Hero", loading: false });
  };

  const confirmDelete = async () => {
    setDeleteModal((prev) => ({ ...prev, loading: true }));
    try {
      await api.heroSettings.delete(deleteModal.id);
      showToast("Đã xóa slide!");
      setDeleteModal((prev) => ({ ...prev, isOpen: false, loading: false }));
      load();
    } catch {
      showToast("Lỗi xóa", "error");
      setDeleteModal((prev) => ({ ...prev, loading: false }));
    }
  };

  const toggleActive = async (item: any) => {
    try {
      await api.heroSettings.update(item.id, { ...item, isActive: !item.isActive });
      load();
    } catch { showToast("Lỗi cập nhật trạng thái", "error"); }
  };

  if (loading) return <div className="py-12 text-center text-stone-400 animate-pulse">Đang tải...</div>;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-stone-500">Quản lý các slide ảnh banner cho phần Hero của trang chủ.</p>
        {!showForm && (
          <Button onClick={() => { resetForm(); setEditingId(null); setShowForm(true); }} size="sm" className="bg-primary hover:bg-primary/90 text-white gap-1.5">
            <Plus className="h-4 w-4" /> Thêm slide
          </Button>
        )}
      </div>

      {/* Form */}
      {showForm && (
        <Card className="border border-primary/20 bg-primary/[0.02] shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-heading text-stone-800 flex items-center gap-1.5">
              <LayoutTemplate className="h-4 w-4 text-primary" />
              {editingId ? "Chỉnh sửa slide Hero" : "Thêm slide Hero mới"}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-stone-600">Tiêu đề slide *</Label>
                <Input placeholder="VD: Chào mừng đến với Tuổi trẻ Vạn Đức" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="text-sm h-9" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-stone-600">Phụ đề</Label>
                <Input placeholder="Dòng mô tả ngắn bên dưới tiêu đề" value={form.subtitle} onChange={(e) => setForm({ ...form, subtitle: e.target.value })} className="text-sm h-9" />
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-semibold text-stone-600">URL ảnh banner *</Label>
                <span className="text-[11px] text-stone-400">Kích thước khuyên dùng: 1920x1080 (Tỷ lệ 16:9) để ảnh không bị cắt.</span>
              </div>
              <ImageSelector
                value={form.imageUrl}
                onChange={(url) => setForm({ ...form, imageUrl: url })}
                showToast={showToast}
              />
              {form.imageUrl && (
                <div className="mt-2 rounded-lg overflow-hidden border border-stone-200 aspect-video max-h-40 bg-stone-50">
                  <img src={form.imageUrl} alt="preview" className="w-full h-full object-cover" onError={(e) => { (e.target as HTMLImageElement).src = ""; }} />
                </div>
              )}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-stone-600">Nút CTA – Tên nút</Label>
                <Input placeholder="VD: Xem thêm" value={form.buttonText} onChange={(e) => setForm({ ...form, buttonText: e.target.value })} className="text-sm h-9" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-stone-600">Nút CTA – Liên kết</Label>
                <Input placeholder="/events hoặc URL đầy đủ" value={form.buttonLink} onChange={(e) => setForm({ ...form, buttonLink: e.target.value })} className="text-sm h-9" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-stone-600">Thứ tự hiển thị</Label>
                <Input type="number" min={0} value={form.displayOrder} onChange={(e) => setForm({ ...form, displayOrder: parseInt(e.target.value) || 0 })} className="text-sm h-9" />
              </div>
              <div className="flex items-end pb-0.5 gap-3">
                <label className="flex items-center gap-2 cursor-pointer">
                  <div className={`w-10 h-5 rounded-full transition-colors ${form.isActive ? "bg-primary" : "bg-stone-300"} relative`} onClick={() => setForm({ ...form, isActive: !form.isActive })}>
                    <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-all ${form.isActive ? "left-5" : "left-0.5"}`} />
                  </div>
                  <span className="text-xs font-semibold text-stone-600">{form.isActive ? "Đang hiển thị" : "Đã ẩn"}</span>
                </label>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-stone-100">
              <Button variant="ghost" size="sm" onClick={() => { setShowForm(false); resetForm(); setEditingId(null); }}>
                <X className="h-4 w-4 mr-1" /> Hủy
              </Button>
              <Button size="sm" className="bg-primary text-white hover:bg-primary/90" onClick={handleSave}>
                <Save className="h-4 w-4 mr-1" /> Lưu slide
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Items List */}
      {items.length === 0 ? (
        <div className="border-2 border-dashed border-stone-200 rounded-lg py-14 text-center bg-stone-50">
          <ImageIcon className="h-10 w-10 mx-auto text-stone-300 mb-3" />
          <p className="text-stone-400 text-sm">Chưa có slide Hero nào. Bấm "Thêm slide" để bắt đầu.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <div key={item.id} className={`flex gap-4 items-center p-3 border rounded-lg transition-all ${item.isActive ? "bg-white border-stone-200" : "bg-stone-50 border-stone-200 opacity-60"}`}>
              <div className="w-28 h-16 rounded-lg overflow-hidden bg-stone-100 flex-shrink-0 border border-stone-200">
                {item.imageUrl ? (
                  <img src={item.imageUrl} alt={item.title} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center"><ImageOff className="h-5 w-5 text-stone-300" /></div>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                  <span className="font-semibold text-sm text-stone-800 truncate">{item.title}</span>
                  {!item.isActive && <span className="px-1.5 py-0.5 text-[9px] font-bold bg-stone-100 text-stone-400 rounded">ẨN</span>}
                </div>
                {item.subtitle && <p className="text-xs text-stone-500 truncate">{item.subtitle}</p>}
                {item.buttonText && (
                  <span className="text-[10px] text-primary font-semibold border border-primary/20 bg-primary/5 px-2 py-0.5 rounded mt-1 inline-block">
                    → {item.buttonText}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1 flex-shrink-0">
                <Button variant="ghost" size="sm" onClick={() => toggleActive(item)} title={item.isActive ? "Ẩn slide" : "Hiện slide"} className="h-8 w-8 p-0 text-stone-400 hover:text-stone-700">
                  {item.isActive ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                </Button>
                <Button variant="ghost" size="sm" onClick={() => startEdit(item)} className="h-8 w-8 p-0 text-stone-400 hover:text-primary">
                  <Edit className="h-3.5 w-3.5" />
                </Button>
                <Button variant="ghost" size="sm" onClick={() => handleDelete(item.id, item.title)} className="h-8 w-8 p-0 text-stone-400 hover:text-red-500">
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmModal
        isOpen={deleteModal.isOpen}
        onClose={() => setDeleteModal((prev) => ({ ...prev, isOpen: false }))}
        onConfirm={confirmDelete}
        title="Xác nhận xóa slide"
        description="Bạn có chắc chắn muốn xóa slide Hero này khỏi trang chủ?"
        itemName={deleteModal.title}
        confirmText="Xác Nhận Xóa"
        cancelText="Hủy Bỏ"
        loading={deleteModal.loading}
        variant="destructive"
      />
    </div>
  );
};

// ─── GALLERY TAB ──────────────────────────────────────────────────────────────
const GalleryTab: React.FC<{ showToast: (msg: string, type?: "success" | "error") => void }> = ({ showToast }) => {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: "", imageUrl: "", description: "", displayOrder: 0, isActive: true });

  const resetForm = () => setForm({ title: "", imageUrl: "", description: "", displayOrder: 0, isActive: true });

  const load = async () => {
    try { const data = await api.galleryImages.getAll(); setItems(data); }
    catch { showToast("Lỗi tải Gallery", "error"); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const startEdit = (item: any) => {
    setEditingId(item.id);
    setForm({ title: item.title, imageUrl: item.imageUrl, description: item.description || "", displayOrder: item.displayOrder, isActive: item.isActive });
    setShowForm(true);
  };

  const handleSave = async () => {
    if (!form.imageUrl.trim()) { showToast("URL ảnh không được trống!", "error"); return; }
    try {
      if (editingId) { await api.galleryImages.update(editingId, form); showToast("Đã cập nhật ảnh Gallery!"); }
      else { await api.galleryImages.create(form); showToast("Đã thêm ảnh mới vào Gallery!"); }
      resetForm(); setEditingId(null); setShowForm(false); load();
    } catch { showToast("Lỗi lưu dữ liệu", "error"); }
  };

  const [deleteModal, setDeleteModal] = useState<{ isOpen: boolean; id: string; title: string; loading: boolean }>({
    isOpen: false,
    id: "",
    title: "",
    loading: false,
  });

  const handleDelete = (id: string, title?: string) => {
    setDeleteModal({ isOpen: true, id, title: title || "Ảnh Gallery", loading: false });
  };

  const confirmDelete = async () => {
    setDeleteModal((prev) => ({ ...prev, loading: true }));
    try {
      await api.galleryImages.delete(deleteModal.id);
      showToast("Đã xóa ảnh!");
      setDeleteModal((prev) => ({ ...prev, isOpen: false, loading: false }));
      load();
    } catch {
      showToast("Lỗi xóa", "error");
      setDeleteModal((prev) => ({ ...prev, loading: false }));
    }
  };

  if (loading) return <div className="py-12 text-center text-stone-400 animate-pulse">Đang tải...</div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-stone-500">Quản lý bộ ảnh Gallery hiển thị trên trang chủ.</p>
        {!showForm && (
          <Button onClick={() => { resetForm(); setEditingId(null); setShowForm(true); }} size="sm" className="bg-primary hover:bg-primary/90 text-white gap-1.5">
            <Plus className="h-4 w-4" /> Thêm ảnh
          </Button>
        )}
      </div>

      {/* Form */}
      {showForm && (
        <Card className="border border-primary/20 bg-primary/[0.02] shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-heading text-stone-800 flex items-center gap-1.5">
              <ImageIcon className="h-4 w-4 text-primary" />
              {editingId ? "Chỉnh sửa ảnh Gallery" : "Thêm ảnh Gallery mới"}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-stone-600">URL ảnh *</Label>
                  <ImageSelector
                    value={form.imageUrl}
                    onChange={(url) => setForm({ ...form, imageUrl: url })}
                    showToast={showToast}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-stone-600">Tiêu đề ảnh</Label>
                  <Input placeholder="Tên hoặc mô tả ngắn" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="text-sm h-9" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-stone-600">Mô tả (tùy chọn)</Label>
                  <Input placeholder="Caption hay mô tả ảnh" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="text-sm h-9" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-stone-600">Thứ tự</Label>
                    <Input type="number" min={0} value={form.displayOrder} onChange={(e) => setForm({ ...form, displayOrder: parseInt(e.target.value) || 0 })} className="text-sm h-9" />
                  </div>
                  <div className="flex items-end pb-0.5">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <div className={`w-10 h-5 rounded-full transition-colors ${form.isActive ? "bg-primary" : "bg-stone-300"} relative`} onClick={() => setForm({ ...form, isActive: !form.isActive })}>
                        <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-all ${form.isActive ? "left-5" : "left-0.5"}`} />
                      </div>
                      <span className="text-xs font-semibold text-stone-600">{form.isActive ? "Hiển thị" : "Ẩn"}</span>
                    </label>
                  </div>
                </div>
              </div>
              <div className="rounded-lg overflow-hidden border border-stone-200 bg-stone-50 aspect-square flex items-center justify-center">
                {form.imageUrl ? (
                  <img src={form.imageUrl} alt="preview" className="w-full h-full object-cover" />
                ) : (
                  <div className="text-center p-4">
                    <ImageOff className="h-8 w-8 mx-auto text-stone-300 mb-2" />
                    <p className="text-xs text-stone-400">Nhập URL để xem trước</p>
                  </div>
                )}
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-stone-100">
              <Button variant="ghost" size="sm" onClick={() => { setShowForm(false); resetForm(); setEditingId(null); }}>
                <X className="h-4 w-4 mr-1" /> Hủy
              </Button>
              <Button size="sm" className="bg-primary text-white hover:bg-primary/90" onClick={handleSave}>
                <Save className="h-4 w-4 mr-1" /> Lưu ảnh
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Gallery Grid */}
      {items.length === 0 ? (
        <div className="border-2 border-dashed border-stone-200 rounded-lg py-14 text-center bg-stone-50">
          <ImageIcon className="h-10 w-10 mx-auto text-stone-300 mb-3" />
          <p className="text-stone-400 text-sm">Gallery trống. Bấm "Thêm ảnh" để bắt đầu.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {items.map((item) => (
            <div key={item.id} className={`group relative rounded-lg overflow-hidden border border-stone-200 bg-stone-50 aspect-square ${!item.isActive && "opacity-50"}`}>
              {item.imageUrl ? (
                <img src={item.imageUrl} alt={item.title} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center"><ImageOff className="h-8 w-8 text-stone-300" /></div>
              )}
              {/* Overlay on hover */}
              <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-2">
                {item.title && <p className="text-white text-xs font-semibold text-center px-2 truncate w-full text-center">{item.title}</p>}
                <div className="flex gap-1">
                  <Button variant="ghost" size="sm" onClick={() => startEdit(item)} className="h-7 w-7 p-0 bg-white/20 hover:bg-white/40 text-white">
                    <Edit className="h-3 w-3" />
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => handleDelete(item.id, item.title)} className="h-7 w-7 p-0 bg-white/20 hover:bg-red-500/80 text-white">
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </div>
              {!item.isActive && (
                <div className="absolute top-1 right-1 bg-stone-700/70 text-white text-[9px] font-bold px-1.5 py-0.5 rounded">ẨN</div>
              )}
            </div>
          ))}
        </div>
      )}

      <ConfirmModal
        isOpen={deleteModal.isOpen}
        onClose={() => setDeleteModal((prev) => ({ ...prev, isOpen: false }))}
        onConfirm={confirmDelete}
        title="Xác nhận xóa ảnh Gallery"
        description="Bạn có chắc chắn muốn xóa ảnh này khỏi Gallery trang chủ?"
        itemName={deleteModal.title}
        confirmText="Xác Nhận Xóa"
        cancelText="Hủy Bỏ"
        loading={deleteModal.loading}
        variant="destructive"
      />
    </div>
  );
};

// ─── VIDEO PLAYLIST TAB ───────────────────────────────────────────────────────
const VideoTab: React.FC<{ showToast: (msg: string, type?: "success" | "error") => void }> = ({ showToast }) => {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: "", youtubeUrl: "", description: "", displayOrder: 0, isActive: true });
  const [previewVideoId, setPreviewVideoId] = useState<string | null>(null);

  const resetForm = () => { setForm({ title: "", youtubeUrl: "", description: "", displayOrder: 0, isActive: true }); setPreviewVideoId(null); };

  const load = async () => {
    try { const data = await api.videoPlaylists.getAll(); setItems(data); }
    catch { showToast("Lỗi tải Playlist", "error"); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleUrlChange = (url: string) => {
    setForm({ ...form, youtubeUrl: url });
    setPreviewVideoId(extractYoutubeId(url));
  };

  const startEdit = (item: any) => {
    setEditingId(item.id);
    setForm({ title: item.title, youtubeUrl: item.youtubeUrl, description: item.description || "", displayOrder: item.displayOrder, isActive: item.isActive });
    setPreviewVideoId(extractYoutubeId(item.youtubeUrl));
    setShowForm(true);
  };

  const handleSave = async () => {
    if (!form.youtubeUrl.trim()) { showToast("Link YouTube không được trống!", "error"); return; }
    if (!extractYoutubeId(form.youtubeUrl)) { showToast("Link YouTube không hợp lệ!", "error"); return; }
    try {
      if (editingId) { await api.videoPlaylists.update(editingId, form); showToast("Đã cập nhật video!"); }
      else { await api.videoPlaylists.create(form); showToast("Đã thêm video mới!"); }
      resetForm(); setEditingId(null); setShowForm(false); load();
    } catch { showToast("Lỗi lưu dữ liệu", "error"); }
  };

  const [deleteModal, setDeleteModal] = useState<{ isOpen: boolean; id: string; title: string; loading: boolean }>({
    isOpen: false,
    id: "",
    title: "",
    loading: false,
  });

  const handleDelete = (id: string, title?: string) => {
    setDeleteModal({ isOpen: true, id, title: title || "Video Playlist", loading: false });
  };

  const confirmDelete = async () => {
    setDeleteModal((prev) => ({ ...prev, loading: true }));
    try {
      await api.videoPlaylists.delete(deleteModal.id);
      showToast("Đã xóa video!");
      setDeleteModal((prev) => ({ ...prev, isOpen: false, loading: false }));
      load();
    } catch {
      showToast("Lỗi xóa", "error");
      setDeleteModal((prev) => ({ ...prev, loading: false }));
    }
  };

  const toggleActive = async (item: any) => {
    try { await api.videoPlaylists.update(item.id, { ...item, isActive: !item.isActive }); load(); }
    catch { showToast("Lỗi cập nhật", "error"); }
  };

  if (loading) return <div className="py-12 text-center text-stone-400 animate-pulse">Đang tải...</div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-stone-500">Quản lý danh sách video YouTube hiển thị trên trang chủ.</p>
        {!showForm && (
          <Button onClick={() => { resetForm(); setEditingId(null); setShowForm(true); }} size="sm" className="bg-primary hover:bg-primary/90 text-white gap-1.5">
            <Plus className="h-4 w-4" /> Thêm video
          </Button>
        )}
      </div>

      {/* Form */}
      {showForm && (
        <Card className="border border-primary/20 bg-primary/[0.02] shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-heading text-stone-800 flex items-center gap-1.5">
              <Play className="h-4 w-4 text-red-500" />
              {editingId ? "Chỉnh sửa video" : "Thêm video YouTube mới"}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-stone-600">Link YouTube *</Label>
                  <Input
                    placeholder="https://youtube.com/watch?v=... hoặc youtu.be/..."
                    value={form.youtubeUrl}
                    onChange={(e) => handleUrlChange(e.target.value)}
                    className="text-sm h-9"
                  />
                  {form.youtubeUrl && !previewVideoId && (
                    <p className="text-xs text-red-500">⚠ Link không hợp lệ, không tìm thấy video ID</p>
                  )}
                  {previewVideoId && (
                    <p className="text-xs text-green-600 flex items-center gap-1"><Check className="h-3 w-3" /> Video ID: <code className="bg-stone-100 px-1 rounded">{previewVideoId}</code></p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-stone-600">Tiêu đề video</Label>
                  <Input placeholder="Tên bài giảng, sự kiện..." value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="text-sm h-9" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-stone-600">Mô tả ngắn</Label>
                  <Input placeholder="Giới thiệu về video này" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="text-sm h-9" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-stone-600">Thứ tự</Label>
                    <Input type="number" min={0} value={form.displayOrder} onChange={(e) => setForm({ ...form, displayOrder: parseInt(e.target.value) || 0 })} className="text-sm h-9" />
                  </div>
                  <div className="flex items-end pb-0.5">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <div className={`w-10 h-5 rounded-full transition-colors ${form.isActive ? "bg-primary" : "bg-stone-300"} relative`} onClick={() => setForm({ ...form, isActive: !form.isActive })}>
                        <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-all ${form.isActive ? "left-5" : "left-0.5"}`} />
                      </div>
                      <span className="text-xs font-semibold text-stone-600">{form.isActive ? "Hiển thị" : "Ẩn"}</span>
                    </label>
                  </div>
                </div>
              </div>

              {/* YouTube Preview */}
              <div className="rounded-lg overflow-hidden border border-stone-200 bg-stone-50 aspect-video flex items-center justify-center">
                {previewVideoId ? (
                  <img
                    src={`https://img.youtube.com/vi/${previewVideoId}/hqdefault.jpg`}
                    alt="YouTube thumbnail"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="text-center p-4">
                    <Play className="h-8 w-8 mx-auto text-stone-300 mb-2" />
                    <p className="text-xs text-stone-400">Nhập link YouTube để xem thumbnail</p>
                  </div>
                )}
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-stone-100">
              <Button variant="ghost" size="sm" onClick={() => { setShowForm(false); resetForm(); setEditingId(null); }}>
                <X className="h-4 w-4 mr-1" /> Hủy
              </Button>
              <Button size="sm" className="bg-primary text-white hover:bg-primary/90" onClick={handleSave}>
                <Save className="h-4 w-4 mr-1" /> Lưu video
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Video List */}
      {items.length === 0 ? (
        <div className="border-2 border-dashed border-stone-200 rounded-lg py-14 text-center bg-stone-50">
          <PlayCircle className="h-10 w-10 mx-auto text-stone-300 mb-3" />
          <p className="text-stone-400 text-sm">Playlist trống. Bấm "Thêm video" để bắt đầu.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item, idx) => {
            const videoId = extractYoutubeId(item.youtubeUrl);
            return (
              <div key={item.id} className={`flex gap-3 items-center p-3 border rounded-lg transition-all ${item.isActive ? "bg-white border-stone-200" : "bg-stone-50 border-stone-200 opacity-60"}`}>
                {/* Thumbnail */}
                <div className="w-28 h-16 rounded-lg overflow-hidden bg-stone-100 flex-shrink-0 relative border border-stone-200">
                  {videoId ? (
                    <>
                      <img src={`https://img.youtube.com/vi/${videoId}/hqdefault.jpg`} alt={item.title} className="w-full h-full object-cover" />
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="bg-red-600/80 rounded-full p-1">
                          <PlayCircle className="h-4 w-4 text-white" />
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="w-full h-full flex items-center justify-center"><Play className="h-6 w-6 text-stone-300" /></div>
                  )}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className="text-[10px] text-stone-400 font-bold">#{idx + 1}</span>
                    <span className="font-semibold text-sm text-stone-800 truncate">{item.title || "Chưa có tiêu đề"}</span>
                    {!item.isActive && <span className="px-1.5 py-0.5 text-[9px] font-bold bg-stone-100 text-stone-400 rounded">ẨN</span>}
                  </div>
                  {item.description && <p className="text-xs text-stone-500 truncate">{item.description}</p>}
                  <a href={item.youtubeUrl} target="_blank" rel="noopener noreferrer" className="text-[10px] text-red-500 hover:underline flex items-center gap-0.5 mt-0.5 w-fit">
                    <ExternalLink className="h-2.5 w-2.5" /> Xem trên YouTube
                  </a>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-1 flex-shrink-0">
                  <Button variant="ghost" size="sm" onClick={() => toggleActive(item)} className="h-8 w-8 p-0 text-stone-400 hover:text-stone-700">
                    {item.isActive ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => startEdit(item)} className="h-8 w-8 p-0 text-stone-400 hover:text-primary">
                    <Edit className="h-3.5 w-3.5" />
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => handleDelete(item.id, item.title)} className="h-8 w-8 p-0 text-stone-400 hover:text-red-500">
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmModal
        isOpen={deleteModal.isOpen}
        onClose={() => setDeleteModal((prev) => ({ ...prev, isOpen: false }))}
        onConfirm={confirmDelete}
        title="Xác nhận xóa video"
        description="Bạn có chắc chắn muốn xóa video này khỏi Playlist trang chủ?"
        itemName={deleteModal.title}
        confirmText="Xác Nhận Xóa"
        cancelText="Hủy Bỏ"
        loading={deleteModal.loading}
        variant="destructive"
      />
    </div>
  );
};

// ─── CATEGORY BLOCKS TAB ───────────────────────────────────────────────────────
const CategoryBlocksTab: React.FC<{ showToast: (msg: string, type?: "success" | "error") => void }> = ({ showToast }) => {
  const [blocks, setBlocks] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ categoryId: "", template: "grid", displayOrder: 0, isActive: true });

  const resetForm = () => setForm({ categoryId: "", template: "grid", displayOrder: 0, isActive: true });

  const load = async () => {
    try {
      const [catsData, settingsData] = await Promise.all([
        api.categories.getAll(),
        api.systemSettings.getAll()
      ]);
      setCategories(catsData);
      if (settingsData["HomepageCategoryBlocks"]) {
        setBlocks(JSON.parse(settingsData["HomepageCategoryBlocks"]));
      } else {
        setBlocks([]);
      }
    } catch (e) {
      showToast("Lỗi tải cấu hình danh mục", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const saveBlocks = async (newBlocks: any[]) => {
    try {
      await api.systemSettings.update({ HomepageCategoryBlocks: JSON.stringify(newBlocks) });
      setBlocks(newBlocks);
      load();
    } catch (e) {
      showToast("Lỗi lưu cấu hình", "error");
      throw e;
    }
  };

  const handleSave = async () => {
    if (!form.categoryId) {
      showToast("Vui lòng chọn danh mục!", "error");
      return;
    }
    const cat = categories.find(c => c.id === form.categoryId);
    const newBlock = {
      id: editingId || Math.random().toString(36).substr(2, 9),
      categoryId: form.categoryId,
      categoryName: cat ? cat.name : "Danh mục",
      template: form.template,
      displayOrder: form.displayOrder,
      isActive: form.isActive
    };

    let newBlocks;
    if (editingId) {
      newBlocks = blocks.map(b => b.id === editingId ? newBlock : b);
      showToast("Đã cập nhật block!");
    } else {
      newBlocks = [...blocks, newBlock];
      showToast("Đã thêm block mới!");
    }
    await saveBlocks(newBlocks);
    resetForm();
    setEditingId(null);
    setShowForm(false);
  };

  const startEdit = (block: any) => {
    setEditingId(block.id);
    setForm({ categoryId: block.categoryId, template: block.template, displayOrder: block.displayOrder, isActive: block.isActive });
    setShowForm(true);
  };

  const [deleteModal, setDeleteModal] = useState<{ isOpen: boolean; id: string; title: string; loading: boolean }>({
    isOpen: false,
    id: "",
    title: "",
    loading: false,
  });

  const handleDelete = (id: string, title?: string) => {
    setDeleteModal({ isOpen: true, id, title: title || "Block Danh Mục", loading: false });
  };

  const confirmDelete = async () => {
    setDeleteModal((prev) => ({ ...prev, loading: true }));
    try {
      const newBlocks = blocks.filter(b => b.id !== deleteModal.id);
      await saveBlocks(newBlocks);
      showToast("Đã xóa block!");
      setDeleteModal((prev) => ({ ...prev, isOpen: false, loading: false }));
    } catch {
      showToast("Lỗi xóa", "error");
      setDeleteModal((prev) => ({ ...prev, loading: false }));
    }
  };

  const toggleActive = async (block: any) => {
    const newBlocks = blocks.map(b => b.id === block.id ? { ...b, isActive: !b.isActive } : b);
    await saveBlocks(newBlocks);
  };

  if (loading) return <div className="py-12 text-center text-stone-400 animate-pulse">Đang tải...</div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-stone-500">Cấu hình các danh mục bài viết nổi bật trên trang chủ và mẫu hiển thị.</p>
        {!showForm && (
          <Button onClick={() => { resetForm(); setEditingId(null); setShowForm(true); }} size="sm" className="bg-primary hover:bg-primary/90 text-white gap-1.5">
            <Plus className="h-4 w-4" /> Thêm Danh mục
          </Button>
        )}
      </div>

      {showForm && (
        <Card className="border border-primary/20 bg-primary/[0.02] shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-heading text-stone-800 flex items-center gap-1.5">
              <LayoutGrid className="h-4 w-4 text-primary" />
              {editingId ? "Sửa Block Danh mục" : "Thêm Block Danh mục mới"}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-stone-600">Chọn Danh mục *</Label>
                <select
                  value={form.categoryId}
                  onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                  className="w-full text-sm h-9 px-3 rounded-md border border-input bg-transparent"
                >
                  <option value="">-- Chọn danh mục --</option>
                  {categories.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-stone-600">Mẫu Giao diện (Template)</Label>
                <select
                  value={form.template}
                  onChange={(e) => setForm({ ...form, template: e.target.value })}
                  className="w-full text-sm h-9 px-3 rounded-md border border-input bg-transparent"
                >
                  <option value="grid">Grid (Lưới cơ bản)</option>
                  <option value="card">Card (Thẻ lớn nổi bật)</option>
                  <option value="carousel">Carousel (Trượt ngang)</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-stone-600">Thứ tự hiển thị</Label>
                <Input type="number" min={0} value={form.displayOrder} onChange={(e) => setForm({ ...form, displayOrder: parseInt(e.target.value) || 0 })} className="text-sm h-9" />
              </div>
              <div className="flex items-end pb-0.5">
                <label className="flex items-center gap-2 cursor-pointer" onClick={(e) => { e.preventDefault(); setForm({ ...form, isActive: !form.isActive }); }}>
                  <div className={`w-10 h-5 rounded-full transition-colors ${form.isActive ? "bg-primary" : "bg-stone-300"} relative`}>
                    <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-all ${form.isActive ? "left-5" : "left-0.5"}`} />
                  </div>
                  <span className="text-xs font-semibold text-stone-600">{form.isActive ? "Hiển thị" : "Ẩn"}</span>
                </label>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-stone-100">
              <Button variant="ghost" size="sm" onClick={() => { setShowForm(false); resetForm(); setEditingId(null); }}>
                <X className="h-4 w-4 mr-1" /> Hủy
              </Button>
              <Button size="sm" className="bg-primary text-white hover:bg-primary/90" onClick={handleSave}>
                <Save className="h-4 w-4 mr-1" /> Lưu Block
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {blocks.length === 0 ? (
        <div className="border-2 border-dashed border-stone-200 rounded-lg py-14 text-center bg-stone-50">
          <LayoutGrid className="h-10 w-10 mx-auto text-stone-300 mb-3" />
          <p className="text-stone-400 text-sm">Chưa cấu hình danh mục bài viết nào. Bấm "Thêm Danh mục" để cấu hình.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {blocks.sort((a, b) => a.displayOrder - b.displayOrder).map((block) => (
            <div key={block.id} className={`flex gap-4 items-center p-3 border rounded-lg transition-all ${block.isActive ? "bg-white border-stone-200" : "bg-stone-50 border-stone-200 opacity-60"}`}>
              <div className="w-16 h-16 rounded-lg bg-stone-100 flex items-center justify-center border border-stone-200">
                <LayoutGrid className="h-6 w-6 text-stone-400" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                  <span className="font-semibold text-sm text-stone-800 truncate">{block.categoryName}</span>
                  {!block.isActive && <span className="px-1.5 py-0.5 text-[9px] font-bold bg-stone-100 text-stone-400 rounded">ẨN</span>}
                </div>
                <p className="text-xs text-stone-500">Mẫu hiển thị: <span className="font-semibold capitalize text-primary">{block.template}</span></p>
                <p className="text-[10px] text-stone-400 mt-1">Thứ tự: {block.displayOrder}</p>
              </div>
              <div className="flex items-center gap-1 flex-shrink-0">
                <Button variant="ghost" size="sm" onClick={() => toggleActive(block)} className="h-8 w-8 p-0 text-stone-400 hover:text-stone-700">
                  {block.isActive ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                </Button>
                <Button variant="ghost" size="sm" onClick={() => startEdit(block)} className="h-8 w-8 p-0 text-stone-400 hover:text-primary">
                  <Edit className="h-3.5 w-3.5" />
                </Button>
                <Button variant="ghost" size="sm" onClick={() => handleDelete(block.id, block.categoryName)} className="h-8 w-8 p-0 text-stone-400 hover:text-red-500">
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmModal
        isOpen={deleteModal.isOpen}
        onClose={() => setDeleteModal((prev) => ({ ...prev, isOpen: false }))}
        onConfirm={confirmDelete}
        title="Xác nhận xóa block danh mục"
        description="Bạn có chắc chắn muốn xóa block danh mục bài viết này khỏi trang chủ?"
        itemName={deleteModal.title}
        confirmText="Xác Nhận Xóa"
        cancelText="Hủy Bỏ"
        loading={deleteModal.loading}
        variant="destructive"
      />
    </div>
  );
};

// ─── MAIN PAGE ─────────────────────────────────────────────────────────────────
type TabKey = "hero" | "gallery" | "videos" | "categories";

export const HomepageSettings: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabKey>("hero");
  const { toast, setToast, showToast } = useToast();

  const tabs = [
    { id: "hero", label: "Hero Section", icon: LayoutTemplate },
    { id: "gallery", label: "Gallery Ảnh", icon: ImageIcon },
    { id: "videos", label: "Playlist Video", icon: PlayCircle },
    { id: "categories", label: "Danh mục Nổi bật", icon: LayoutGrid },
  ];

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden font-sans">
      {/* Toast */}
      <Toast toast={toast} onClose={() => setToast(null)} />

      <Card className="border border-stone-200 bg-white flex flex-col flex-1 min-h-0 overflow-hidden shadow-xs rounded-lg">
        {/* Tabs Navigation */}
        <div className="bg-stone-50/70 border-b border-stone-200 p-2.5 shrink-0 flex items-center">
          <AdminTabs
            tabs={tabs}
            activeTab={activeTab}
            onChange={(tab) => setActiveTab(tab as TabKey)}
          />
        </div>

        {/* Tab Content – scrollable */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 min-h-0">
          {activeTab === "hero" && <HeroTab showToast={showToast} />}
          {activeTab === "gallery" && <GalleryTab showToast={showToast} />}
          {activeTab === "videos" && <VideoTab showToast={showToast} />}
          {activeTab === "categories" && <CategoryBlocksTab showToast={showToast} />}
        </div>
      </Card>
    </div>
  );
};
