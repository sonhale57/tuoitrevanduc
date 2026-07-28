import React from "react";
import { MapPin, Phone, Mail, Globe, PlayCircle } from "lucide-react";

export const ContactSection: React.FC = () => {
  return (
    <section className="container mx-auto px-4 py-8 flex flex-col gap-6">
      <div>
        <h2 className="font-heading text-2xl sm:text-3xl font-bold text-neutral-900">Liên hệ</h2>
        <p className="text-xs sm:text-sm text-stone-500 mt-1">
          Thông tin liên lạc và các kênh truyền thông chính thức của Đạo tràng
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Contact Info */}
        <div className="flex flex-col gap-6 p-6 rounded-2xl bg-white border border-stone-200 shadow-sm">
          <h3 className="font-heading font-semibold text-lg text-zinc-900 border-b border-stone-100 pb-4">
            Đạo tràng Tuổi trẻ Vạn Đức
          </h3>
          <div className="flex flex-col gap-4">
            <div className="flex items-start gap-3 text-stone-700">
              <MapPin className="h-5 w-5 text-primary shrink-0 mt-0.5" />
              <span className="text-sm leading-relaxed">
                Chùa Vạn Đức, 502 Tô Ngọc Vân, Phường Tam Phú, Thành phố Thủ Đức, TP. Hồ Chí Minh
              </span>
            </div>
            <div className="flex items-center gap-3 text-stone-700">
              <Phone className="h-5 w-5 text-primary shrink-0" />
              <a href="tel:+84901234567" className="text-sm hover:text-primary transition-colors">
                090 123 4567
              </a>
            </div>
            <div className="flex items-center gap-3 text-stone-700">
              <Mail className="h-5 w-5 text-primary shrink-0" />
              <a href="mailto:lienhe@tuoitrevanduc.vn" className="text-sm hover:text-primary transition-colors">
                lienhe@tuoitrevanduc.vn
              </a>
            </div>
          </div>
        </div>

        {/* Social Links */}
        <div className="flex flex-col justify-center gap-6 p-6 rounded-2xl bg-stone-50 border border-stone-100">
          <p className="text-sm font-semibold text-zinc-900">Kết nối với chúng tôi qua các mạng xã hội:</p>
          <div className="flex flex-col gap-3">
            <a
              href="https://facebook.com"
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-3 p-3 rounded-xl bg-white border border-stone-200 hover:border-primary/30 hover:bg-primary/5 transition-all group"
            >
              <div className="bg-blue-50 text-blue-600 p-2 rounded-lg group-hover:scale-105 transition-transform">
                <Globe className="h-5 w-5" />
              </div>
              <span className="text-sm font-semibold text-zinc-800">Fanpage Facebook</span>
            </a>
            <a
              href="https://youtube.com"
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-3 p-3 rounded-xl bg-white border border-stone-200 hover:border-primary/30 hover:bg-primary/5 transition-all group"
            >
              <div className="bg-red-50 text-red-600 p-2 rounded-lg group-hover:scale-105 transition-transform">
                <PlayCircle className="h-5 w-5" />
              </div>
              <span className="text-sm font-semibold text-zinc-800">Kênh YouTube</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
};
