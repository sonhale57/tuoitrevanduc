import React, { useState, useEffect } from "react";
import { api } from "@/services/api";
import { Save, Loader2, Layout, Image as ImageIcon, MessageSquare, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export const SystemSettingsConfig: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState<Record<string, string>>({});

  // Menu Links state
  const [menuLinks, setMenuLinks] = useState<{ label: string; path: string }[]>([]);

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

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = {
        ...settings,
        MenuLinks: JSON.stringify(menuLinks)
      };
      await api.systemSettings.update(payload);
      alert("Cập nhật cấu hình thành công!");
    } catch (e) {
      console.error(e);
      alert("Có lỗi xảy ra khi cập nhật!");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="flex h-64 items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-neutral-900">Cấu hình Hệ thống</h1>
          <p className="text-sm text-neutral-500">Quản lý menu, giao diện và thông tin liên hệ.</p>
        </div>
        <Button onClick={handleSave} disabled={saving} className="gap-2">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Lưu cấu hình
        </Button>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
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
              <label className="mb-1 block text-sm font-medium text-neutral-700">Poster Quảng cáo (Banner đầu trang)</label>
              <input 
                type="text" 
                value={settings["PosterUrl"] || ""} 
                onChange={e => handleChange("PosterUrl", e.target.value)}
                placeholder="https://example.com/poster.jpg"
                className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm focus:border-primary focus:outline-none"
              />
              <p className="text-xs text-neutral-500 mt-1">Hình ảnh banner sẽ hiện trên cùng trang chủ. Để trống để ẩn.</p>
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
              <label className="mb-1 block text-sm font-medium text-neutral-700">Tên tổ chức (Footer)</label>
              <input 
                type="text" 
                value={settings["FooterOrgName"] || "Tuổi Trẻ Vạn Đức"} 
                onChange={e => handleChange("FooterOrgName", e.target.value)}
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
    </div>
  );
};
