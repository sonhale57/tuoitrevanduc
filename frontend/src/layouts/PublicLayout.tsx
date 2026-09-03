import React, { useEffect, useState } from "react";
import { Link, Outlet, useNavigate, useLocation, useSearchParams } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { ProfileAvatarModal } from "@/components/ProfileAvatarModal";
import { UserCircle2, ArrowUp, Menu, X, Search, LogIn, LogOut, ChevronRight } from "lucide-react";

import { api } from "@/services/api";

export const PublicLayout: React.FC = () => {
  const { isAuthenticated, user, logout, openAuthModal } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [searchQuery, setSearchQuery] = useState(searchParams.get("q") || "");
  const [isLogoutConfirmOpen, setIsLogoutConfirmOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Close mobile menu on route change
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [location.pathname]);

  // Lock body scroll when mobile menu is open
  useEffect(() => {
    if (isMobileMenuOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isMobileMenuOpen]);

  useEffect(() => {
    setSearchQuery(searchParams.get("q") || "");
  }, [searchParams]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
      setIsMobileMenuOpen(false);
    }
  };
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [menuLinks, setMenuLinks] = useState<{ label: string; path: string }[]>([]);
  const [showScrollTop, setShowScrollTop] = useState(false);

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
        // Inject favicon dynamically
        if (data["SiteIconUrl"]) {
          const existingLink = document.querySelector<HTMLLinkElement>("link[rel~='icon']");
          const link: HTMLLinkElement = existingLink || document.createElement("link");
          link.rel = "icon";
          link.href = data["SiteIconUrl"];
          if (!existingLink) document.head.appendChild(link);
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
      <header className="sticky top-0 z-40 w-full bg-white/90 backdrop-blur-md flex flex-col shadow-sm">
        {/* Top Header */}
        <div className="border-b border-stone-100">
          <div className="container mx-auto flex h-16 items-center justify-between px-4 sm:px-6">
            <Link to="/" className="flex items-center gap-2 shrink-0">
              <img
                src={settings["HeaderLogoUrl"] || "/images/logo3.png"}
                alt="Logo Tuổi trẻ Vạn Đức"
                className="h-10 sm:h-12 object-contain"
              />
            </Link>

            {/* Desktop Actions */}
            <div className="hidden md:flex items-center gap-6">
              <form onSubmit={handleSearchSubmit} className="relative w-72">
                <input
                  type="text"
                  placeholder="Tìm kiếm bài viết, sự kiện..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full h-10 pl-4 pr-10 rounded-full border border-stone-200 bg-stone-50 text-sm focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-all"
                />
                <button type="submit" className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-primary">
                  <Search className="h-4 w-4" />
                </button>
              </form>
              <div className="flex items-center gap-2">
                {/* Facebook */}
                <a
                  href={settings["SocialFacebookUrl"] || "#"}
                  target={settings["SocialFacebookUrl"] ? "_blank" : undefined}
                  rel="noopener noreferrer"
                  className="h-9 w-9 rounded-full bg-stone-100 flex items-center justify-center text-stone-600 hover:bg-[#1877F2] hover:text-white transition-colors"
                  title="Facebook"
                  style={!settings["SocialFacebookUrl"] ? { opacity: 0.4, pointerEvents: "none" } : {}}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" /></svg>
                </a>
                {/* YouTube */}
                <a
                  href={settings["SocialYoutubeUrl"] || "#"}
                  target={settings["SocialYoutubeUrl"] ? "_blank" : undefined}
                  rel="noopener noreferrer"
                  className="h-9 w-9 rounded-full bg-stone-100 flex items-center justify-center text-stone-600 hover:bg-[#FF0000] hover:text-white transition-colors"
                  title="Youtube"
                  style={!settings["SocialYoutubeUrl"] ? { opacity: 0.4, pointerEvents: "none" } : {}}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" /><path d="m10 15 5-3-5-3z" /></svg>
                </a>
              </div>
            </div>

            {/* Mobile Actions: Hamburger Button */}
            <div className="flex md:hidden items-center">
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="h-10 w-10 rounded-xl bg-stone-100 hover:bg-stone-200/80 active:bg-stone-200 flex items-center justify-center text-stone-700 transition-colors"
                aria-label={isMobileMenuOpen ? "Đóng menu" : "Mở menu"}
              >
                {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Main Desktop Header */}
        <div className="border-b border-stone-200 hidden md:block">
          <div className="container mx-auto flex h-14 items-center justify-between px-4 sm:px-6">
            <nav className="flex gap-1 text-sm">
              {menuLinks.map((link, idx) => (
                <Link key={idx} to={link.path} className="hover:text-primary transition-colors px-4 py-4 border-b-2 border-transparent hover:border-primary text-stone-700 hover:bg-stone-50/50">
                  {link.label}
                </Link>
              ))}
            </nav>

            <div className="flex items-center gap-3 ml-auto">
              {isAuthenticated ? (
                <ProfileAvatarModal onLogout={() => setIsLogoutConfirmOpen(true)}>
                  <div className="flex items-center gap-2 cursor-pointer group px-3 py-1.5 rounded-xl hover:bg-stone-50 border border-transparent hover:border-stone-200/80 transition-all">
                    {user?.avatarUrl ? (
                      <img src={user.avatarUrl} alt={user.fullName} className="h-7 w-7 rounded-full object-cover border border-stone-200" />
                    ) : (
                      <UserCircle2 className="h-5 w-5 text-stone-500" />
                    )}
                    <p className="text-sm font-semibold text-stone-700 group-hover:text-primary transition-colors">
                      Xin chào, {user?.fullName}
                    </p>
                  </div>
                </ProfileAvatarModal>
              ) : (
                <></>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* ── MOBILE NAVIGATION DRAWER & OVERLAY ── */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          {/* Backdrop Overlay */}
          <div
            className="fixed inset-0 bg-stone-900/60 backdrop-blur-xs animate-in fade-in duration-200"
            onClick={() => setIsMobileMenuOpen(false)}
          />

          {/* Drawer Panel */}
          <div className="relative ml-auto w-[85%] max-w-sm h-full bg-white shadow-2xl flex flex-col z-10 animate-in slide-in-from-right duration-300">
            {/* Drawer Header */}
            <div className="flex items-center justify-between p-4 border-b border-stone-100 bg-stone-50/80">
              <div className="flex items-center gap-2.5">
                <img
                  src={settings["HeaderLogoUrl"] || "/images/logo3.png"}
                  alt="Logo"
                  className="h-8 object-contain"
                />
              </div>
              <button
                onClick={() => setIsMobileMenuOpen(false)}
                className="h-8 w-8 rounded-lg bg-stone-200/60 hover:bg-stone-200 flex items-center justify-center text-stone-600"
                aria-label="Đóng menu"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Mobile Search Form */}
            <div className="p-4 border-b border-stone-100 bg-white">
              <form onSubmit={handleSearchSubmit} className="relative">
                <input
                  type="text"
                  placeholder="Tìm kiếm bài viết, sự kiện..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full h-10 pl-3.5 pr-10 rounded-xl border border-stone-200 bg-stone-50 text-xs focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-all"
                />
                <button type="submit" className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-primary">
                  <Search className="h-4 w-4" />
                </button>
              </form>
            </div>

            {/* Drawer Navigation Links */}
            <div className="flex-1 overflow-y-auto p-4 space-y-1">
              {menuLinks.map((link, idx) => (
                <Link
                  key={idx}
                  to={link.path}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center justify-between px-3.5 py-3 rounded-xl text-sm font-semibold text-stone-700 hover:bg-emerald-50 hover:text-emerald-700 transition-colors group active:bg-emerald-100/60"
                >
                  <span>{link.label}</span>
                  <ChevronRight className="h-4 w-4 text-stone-300 group-hover:text-emerald-600 transition-colors" />
                </Link>
              ))}
            </div>

            {/* Drawer Footer: Account & Social */}
            <div className="p-4 border-t border-stone-100 bg-stone-50/80 space-y-3">
              {isAuthenticated ? (
                <div className="flex items-center justify-between bg-white p-2.5 rounded-xl border border-stone-200/80">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="h-8 w-8 rounded-full overflow-hidden bg-stone-100 shrink-0">
                      {user?.avatarUrl ? (
                        <img src={user.avatarUrl} alt={user.fullName} className="h-full w-full object-cover" />
                      ) : (
                        <UserCircle2 className="h-full w-full text-stone-400" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-stone-800 truncate">{user?.fullName}</p>
                      <p className="text-[10px] text-stone-400 truncate">{user?.email}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setIsMobileMenuOpen(false);
                      setIsLogoutConfirmOpen(true);
                    }}
                    className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50"
                    title="Đăng xuất"
                  >
                    <LogOut className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <Button
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    openAuthModal();
                  }}
                  className="w-full h-9 rounded-xl text-xs font-bold bg-stone-900 text-white hover:bg-stone-800 flex items-center justify-center gap-1.5"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  <span>Đăng Nhập / Đăng Ký</span>
                </Button>
              )}

              {/* Social Channels on Mobile */}
              <div className="flex items-center justify-center gap-3 pt-1">
                {settings["SocialFacebookUrl"] && (
                  <a
                    href={settings["SocialFacebookUrl"]}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-8 w-8 rounded-full bg-white border border-stone-200 flex items-center justify-center text-stone-600 hover:bg-[#1877F2] hover:text-white hover:border-[#1877F2] transition-colors"
                    title="Facebook"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" /></svg>
                  </a>
                )}
                {settings["SocialYoutubeUrl"] && (
                  <a
                    href={settings["SocialYoutubeUrl"]}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-8 w-8 rounded-full bg-white border border-stone-200 flex items-center justify-center text-stone-600 hover:bg-[#FF0000] hover:text-white hover:border-[#FF0000] transition-colors"
                    title="Youtube"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" /><path d="m10 15 5-3-5-3z" /></svg>
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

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
                  <img src={settings["FooterLogoUrl"]} alt="Logo" className="h-12 object-cover" />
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
                  "Giới thiệu Đạo tràng|/page/gioi-thieu",
                  "Đăng ký Khóa tu|/register-retreat",
                  "Góc tu học|/#community",
                  "Liên hệ & Chỉ đường|/contact"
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

      {/* Scroll to Top Button */}
      <button
        onClick={scrollToTop}
        className={`fixed bottom-6 right-6 z-50 flex h-11 w-11 items-center justify-center rounded-full bg-white text-primary shadow-md border border-stone-200/80 hover:bg-stone-50 hover:shadow-lg hover:scale-105 active:scale-95 transition-all duration-300 ${showScrollTop ? "opacity-100 translate-y-0 visible" : "opacity-0 translate-y-4 invisible pointer-events-none"
          }`}
        aria-label="Cuộn lên đầu trang"
        title="Cuộn lên đầu trang"
      >
        <ArrowUp className="h-5 w-5" />
      </button>
    </div>
  );
};
