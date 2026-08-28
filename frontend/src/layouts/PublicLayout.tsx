import React, { useEffect, useState } from "react";
import { Link, Outlet } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { ProfileAvatarModal } from "@/components/ProfileAvatarModal";
import { UserCircle2, ArrowUp } from "lucide-react";

import { api } from "@/services/api";

export const PublicLayout: React.FC = () => {
  const { isAuthenticated, user, logout } = useAuth();
  const [isLogoutConfirmOpen, setIsLogoutConfirmOpen] = useState(false);
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [menuLinks, setMenuLinks] = useState<{ label: string; path: string }[]>([]);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const data = await api.systemSettings.getAll();
        setSettings(data);
        if (data["MenuLinks"]) {
          setMenuLinks(JSON.parse(data["MenuLinks"]));
        } else {
          setMenuLinks([
            { label: "Trang chủ", path: "/" }
          ]);
        }
      } catch (e) {
        console.error("Failed to load settings", e);
      }
    };
    loadSettings();
  }, []);

  useEffect(() => {
    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const totalScrollHeight = document.documentElement.scrollHeight - window.innerHeight;
          if (totalScrollHeight > 0) {
            setScrollProgress((window.scrollY / totalScrollHeight) * 100);
          } else {
            setScrollProgress(0);
          }
          setShowScrollTop(window.scrollY > 300);
          ticking = false;
        });
        ticking = true;
      }
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  };

  return (
    <div
      className="min-h-screen flex flex-col bg-background font-sans"
      style={settings["BackgroundUrl"] ? {
        backgroundImage: `url(${settings["BackgroundUrl"]})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundAttachment: 'fixed'
      } : undefined}
    >
      {/* Header */}
      <header className="sticky top-0 z-40 w-full border-b bg-white/80 backdrop-blur-md">
        <div className="container mx-auto flex h-16 items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-6">
            <Link to="/" className="font-logo text-xl sm:text-2xl font-bold text-primary flex items-center gap-2">
              <img src="/images/logo3.png" alt="Logo Tuổi trẻ Vạn Đức" className="h-10" />
            </Link>
            <nav className="hidden md:flex gap-6 text-sm font-medium">
              {menuLinks.map((link, idx) => (
                <Link key={idx} to={link.path} className="hover:text-primary transition-colors">
                  {link.label}
                </Link>
              ))}
              <Link to="/tra-cuu-dang-ky" className="hover:text-primary transition-colors font-semibold text-primary/80">
                Tra cứu đăng ký
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-4">
            {isAuthenticated && (
              <>
                <ProfileAvatarModal>
                  <div className="flex items-center gap-2 hidden sm:flex">
                    {user?.avatarUrl ? (
                      <img src={user.avatarUrl} alt={user.fullName} className="h-8 w-8 rounded-full object-cover border border-stone-200" />
                    ) : (
                      <UserCircle2 className="h-8 w-8 text-stone-400" />
                    )}
                    <div className="text-right">
                      <p className="text-sm font-semibold text-neutral-800 hover:text-primary transition-colors">Xin chào, {user?.fullName}</p>
                    </div>
                  </div>
                </ProfileAvatarModal>
                <Button variant="ghost" size="sm" onClick={() => setIsLogoutConfirmOpen(true)}>
                  Đăng xuất
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      <ConfirmModal
        isOpen={isLogoutConfirmOpen}
        onClose={() => setIsLogoutConfirmOpen(false)}
        onConfirm={() => {
          setIsLogoutConfirmOpen(false);
          logout();
        }}
        title="Xác nhận đăng xuất"
        description="Bạn có chắc chắn muốn đăng xuất khỏi tài khoản hiện tại?"
        confirmText="Đăng Xuất"
        cancelText="Ở lại"
        variant="warning"
      />

      {/* Main Content */}
      <main className="flex-1 bg-white/90 backdrop-blur-sm">

        <Outlet />
      </main>

      {/* Footer */}
      <footer className="border-t border-stone-200/80 bg-white/95 backdrop-blur-md pt-12 pb-0 text-stone-600 font-sans mt-auto">
        <div className="container mx-auto px-4 pb-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">

            {/* Widget 1: Logo & Summary (Col Span 6) */}
            <div className="lg:col-span-6 flex flex-col gap-4">
              {settings["FooterLogoUrl"] && (
                <div>
                  <img src={settings["FooterLogoUrl"]} alt="Logo" className="h-12 w-12 rounded-full object-cover shadow-sm border border-stone-100" />
                </div>
              )}
              <div
                className="text-sm text-stone-500 leading-relaxed mt-2 pr-4 html-content"
                dangerouslySetInnerHTML={{
                  __html: settings["FooterSummary"] || "Nơi nuôi dưỡng tâm hồn trẻ thơ và lan tỏa những giá trị tốt đẹp của Phật giáo đến cuộc sống hiện đại."
                }}
              />
            </div>

            {/* Widget 2: Navigation 1 (Col Span 3) */}
            <div className="lg:col-span-3 flex flex-col gap-4 border-t lg:border-t-0 pt-6 lg:pt-0 lg:border-l lg:border-stone-200/80 lg:pl-8">
              <h4 className="font-heading font-extrabold text-base text-zinc-900 uppercase tracking-wider relative pb-2 after:absolute after:bottom-0 after:left-0 after:h-0.5 after:w-8 after:bg-primary">
                {settings["FooterWidget2Title"] || "Hệ sinh thái"}
              </h4>
              <nav className="flex flex-col gap-2.5 text-sm text-stone-500 mt-1">
                {(settings["FooterWidget2Links"] ? settings["FooterWidget2Links"].split(",") : [
                  "Kho tài liệu|/docs",
                  "Khóa học|/courses",
                  "Workshop|/workshops",
                  "Coaching|/coaching"
                ]).map((linkStr, idx) => {
                  const [label, path] = linkStr.split("|");
                  if (!label) return null;
                  return path?.startsWith("http") ? (
                    <a key={idx} href={path} target="_blank" rel="noopener noreferrer" className="hover:text-primary hover:underline transition-colors">{label.trim()}</a>
                  ) : (
                    <Link key={idx} to={path || "/"} className="hover:text-primary hover:underline transition-colors">{label.trim()}</Link>
                  );
                })}
              </nav>
            </div>

            {/* Widget 3: Social / Contact links (Col Span 3) */}
            <div className="lg:col-span-3 flex flex-col gap-4 border-t lg:border-t-0 pt-6 lg:pt-0 lg:border-l lg:border-stone-200/80 lg:pl-8">
              <h4 className="font-heading font-extrabold text-base text-zinc-900 uppercase tracking-wider relative pb-2 after:absolute after:bottom-0 after:left-0 after:h-0.5 after:w-8 after:bg-primary">
                {settings["FooterWidget4Title"] || "Kết nối với tôi"}
              </h4>
              <nav className="flex flex-col gap-3 text-sm text-stone-500 mt-1">
                {(settings["FooterWidget4Links"] ? settings["FooterWidget4Links"].split(",") : [
                  "Zalo: 036 869 4822|https://zalo.me/0368694822",
                  "Email: [EMAIL_ADDRESS]|mailto:sonhale57@gmail.com",
                  "Youtube: Tuổi Trẻ Vạn Đức|https://www.youtube.com/@tuoitrevanduc",
                  "Facebook: Tuổi Trẻ Vạn Đức|https://www.facebook.com/groups/550260849165874"
                ]).map((linkStr, idx) => {
                  const [label, path] = linkStr.split("|");
                  if (!label) return null;
                  return (
                    <a
                      key={idx}
                      href={path || "#"}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-primary transition-colors flex items-center gap-2 group/link"
                    >
                      <span className="font-medium text-stone-700 group-hover/link:text-primary transition-colors">{label.trim()}</span>
                    </a>
                  );
                })}
              </nav>
            </div>

          </div>
        </div>

        {/* Deep blue copyright banner */}
        <div className="bg-primary py-4 text-white text-sm border-t border-primary/20">
          <div className="container mx-auto px-4 flex flex-col md:flex-row justify-between items-center gap-2 text-center md:text-left">
            <p className="font-medium opacity-90">
              {settings["FooterCopyright"] || `© ${new Date().getFullYear()} Copyright by Tuổi trẻ Vạn Đức | Powered by Sơn Hà Lê.`}
            </p>
            {settings["FooterAddress"] && (
              <p className="opacity-75 text-sm">
                Địa chỉ: {settings["FooterAddress"]}
              </p>
            )}
          </div>
        </div>
      </footer>

      {/* Scroll to Top Button with Circular Progress */}
      <button
        onClick={scrollToTop}
        className={`fixed bottom-6 right-6 z-50 flex h-12 w-12 items-center justify-center rounded-full bg-white text-primary shadow-lg border border-stone-100 hover:scale-110 active:scale-95 transition-all duration-300 ${showScrollTop ? "opacity-100 translate-y-0 visible" : "opacity-0 translate-y-4 invisible"
          }`}
        aria-label="Scroll to top"
      >
        <svg className="absolute inset-0 h-full w-full -rotate-90" viewBox="0 0 36 36">
          <circle
            className="text-stone-100"
            strokeWidth="3"
            stroke="currentColor"
            fill="transparent"
            r="16"
            cx="18"
            cy="18"
          />
          <circle
            className="text-primary transition-all duration-100"
            strokeWidth="3"
            strokeDasharray="100.53"
            strokeDashoffset={100.53 - (scrollProgress / 100) * 100.53}
            strokeLinecap="round"
            stroke="currentColor"
            fill="transparent"
            r="16"
            cx="18"
            cy="18"
          />
        </svg>
        <ArrowUp className="h-5 w-5 relative z-10" />
      </button>
    </div>
  );
};
