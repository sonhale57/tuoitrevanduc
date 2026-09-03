import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { api } from "@/services/api";
import { LunarCalendarWidget } from "@/components/LunarCalendarWidget";
import { AdvertisementWidget } from "@/components/AdvertisementWidget";
import {
  MapPin,
  Phone,
  Mail,
  Clock,
  ChevronRight,
  HelpCircle,
  ExternalLink,
  Compass,
  Building2
} from "lucide-react";

export const Contact: React.FC = () => {
  const [settings, setSettings] = useState<Record<string, string>>({});

  // FAQ accordion state
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const data = await api.systemSettings.getAll();
        setSettings(data);
      } catch (e) {
        console.error("Error loading system settings", e);
      }
    };
    loadSettings();
  }, []);

  const defaultFaqs = [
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

  const faqs = React.useMemo(() => {
    if (settings["ContactFaqsJson"]) {
      try {
        const parsed = JSON.parse(settings["ContactFaqsJson"]);
        if (Array.isArray(parsed)) {
          return parsed;
        }
      } catch (e) {
        console.error("Error parsing ContactFaqsJson", e);
      }
    }
    return defaultFaqs;
  }, [settings]);

  return (
    <div className="container mx-auto px-4 py-10 font-sans">
      {/* Breadcrumbs */}
      <div className="flex items-center gap-1.5 text-xs text-stone-500 mb-6">
        <Link to="/" className="hover:text-primary transition-colors">Trang chủ</Link>
        <ChevronRight className="h-3 w-3 text-stone-400" />
        <span className="text-stone-850 font-semibold">Liên hệ</span>
      </div>

      {/* Hero Header */}
      <div className="mx-auto space-y-3 mb-10">
        <h1 className="font-heading text-2xl sm:text-3.5xl font-extrabold text-stone-900 leading-tight">
          {settings["ContactPageTitle"] || "Liên Hệ"}
        </h1>
        <p className="text-stone-600 text-xs sm:text-sm leading-relaxed">
          {settings["ContactPageSubtitle"] || "Tuổi Trẻ Vạn Đức luôn hoan hỷ lắng nghe, trợ duyên và đồng hành cùng các bạn."}
        </p>
      </div>

      {/* Main Grid: 2 cols Main, 1 col Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">

        {/* ── LEFT COLUMN: CONTACT INFO, FORM & MAP ── */}
        <div className="lg:col-span-2 min-w-0 space-y-8">

          {/* 4 Key Direct Contact Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Address */}
            <div className="p-5 rounded-2xl bg-white border border-stone-200/80 shadow-xs hover:border-emerald-300 hover:shadow-sm transition-all space-y-2 flex flex-col justify-between">
              <div className="flex items-start gap-3.5">
                <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-100 shrink-0">
                  <MapPin className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-bold text-xs text-stone-850 uppercase tracking-wider">Địa Chỉ Đạo Tràng</h3>
                  <p className="text-xs text-stone-600 mt-1 leading-relaxed font-medium">
                    {settings["ContactAddress"] || settings["FooterAddress"] || "Chùa Vạn Đức, 502 Tô Ngọc Vân, Phường Tam Phú, TP. Thủ Đức, TP. Hồ Chí Minh"}
                  </p>
                </div>
              </div>
              <a
                href={settings["ContactMapUrl"] || "https://maps.google.com/?q=Chùa+Vạn+Đức+Thủ+Đức"}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11px] font-bold text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1 pt-1"
              >
                <span>Xem trên bản đồ</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>

            {/* Phone / Hotline */}
            <div className="p-5 rounded-2xl bg-white border border-stone-200/80 shadow-xs hover:border-emerald-300 hover:shadow-sm transition-all space-y-2 flex flex-col justify-between">
              <div className="flex items-start gap-3.5">
                <div className="p-2.5 rounded-xl bg-sky-50 text-sky-700 border border-sky-100 shrink-0">
                  <Phone className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-bold text-xs text-stone-850 uppercase tracking-wider">Điện Thoại & Hotline</h3>
                  <p className="text-xs text-stone-600 mt-1 leading-relaxed">
                    Hotline: <strong className="text-stone-850">{settings["ContactHotline"] || "0909.xxx.xxx"}</strong>
                  </p>
                  <p className="text-[11px] text-stone-400 mt-0.5">Văn phòng tiếp tân: {settings["ContactPhone"] || "(028) 3897.xxxx"}</p>
                </div>
              </div>
              <a
                href={`tel:${(settings["ContactHotline"] || "0909000000").replace(/[^0-9+]/g, "")}`}
                className="text-[11px] font-bold text-sky-700 hover:text-sky-800 inline-flex items-center gap-1 pt-1"
              >
                <span>Bấm để gọi ngay</span>
                <Phone className="h-3 w-3" />
              </a>
            </div>

            {/* Email */}
            <div className="p-5 rounded-2xl bg-white border border-stone-200/80 shadow-xs hover:border-emerald-300 hover:shadow-sm transition-all space-y-2 flex flex-col justify-between">
              <div className="flex items-start gap-3.5">
                <div className="p-2.5 rounded-xl bg-amber-50 text-amber-700 border border-amber-100 shrink-0">
                  <Mail className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-bold text-xs text-stone-850 uppercase tracking-wider">Thư Điện Tử (Email)</h3>
                  <p className="text-xs text-stone-600 mt-1 leading-relaxed font-medium">
                    {settings["ContactEmail"] || "tuoitrevanduc@gmail.com"}
                  </p>
                  <p className="text-[11px] text-stone-400 mt-0.5">Tiếp nhận thông tin 24/7</p>
                </div>
              </div>
              <a
                href={`mailto:${settings["ContactEmail"] || "tuoitrevanduc@gmail.com"}`}
                className="text-[11px] font-bold text-amber-700 hover:text-amber-800 inline-flex items-center gap-1 pt-1"
              >
                <span>Gửi thư điện tử</span>
                <Mail className="h-3 w-3" />
              </a>
            </div>

            {/* Working Hours */}
            <div className="p-5 rounded-2xl bg-white border border-stone-200/80 shadow-xs hover:border-emerald-300 hover:shadow-sm transition-all space-y-2 flex flex-col justify-between">
              <div className="flex items-start gap-3.5">
                <div className="p-2.5 rounded-xl bg-purple-50 text-purple-700 border border-purple-100 shrink-0">
                  <Clock className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-bold text-xs text-stone-850 uppercase tracking-wider">Thời Gian</h3>
                  <p className="text-xs text-stone-600 mt-1 leading-relaxed font-medium">
                    {settings["ContactWorkingHours"] || "06:00 — 21:00 (Hàng ngày)"}
                  </p>
                  <p className="text-[11px] text-stone-400 mt-0.5">{settings["ContactOfficeHours"] || "Văn phòng: 07:30 - 11:30 & 14:00 - 17:30"}</p>
                </div>
              </div>
              <div className="text-[11px] font-semibold text-emerald-700 flex items-center gap-1 pt-1">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-ping" />
                <span>Mở cửa tất cả các ngày trong tuần</span>
              </div>
            </div>
          </div>

          {/* Embedded Google Map / Location */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-base font-bold text-stone-850 flex items-center gap-2">
                <Compass className="h-4 w-4 text-emerald-600" />
                Vị Trí & Bản Đồ Chỉ Đường
              </h3>
              <a
                href={settings["ContactMapUrl"] || "https://maps.google.com/?q=Chùa+Vạn+Đức+Thủ+Đức"}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-emerald-700 hover:underline font-semibold flex items-center gap-1"
              >
                Mở trong Google Maps <ExternalLink className="h-3 w-3" />
              </a>
            </div>

            <div className="rounded-2xl overflow-hidden border border-stone-200 shadow-xs h-[360px] bg-stone-100 relative">
              <iframe
                title="Bản đồ Chùa Vạn Đức"
                src={
                  settings["ContactMapEmbedUrl"] ||
                  "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3918.423377222384!2d106.7491745!3d10.8553641!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3175279694ff8a35%3A0x6fbcf2b56e6d181e!2zQ2jDuWEgVuG6oW4gxJDhu6lj!5e0!3m2!1svi!2s!4v1700000000000!5m2!1svi!2s"
                }
                width="100%"
                height="100%"
                style={{ border: 0 }}
                allowFullScreen={false}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          </div>

          {/* Frequently Asked Questions (FAQ) */}
          {faqs.length > 0 && (
            <div className="space-y-3 pt-2">
              <h3 className="font-heading text-base font-bold text-stone-850 flex items-center gap-2">
                <HelpCircle className="h-4 w-4 text-emerald-600" />
                Câu Hỏi Thường Gặp (FAQ)
              </h3>
              <div className="space-y-2">
                {faqs.map((faq, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div
                      key={idx}
                      className="border border-stone-200 rounded-xl overflow-hidden bg-white shadow-2xs"
                    >
                      <button
                        type="button"
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                        className="w-full p-4 text-left flex items-center justify-between hover:bg-stone-50 transition-colors"
                      >
                        <span className="font-bold text-xs sm:text-sm text-stone-800">{faq.q}</span>
                        <ChevronRight
                          className={`h-4 w-4 text-stone-400 shrink-0 transition-transform duration-200 ${isOpen ? "rotate-90 text-emerald-600" : ""
                            }`}
                        />
                      </button>
                      {isOpen && (
                        <div className="px-4 pb-4 text-xs text-stone-600 leading-relaxed border-t border-stone-100 pt-3 bg-stone-50/50">
                          {faq.a}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* ── RIGHT COLUMN: SIDEBAR (OFFICIAL CHANNELS, CALENDAR, ADS) ── */}
        <div className="lg:col-span-1 min-w-0 w-full flex flex-col gap-8 lg:sticky lg:top-24 self-start">

          {/* Official Channels Card */}
          <div className="p-5 rounded-2xl bg-white border border-stone-200/80 shadow-xs space-y-4">
            <div className="border-b border-stone-100 pb-3">
              <h3 className="font-heading text-sm font-bold text-stone-850 uppercase tracking-wider flex items-center gap-2">
                <Building2 className="h-4 w-4 text-emerald-700" />
                Kênh Truyền Thông Chính Thức
              </h3>
            </div>

            <div className="space-y-3">
              {/* Facebook Page */}
              <a
                href={settings["SocialFacebookUrl"] || "https://facebook.com"}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 p-3 rounded-xl bg-stone-50 hover:bg-blue-50/80 border border-stone-200/80 hover:border-blue-200 transition-all group"
              >
                <div className="h-9 w-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
                  <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                  </svg>
                </div>
                <div className="flex-1 min-w-0">
                  <span className="text-xs font-bold text-stone-850 group-hover:text-blue-700 transition-colors block truncate">
                    Fanpage Chùa Vạn Đức
                  </span>
                  <span className="text-[10px] text-stone-400">Tin tức & thời sự Phật sự</span>
                </div>
                <ExternalLink className="h-3.5 w-3.5 text-stone-300 group-hover:text-blue-600" />
              </a>

              {/* YouTube Channel */}
              <a
                href={settings["SocialYoutubeUrl"] || "https://youtube.com"}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 p-3 rounded-xl bg-stone-50 hover:bg-rose-50/80 border border-stone-200/80 hover:border-rose-200 transition-all group"
              >
                <div className="h-9 w-9 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0">
                  <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                  </svg>
                </div>
                <div className="flex-1 min-w-0">
                  <span className="text-xs font-bold text-stone-850 group-hover:text-rose-700 transition-colors block truncate">
                    Kênh Tuổi Trẻ Vạn Đức
                  </span>
                  <span className="text-[10px] text-stone-400">Pháp thoại & video khóa tu</span>
                </div>
                <ExternalLink className="h-3.5 w-3.5 text-stone-300 group-hover:text-rose-600" />
              </a>

              {/* Zalo Link if available */}
              {settings["SocialZaloUrl"] && (
                <a
                  href={settings["SocialZaloUrl"]}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 p-3 rounded-xl bg-stone-50 hover:bg-emerald-50/80 border border-stone-200/80 hover:border-emerald-200 transition-all group"
                >
                  <div className="h-9 w-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 font-bold text-xs">
                    Zalo
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="text-xs font-bold text-stone-850 group-hover:text-emerald-700 transition-colors block truncate">
                      Nhóm Zalo Tu Học
                    </span>
                    <span className="text-[10px] text-stone-400">Kết nối & thông báo tu học</span>
                  </div>
                  <ExternalLink className="h-3.5 w-3.5 text-stone-300 group-hover:text-emerald-600" />
                </a>
              )}
            </div>
          </div>

          <LunarCalendarWidget />
          <AdvertisementWidget
            imageUrl={settings["HomepageAdImage"] || null}
            linkUrl={settings["HomepageAdLink"] || null}
            additionalAds={settings["HomepageAdImagesJson"] || null}
          />
        </div>

      </div>
    </div>
  );
};
