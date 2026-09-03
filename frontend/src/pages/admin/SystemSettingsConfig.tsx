import React, { useState, useEffect } from "react";
import { api } from "@/services/api";
import { 
  Save, 
  Loader2, 
  Layout, 
  Image as ImageIcon, 
  MessageSquare, 
  Plus, 
  Trash2, 
  Settings2, 
  Share2, 
  Globe, 
  PhoneCall,
  HelpCircle,
  ArrowUp,
  ArrowDown
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { RichTextEditor } from "@/components/RichTextEditor";
import { Toast, type ToastMessage } from "@/components/ui/Toast";

export interface FaqItem {
  q: string;
  a: string;
}

const DEFAULT_FAQS: FaqItem[] = [
  {
    q: "Làm thế nào để đăng ký tham gia Khóa tu tại Chùa Vạn Đức?",
    a: "Quý tu sinh có thể vào trực tiếp mục 'Đăng Ký Khóa Tu' trên website để hoàn tất phiếu ghi danh trực tuyến. Sau khi đăng ký thành công, hệ thống sẽ cấp Số Thứ Tự (STT) và biên nhận điện tử ngay lập tức."
  },
  {
    q: "Trang phục khi đến tham dự khóa tu hoặc viếng chùa quy định ra sao?",
    a: "Quý Phật tử và tu sinh nên mặc trang phục trang nghiêm, kín đáo, lịch sự (khuyến khích mặc Áo Tràng lam/nâu hoặc đồ lam Phật tử). Ban Tổ Chức có hỗ trợ mượn áo tràng nếu tu sinh chưa kịp chuẩn bị."
  },
  {
    q: "Tôi muốn tham gia Ban Phụng sự / Công quả của Đạo tràng thì đăng ký thế nào?",
    a: "Bạn có thể liên hệ trực tiếp qua số Hotline hoặc gửi thư qua Email của Ban Hướng Dẫn để được trợ duyên và tiếp nhận chi tiết."
  },
  {
    q: "Thời gian mở cửa sinh hoạt và viếng chùa hàng ngày?",
    a: "Chùa Vạn Đức mở cửa đón Phật tử thập phương viếng bái từ 06:00 đến 21:00 hàng ngày. Văn phòng Ban Trị Sự làm việc từ 07:30 - 11:30 và 14:00 - 17:30."
  }
];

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

  // Contact FAQs state
  const [faqList, setFaqList] = useState<FaqItem[]>([]);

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
      if (data["ContactFaqsJson"]) {
        try {
          const parsedFaqs = JSON.parse(data["ContactFaqsJson"]);
          setFaqList(Array.isArray(parsedFaqs) ? parsedFaqs : DEFAULT_FAQS);
        } catch {
          setFaqList(DEFAULT_FAQS);
        }
      } else {
        setFaqList(DEFAULT_FAQS);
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

  const addFaqItem = () => {
    setFaqList(prev => [...prev, { q: "", a: "" }]);
  };

  const updateFaqItem = (index: number, field: "q" | "a", value: string) => {
    setFaqList(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const removeFaqItem = (index: number) => {
    setFaqList(prev => prev.filter((_, i) => i !== index));
  };

  const moveFaqItem = (index: number, direction: "up" | "down") => {
    setFaqList(prev => {
      const newIdx = direction === "up" ? index - 1 : index + 1;
      if (newIdx < 0 || newIdx >= prev.length) return prev;
      const updated = [...prev];
      const temp = updated[index];
      updated[index] = updated[newIdx];
      updated[newIdx] = temp;
      return updated;
    });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = {
        ...settings,
        MenuLinks: JSON.stringify(menuLinks),
        HomepageAdImagesJson: JSON.stringify(additionalAds),
        ContactFaqsJson: JSON.stringify(faqList)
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

         {/* Header Logo, Site Icon & Social Links */}
        <div className="rounded-xl border bg-white p-6 shadow-sm md:col-span-2">
          <div className="mb-4 flex items-center gap-2 font-semibold text-lg text-neutral-800">
            <Share2 className="h-5 w-5 text-primary" />
            Header & Mạng xã hội
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {/* Header Logo */}
            <div>
              <label className="mb-1 block text-sm font-medium text-neutral-700">Logo Header (URL ảnh)</label>
              <input
                type="text"
                value={settings["HeaderLogoUrl"] || ""}
                onChange={e => handleChange("HeaderLogoUrl", e.target.value)}
                placeholder="https://example.com/logo.png"
                className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm focus:border-primary focus:outline-none"
              />
              <p className="text-xs text-neutral-500 mt-1">Logo hiển thị ở góc trên trái header. Để trống dùng logo mặc định.</p>
              {settings["HeaderLogoUrl"] && (
                <img src={settings["HeaderLogoUrl"]} alt="Header logo preview" className="mt-2 h-10 rounded object-contain border border-neutral-200 bg-stone-50 p-1" />
              )}
            </div>

            {/* Site Icon / Favicon */}
            <div>
              <label className="mb-1 block text-sm font-medium text-neutral-700 flex items-center gap-1">
                <Globe className="h-3.5 w-3.5" /> Site Icon / Favicon (URL ảnh)
              </label>
              <input
                type="text"
                value={settings["SiteIconUrl"] || ""}
                onChange={e => handleChange("SiteIconUrl", e.target.value)}
                placeholder="https://example.com/favicon.ico"
                className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm focus:border-primary focus:outline-none"
              />
              <p className="text-xs text-neutral-500 mt-1">Icon hiển thị trên tab trình duyệt. Khuyến nghị ảnh PNG vuông 64×64px.</p>
              {settings["SiteIconUrl"] && (
                <img src={settings["SiteIconUrl"]} alt="Site icon preview" className="mt-2 h-8 w-8 rounded object-contain border border-neutral-200 bg-stone-50 p-0.5" />
              )}
            </div>

            {/* Facebook */}
            <div>
              <label className="mb-1 block text-sm font-medium text-neutral-700">Link Facebook</label>
              <input
                type="url"
                value={settings["SocialFacebookUrl"] || ""}
                onChange={e => handleChange("SocialFacebookUrl", e.target.value)}
                placeholder="https://facebook.com/groups/..."
                className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm focus:border-primary focus:outline-none"
              />
              <p className="text-xs text-neutral-500 mt-1">Hiển thị icon Facebook ở header. Để trống để ẩn.</p>
            </div>

            {/* YouTube */}
            <div>
              <label className="mb-1 block text-sm font-medium text-neutral-700">Link YouTube</label>
              <input
                type="url"
                value={settings["SocialYoutubeUrl"] || ""}
                onChange={e => handleChange("SocialYoutubeUrl", e.target.value)}
                placeholder="https://youtube.com/@..."
                className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm focus:border-primary focus:outline-none"
              />
              <p className="text-xs text-neutral-500 mt-1">Hiển thị icon YouTube ở header. Để trống để ẩn.</p>
            </div>

            {/* Zalo */}
            <div>
              <label className="mb-1 block text-sm font-medium text-neutral-700">Link Zalo / Nhóm Zalo</label>
              <input
                type="url"
                value={settings["SocialZaloUrl"] || ""}
                onChange={e => handleChange("SocialZaloUrl", e.target.value)}
                placeholder="https://zalo.me/..."
                className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm focus:border-primary focus:outline-none"
              />
              <p className="text-xs text-neutral-500 mt-1">Link Zalo kết nối tu sinh & thiện nam tín nữ.</p>
            </div>
          </div>
        </div>

        {/* Contact Page Configuration */}
        <div className="rounded-xl border bg-white p-6 shadow-sm md:col-span-2 space-y-4">
          <div className="flex items-center justify-between border-b pb-3">
            <div className="flex items-center gap-2 font-semibold text-lg text-neutral-800">
              <PhoneCall className="h-5 w-5 text-emerald-600" />
              Cấu hình Trang Liên Hệ (/contact)
            </div>
            <span className="text-xs text-emerald-700 font-semibold bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
              Đồng bộ tự động ra trang công khai
            </span>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {/* Page Title */}
            <div>
              <label className="mb-1 block text-sm font-medium text-neutral-700">Tiêu đề chính trang liên hệ</label>
              <input
                type="text"
                value={settings["ContactPageTitle"] || ""}
                onChange={e => handleChange("ContactPageTitle", e.target.value)}
                placeholder="VD: Liên Hệ"
                className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm focus:border-primary focus:outline-none"
              />
              <p className="text-xs text-neutral-500 mt-1">Mặc định: Liên Hệ</p>
            </div>

            {/* Page Subtitle */}
            <div>
              <label className="mb-1 block text-sm font-medium text-neutral-700">Lời dẫn / Phụ đề trang liên hệ</label>
              <input
                type="text"
                value={settings["ContactPageSubtitle"] || ""}
                onChange={e => handleChange("ContactPageSubtitle", e.target.value)}
                placeholder="VD: Tuổi Trẻ Vạn Đức luôn hoan hỷ lắng nghe, trợ duyên và đồng hành cùng các bạn."
                className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm focus:border-primary focus:outline-none"
              />
              <p className="text-xs text-neutral-500 mt-1">Đoạn mô tả ngắn dưới tiêu đề trang.</p>
            </div>

            {/* Address */}
            <div className="md:col-span-2">
              <label className="mb-1 block text-sm font-medium text-neutral-700">Địa chỉ Đạo tràng</label>
              <input
                type="text"
                value={settings["ContactAddress"] || ""}
                onChange={e => handleChange("ContactAddress", e.target.value)}
                placeholder="VD: Chùa Vạn Đức, 502 Tô Ngọc Vân, Phường Tam Phú, TP. Thủ Đức, TP. Hồ Chí Minh"
                className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm focus:border-primary focus:outline-none"
              />
            </div>

            {/* Hotline */}
            <div>
              <label className="mb-1 block text-sm font-medium text-neutral-700">Số Hotline chính</label>
              <input
                type="text"
                value={settings["ContactHotline"] || ""}
                onChange={e => handleChange("ContactHotline", e.target.value)}
                placeholder="VD: 0909.xxx.xxx"
                className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm focus:border-primary focus:outline-none"
              />
            </div>

            {/* Office Phone */}
            <div>
              <label className="mb-1 block text-sm font-medium text-neutral-700">Điện thoại Văn phòng / Bàn</label>
              <input
                type="text"
                value={settings["ContactPhone"] || ""}
                onChange={e => handleChange("ContactPhone", e.target.value)}
                placeholder="VD: (028) 3897.xxxx"
                className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm focus:border-primary focus:outline-none"
              />
            </div>

            {/* Email */}
            <div>
              <label className="mb-1 block text-sm font-medium text-neutral-700">Hòm thư điện tử (Email)</label>
              <input
                type="email"
                value={settings["ContactEmail"] || ""}
                onChange={e => handleChange("ContactEmail", e.target.value)}
                placeholder="VD: tuoitrevanduc@gmail.com"
                className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm focus:border-primary focus:outline-none"
              />
            </div>

            {/* Working Hours */}
            <div>
              <label className="mb-1 block text-sm font-medium text-neutral-700">Thời gian mở cửa / tiếp khách</label>
              <input
                type="text"
                value={settings["ContactWorkingHours"] || ""}
                onChange={e => handleChange("ContactWorkingHours", e.target.value)}
                placeholder="VD: 06:00 — 21:00 (Hàng ngày)"
                className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm focus:border-primary focus:outline-none"
              />
            </div>

            {/* Office Hours */}
            <div>
              <label className="mb-1 block text-sm font-medium text-neutral-700">Thời gian làm việc Văn phòng</label>
              <input
                type="text"
                value={settings["ContactOfficeHours"] || ""}
                onChange={e => handleChange("ContactOfficeHours", e.target.value)}
                placeholder="VD: Văn phòng: 07:30 - 11:30 & 14:00 - 17:30"
                className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm focus:border-primary focus:outline-none"
              />
            </div>

            {/* Google Map Link */}
            <div>
              <label className="mb-1 block text-sm font-medium text-neutral-700">Link Google Maps (Mở ngoài)</label>
              <input
                type="url"
                value={settings["ContactMapUrl"] || ""}
                onChange={e => handleChange("ContactMapUrl", e.target.value)}
                placeholder="VD: https://maps.google.com/?q=Chùa+Vạn+Đức+Thủ+Đức"
                className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm focus:border-primary focus:outline-none"
              />
            </div>

            {/* Google Map Embed Iframe URL */}
            <div className="md:col-span-2">
              <label className="mb-1 block text-sm font-medium text-neutral-700">Link nhúng bản đồ Google Maps (Iframe Src)</label>
              <input
                type="text"
                value={settings["ContactMapEmbedUrl"] || ""}
                onChange={e => handleChange("ContactMapEmbedUrl", e.target.value)}
                placeholder="VD: https://www.google.com/maps/embed?pb=..."
                className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm focus:border-primary focus:outline-none font-mono text-xs"
              />
              <p className="text-xs text-neutral-500 mt-1">Lấy từ Google Maps: Chia sẻ &gt; Nhúng bản đồ &gt; copy đường dẫn trong thuộc tính src="" của thẻ iframe.</p>
            </div>

            {/* FAQ Configuration */}
            <div className="md:col-span-2 border-t pt-5 mt-2 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-bold text-neutral-850 flex items-center gap-2">
                    <HelpCircle className="h-4 w-4 text-emerald-600" />
                    Câu Hỏi Thường Gặp (FAQ) trên trang Liên hệ
                  </h4>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    Quản lý danh sách câu hỏi giải đáp thắc mắc hiển thị trên trang /contact.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addFaqItem}
                  className="border-emerald-200 text-emerald-700 hover:bg-emerald-50 hover:border-emerald-300 font-semibold text-xs h-8 px-3 rounded-lg flex items-center gap-1.5 shadow-2xs"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Thêm câu hỏi mới</span>
                </Button>
              </div>

              <div className="space-y-3">
                {faqList.map((faq, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-xl border border-neutral-200 bg-stone-50/50 hover:bg-stone-50 transition-colors space-y-3 relative group"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-emerald-700 bg-emerald-100/80 px-2 py-0.5 rounded-md">
                          #{idx + 1}
                        </span>
                        <span className="text-xs font-semibold text-neutral-700">Câu hỏi</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveFaqItem(idx, "up")}
                          title="Di chuyển lên"
                          className="p-1 text-neutral-400 hover:text-neutral-700 disabled:opacity-30 disabled:pointer-events-none rounded hover:bg-neutral-200/60 transition-colors"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === faqList.length - 1}
                          onClick={() => moveFaqItem(idx, "down")}
                          title="Di chuyển xuống"
                          className="p-1 text-neutral-400 hover:text-neutral-700 disabled:opacity-30 disabled:pointer-events-none rounded hover:bg-neutral-200/60 transition-colors"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeFaqItem(idx)}
                          title="Xóa câu hỏi này"
                          className="p-1 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded transition-colors ml-1"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <input
                      type="text"
                      value={faq.q}
                      onChange={(e) => updateFaqItem(idx, "q", e.target.value)}
                      placeholder="Nhập tiêu đề câu hỏi thường gặp..."
                      className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm font-semibold text-neutral-850 placeholder:text-neutral-400 placeholder:font-normal focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 focus:outline-none transition-all"
                    />

                    <div className="space-y-1">
                      <label className="text-xs font-medium text-neutral-600">Nội dung câu trả lời</label>
                      <textarea
                        rows={3}
                        value={faq.a}
                        onChange={(e) => updateFaqItem(idx, "a", e.target.value)}
                        placeholder="Nhập nội dung giải đáp chi tiết..."
                        className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-xs leading-relaxed text-neutral-700 placeholder:text-neutral-400 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 focus:outline-none transition-all resize-y"
                      />
                    </div>
                  </div>
                ))}

                {faqList.length === 0 && (
                  <div className="p-8 text-center border-2 border-dashed border-neutral-200 rounded-xl bg-white space-y-2">
                    <HelpCircle className="h-8 w-8 text-neutral-300 mx-auto" />
                    <p className="text-xs text-neutral-500 font-medium">Chưa có câu hỏi thường gặp nào.</p>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={addFaqItem}
                      className="text-xs font-semibold text-emerald-700 border-emerald-300"
                    >
                      <Plus className="h-3.5 w-3.5 mr-1" /> Thêm câu hỏi đầu tiên
                    </Button>
                  </div>
                )}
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
