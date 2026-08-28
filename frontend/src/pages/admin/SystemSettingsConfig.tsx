import React, { useState, useEffect } from "react";
import { api } from "@/services/api";
import { Save, Loader2, Layout, Image as ImageIcon, MessageSquare, Plus, Trash2, Settings2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RichTextEditor } from "@/components/RichTextEditor";
import { Toast, type ToastMessage } from "@/components/ui/Toast";

export const SystemSettingsConfig: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = (message: string, type: "success" | "error" | "info" = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  // Menu Links state
  const [menuLinks, setMenuLinks] = useState<{ label: string; path: string }[]>([]);

  // Additional Ads state
  const [additionalAds, setAdditionalAds] = useState<{ imageUrl: string; linkUrl: string }[]>([]);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const data = await api.systemSettings.getAll();
      setSettings(data);
      if (data["MenuLinks"]) {
        setMenuLinks(JSON.parse(data["MenuLinks"]));
      } else {
        // Default
        setMenuLinks([
          { label: "Trang chủ", path: "/" },
          { label: "Sự kiện & Khóa tu", path: "/events" }
        ]);
      }
      if (data["HomepageAdImagesJson"]) {
        setAdditionalAds(JSON.parse(data["HomepageAdImagesJson"]));
      } else {
        setAdditionalAds([]);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (key: string, value: string) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  const addMenuLink = () => {
    setMenuLinks([...menuLinks, { label: "Menu mới", path: "/" }]);
  };

  const updateMenuLink = (index: number, field: "label" | "path", value: string) => {
    const newLinks = [...menuLinks];
    newLinks[index][field] = value;
    setMenuLinks(newLinks);
  };

  const removeMenuLink = (index: number) => {
    setMenuLinks(menuLinks.filter((_, i) => i !== index));
  };

  const addAdItem = () => {
    setAdditionalAds([...additionalAds, { imageUrl: "", linkUrl: "" }]);
  };

  const updateAdItem = (index: number, field: "imageUrl" | "linkUrl", value: string) => {
    const updated = [...additionalAds];
    updated[index][field] = value;
    setAdditionalAds(updated);
  };

  const removeAdItem = (index: number) => {
    setAdditionalAds(additionalAds.filter((_, i) => i !== index));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = {
        ...settings,
        MenuLinks: JSON.stringify(menuLinks),
        HomepageAdImagesJson: JSON.stringify(additionalAds)
      };
      await api.systemSettings.update(payload);
      showToast("Cập nhật cấu hình hệ thống thành công!");
    } catch (e) {
      console.error(e);
      showToast("Có lỗi xảy ra khi cập nhật cấu hình!", "error");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="flex h-64 items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }

  return (
    <div className="flex-1 min-h-0 overflow-y-auto font-sans space-y-4 pr-1 pb-6">
      {/* Top Action bar */}
      <div className="flex items-center justify-between bg-white p-3 rounded-2xl border border-stone-200 shadow-xs">
        <div className="flex items-center gap-2">
          <Settings2 className="h-4 w-4 text-emerald-600" />
          <span className="text-sm font-bold text-stone-900">Thiết Lập Hệ Thống</span>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={loadSettings}
            disabled={loading}
            className="h-9 px-3 text-xs font-bold border-stone-300 text-stone-700 hover:bg-stone-100 rounded-xl flex items-center gap-1.5 shadow-xs"
          >
            <Loader2 className={`h-3.5 w-3.5 ${loading ? "animate-spin text-emerald-600" : "text-stone-500"}`} />
            <span className="hidden sm:inline">Tải lại</span>
          </Button>
          <Button
            onClick={handleSave}
            disabled={saving}
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl h-9 px-4 flex items-center gap-1.5 shadow-xs"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            <span>Lưu cấu hình</span>
          </Button>
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {/* Menu Configuration */}
        <div className="rounded-xl border bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center gap-2 font-semibold text-lg text-neutral-800">
            <Layout className="h-5 w-5 text-primary" />
            Cấu hình Menu (Thanh điều hướng)
          </div>
          <div className="space-y-3">
            {menuLinks.map((link, idx) => (
              <div key={idx} className="flex gap-2 items-center">
                <input 
                  type="text" 
                  value={link.label} 
                  onChange={e => updateMenuLink(idx, "label", e.target.value)}
                  placeholder="Tên hiển thị"
                  className="w-1/2 rounded-md border border-neutral-300 px-3 py-2 text-sm focus:border-primary focus:outline-none"
                />
                <input 
                  type="text" 
                  value={link.path} 
                  onChange={e => updateMenuLink(idx, "path", e.target.value)}
                  placeholder="Đường dẫn (VD: /events)"
                  className="w-1/2 rounded-md border border-neutral-300 px-3 py-2 text-sm focus:border-primary focus:outline-none"
                />
                <button onClick={() => removeMenuLink(idx)} className="p-2 text-rose-500 hover:bg-rose-50 rounded-md">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
            <Button variant="outline" size="sm" onClick={addMenuLink} className="w-full mt-2 border-dashed">
              <Plus className="h-4 w-4 mr-2" /> Thêm Menu
            </Button>
          </div>
        </div>

        {/* Visual Settings */}
        <div className="rounded-xl border bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center gap-2 font-semibold text-lg text-neutral-800">
            <ImageIcon className="h-5 w-5 text-primary" />
            Hình ảnh & Giao diện
          </div>
          <div className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-neutral-700">Hình nền trang chủ (Background URL)</label>
              <input 
                type="text" 
                value={settings["BackgroundUrl"] || ""} 
                onChange={e => handleChange("BackgroundUrl", e.target.value)}
                placeholder="https://example.com/bg.jpg"
                className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm focus:border-primary focus:outline-none"
              />
              <p className="text-xs text-neutral-500 mt-1">Để trống nếu không muốn dùng hình nền.</p>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-neutral-700">Hình ảnh Quảng cáo (Sidebar)</label>
              <input 
                type="text" 
                value={settings["HomepageAdImage"] || ""} 
                onChange={e => handleChange("HomepageAdImage", e.target.value)}
                placeholder="https://example.com/ad-sidebar.jpg"
                className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm focus:border-primary focus:outline-none"
              />
              <p className="text-xs text-neutral-500 mt-1">Hình ảnh quảng cáo hiển thị ở thanh bên phải trang chủ (block "Nội dung được tài trợ").</p>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-neutral-700">Link Quảng cáo (Sidebar)</label>
              <input 
                type="text" 
                value={settings["HomepageAdLink"] || ""} 
                onChange={e => handleChange("HomepageAdLink", e.target.value)}
                placeholder="https://example.com"
                className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm focus:border-primary focus:outline-none"
              />
              <p className="text-xs text-neutral-500 mt-1">Link sẽ mở khi nhấn vào hình quảng cáo sidebar. Để trống nếu không cần.</p>
            </div>

            <div className="border-t border-neutral-200 pt-4 mt-4">
              <label className="mb-2 block text-sm font-semibold text-neutral-800">Các Banner/Poster Quảng cáo bổ sung (Sidebar)</label>
              <div className="space-y-3">
                {additionalAds.map((ad, idx) => (
                  <div key={idx} className="flex flex-col gap-2 p-3 bg-neutral-50 rounded-lg border border-neutral-200 relative group">
                    <button 
                      type="button"
                      onClick={() => removeAdItem(idx)} 
                      className="absolute top-2 right-2 p-1.5 text-rose-500 hover:bg-rose-100 rounded-md"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                    <div>
                      <label className="block text-xs font-medium text-neutral-600 mb-0.5">Hình ảnh URL {idx + 1}</label>
                      <input 
                        type="text" 
                        value={ad.imageUrl} 
                        onChange={e => updateAdItem(idx, "imageUrl", e.target.value)}
                        placeholder="https://example.com/ad-image.jpg"
                        className="w-full rounded-md border border-neutral-300 px-3 py-1.5 text-xs focus:border-primary focus:outline-none bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-neutral-600 mb-0.5">Link liên kết {idx + 1}</label>
                      <input 
                        type="text" 
                        value={ad.linkUrl} 
                        onChange={e => updateAdItem(idx, "linkUrl", e.target.value)}
                        placeholder="https://example.com"
                        className="w-full rounded-md border border-neutral-300 px-3 py-1.5 text-xs focus:border-primary focus:outline-none bg-white"
                      />
                    </div>
                  </div>
                ))}
                <Button type="button" variant="outline" size="sm" onClick={addAdItem} className="w-full border-dashed text-xs">
                  <Plus className="h-3 w-3 mr-1" /> Thêm Poster quảng cáo khác
                </Button>
              </div>
            </div>
          </div>
        </div>

         {/* Footer & Contact */}
        <div className="rounded-xl border bg-white p-6 shadow-sm md:col-span-2">
          <div className="mb-4 flex items-center gap-2 font-semibold text-lg text-neutral-800">
            <MessageSquare className="h-5 w-5 text-primary" />
            Footer & Thông tin liên hệ
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-neutral-700">Logo URL (Footer)</label>
              <input 
                type="text" 
                value={settings["FooterLogoUrl"] || ""} 
                onChange={e => handleChange("FooterLogoUrl", e.target.value)}
                placeholder="https://example.com/logo.jpg"
                className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm focus:border-primary focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-neutral-700">Địa chỉ</label>
              <input 
                type="text" 
                value={settings["FooterAddress"] || "502 Tô Ngọc Vân, P.Tam Bình, TP.Thủ Đức, TP.Hồ Chí Minh"} 
                onChange={e => handleChange("FooterAddress", e.target.value)}
                className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm focus:border-primary focus:outline-none"
              />
            </div>
            <div className="md:col-span-2">
              <label className="mb-2 block text-sm font-semibold text-neutral-700">Nội dung giới thiệu Widget 1 (Hỗ trợ HTML)</label>
              <div className="border border-neutral-300 rounded-md p-1 min-h-[220px]">
                <RichTextEditor 
                  value={settings["FooterSummary"] || ""} 
                  onChange={value => handleChange("FooterSummary", value)}
                  placeholder="Nhập nội dung tóm tắt giới thiệu bằng HTML hoặc văn bản..."
                />
              </div>
            </div>

            <div className="h-px bg-neutral-200 md:col-span-2 my-2" />

            {/* Widget 2 Config */}
            <div>
              <label className="mb-1 block text-sm font-medium text-neutral-700">Tiêu đề Widget 2</label>
              <input 
                type="text" 
                value={settings["FooterWidget2Title"] || "Hệ sinh thái"} 
                onChange={e => handleChange("FooterWidget2Title", e.target.value)}
                className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm focus:border-primary focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-neutral-700">Links Widget 2 (Dạng: Label1|Path1, Label2|Path2)</label>
              <input 
                type="text" 
                value={settings["FooterWidget2Links"] || ""} 
                onChange={e => handleChange("FooterWidget2Links", e.target.value)}
                placeholder="Kho tài liệu|/docs, Khóa học|/courses"
                className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm focus:border-primary focus:outline-none"
              />
            </div>

            {/* Widget 4 Config */}
            <div>
              <label className="mb-1 block text-sm font-medium text-neutral-700">Tiêu đề Widget 4</label>
              <input 
                type="text" 
                value={settings["FooterWidget4Title"] || "Kết nối với tôi"} 
                onChange={e => handleChange("FooterWidget4Title", e.target.value)}
                className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm focus:border-primary focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-neutral-700">Links Widget 4 (Dạng: MạngXH1: Chi tiết|Link1, MạngXH2: Chi tiết|Link2)</label>
              <input 
                type="text" 
                value={settings["FooterWidget4Links"] || ""} 
                onChange={e => handleChange("FooterWidget4Links", e.target.value)}
                placeholder="Zalo: 0971 254 771|https://zalo.me/..., Facebook: Tâm Đoan|https://facebook.com"
                className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm focus:border-primary focus:outline-none"
              />
            </div>

            <div className="h-px bg-neutral-200 md:col-span-2 my-2" />

            <div className="md:col-span-2">
              <label className="mb-1 block text-sm font-medium text-neutral-700">Bản quyền (Copyright)</label>
              <input 
                type="text" 
                value={settings["FooterCopyright"] || "© Tuổi trẻ Vạn Đức. Cung cấp bởi Sơn Hà Lê."} 
                onChange={e => handleChange("FooterCopyright", e.target.value)}
                className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm focus:border-primary focus:outline-none"
              />
            </div>
          </div>
        </div>
      </div>

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
};
