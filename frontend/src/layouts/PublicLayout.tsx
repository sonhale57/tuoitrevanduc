import React, { useEffect, useState } from "react";
import { Link, Outlet } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { ProfileAvatarModal } from "@/components/ProfileAvatarModal";
import { UserCircle2 } from "lucide-react";

import { api } from "@/services/api";

export const PublicLayout: React.FC = () => {
  const { isAuthenticated, user, logout } = useAuth();
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [menuLinks, setMenuLinks] = useState<{ label: string; path: string }[]>([]);

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const data = await api.systemSettings.getAll();
        setSettings(data);
        if (data["MenuLinks"]) {
          setMenuLinks(JSON.parse(data["MenuLinks"]));
        } else {
          setMenuLinks([
            { label: "Trang chủ", path: "/" },
            { label: "Sự kiện & Khóa tu", path: "/events" }
          ]);
        }
      } catch (e) {
        console.error("Failed to load settings", e);
      }
    };
    loadSettings();
  }, []);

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
              Tuổi Trẻ Vạn Đức
            </Link>
            <nav className="hidden md:flex gap-6 text-sm font-medium">
              {menuLinks.map((link, idx) => (
                <Link key={idx} to={link.path} className="hover:text-primary transition-colors">
                  {link.label}
                </Link>
              ))}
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
                <Button variant="ghost" size="sm" onClick={logout}>
                  Đăng xuất
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 bg-white/90 backdrop-blur-sm">
        {settings["PosterUrl"] && (
          <div className="w-full bg-stone-100 flex justify-center">
            <img
              src={settings["PosterUrl"]}
              alt="Poster quảng cáo"
              className="w-full max-w-5xl object-contain max-h-[400px]"
            />
          </div>
        )}
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="border-t bg-stone-50 py-8 text-stone-500 bg-white/95 backdrop-blur-sm">
        <div className="container mx-auto px-4 text-center">
          <p className="font-logo text-lg font-semibold text-primary mb-2">{settings["FooterOrgName"] || "Tuổi Trẻ Vạn Đức"}</p>
          <p className="text-sm">Địa chỉ: {settings["FooterAddress"] || "502 Tô Ngọc Vân, P.Tam Bình, TP.Thủ Đức, TP.Hồ Chí Minh"}</p>
          <p className="text-xs mt-4">{settings["FooterCopyright"] || `© ${new Date().getFullYear()} Tuổi trẻ Vạn Đức. Cung cấp bởi Sơn Hà Lê.`}</p>
        </div>
      </footer>
    </div>
  );
};
