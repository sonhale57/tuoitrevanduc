import React, { useState, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { api, API_BASE_URL } from "@/services/api";
import { useAuth } from "@/context/AuthContext";
import { UploadCloud, CheckCircle2, UserCircle2, KeyRound, UserPen, LogOut, ArrowLeft } from "lucide-react";

export const ProfileAvatarModal: React.FC<{ children: React.ReactNode; onLogout?: () => void }> = ({ children, onLogout }) => {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [success, setSuccess] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<"main" | "name" | "password">("main");
  
  const [newName, setNewName] = useState("");
  const [isSubmittingName, setIsSubmittingName] = useState(false);
  
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSubmittingPassword, setIsSubmittingPassword] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setSuccess(false);
    setErrorMessage(null);
    try {
      // 1. Upload to media API
      const uploadResult = await api.media.upload(file);
      if (uploadResult?.url) {
        // 2. Update user profile
        const response = await fetch(`${API_BASE_URL}/auth/profile/avatar`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("token")}`
          },
          body: JSON.stringify({ avatarUrl: uploadResult.url })
        });
        
        if (response.ok) {
          // Trigger a re-sync of auth context to update user data across the app
          const meResponse = await fetch(`${API_BASE_URL}/auth/me`, {
             headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
          });
          if (meResponse.ok) {
            const data = await meResponse.json();
            // Update localstorage
            localStorage.setItem("user", JSON.stringify(data.user));
            window.dispatchEvent(new Event("auth-changed"));
            setSuccess(true);
            setTimeout(() => {
              setIsOpen(false);
              setSuccess(false);
            }, 1500);
          }
        }
      }
    } catch (err) {
      console.error("Failed to upload avatar", err);
      setErrorMessage("Cập nhật ảnh đại diện thất bại. Vui lòng thử lại.");
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleUpdateName = async () => {
    if (!newName.trim()) return;
    setIsSubmittingName(true);
    setErrorMessage(null);
    try {
      const response = await fetch(`${API_BASE_URL}/auth/profile/name`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`
        },
        body: JSON.stringify({ fullName: newName })
      });
      if (response.ok) {
        const meResponse = await fetch(`${API_BASE_URL}/auth/me`, {
           headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
        });
        if (meResponse.ok) {
          const data = await meResponse.json();
          localStorage.setItem("user", JSON.stringify(data.user));
          window.dispatchEvent(new Event("auth-changed"));
          setActiveTab("main");
          setSuccess(true);
          setTimeout(() => setSuccess(false), 2000);
        }
      } else {
        const errData = await response.json();
        setErrorMessage(errData.message || "Lỗi khi cập nhật tên");
      }
    } catch (err) {
      setErrorMessage("Lỗi kết nối. Vui lòng thử lại.");
    } finally {
      setIsSubmittingName(false);
    }
  };

  const handleUpdatePassword = async () => {
    if (!currentPassword || !newPassword || newPassword !== confirmPassword) {
      setErrorMessage("Mật khẩu không hợp lệ hoặc không khớp.");
      return;
    }
    setIsSubmittingPassword(true);
    setErrorMessage(null);
    try {
      const response = await fetch(`${API_BASE_URL}/auth/profile/password`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`
        },
        body: JSON.stringify({ currentPassword, newPassword })
      });
      if (response.ok) {
        setActiveTab("main");
        setSuccess(true);
        setTimeout(() => setSuccess(false), 2000);
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
      } else {
        const errData = await response.json();
        setErrorMessage(errData.message || "Lỗi khi cập nhật mật khẩu");
      }
    } catch (err) {
      setErrorMessage("Lỗi kết nối. Vui lòng thử lại.");
    } finally {
      setIsSubmittingPassword(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger
        nativeButton={false}
        render={
          <div className="cursor-pointer hover:opacity-80 transition-opacity" />
        }
      >
        {children}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[400px]">
        <DialogHeader>
          <DialogTitle>
            {activeTab === "main" && "Tài khoản của bạn"}
            {activeTab === "name" && (
              <div className="flex items-center gap-2">
                <button onClick={() => { setActiveTab("main"); setErrorMessage(null); }} className="p-1 hover:bg-stone-100 rounded-full transition-colors">
                  <ArrowLeft className="h-5 w-5" />
                </button>
                Thay đổi tên hiển thị
              </div>
            )}
            {activeTab === "password" && (
              <div className="flex items-center gap-2">
                <button onClick={() => { setActiveTab("main"); setErrorMessage(null); }} className="p-1 hover:bg-stone-100 rounded-full transition-colors">
                  <ArrowLeft className="h-5 w-5" />
                </button>
                Thay đổi mật khẩu
              </div>
            )}
          </DialogTitle>
        </DialogHeader>
        
        {activeTab === "main" && (
          <div className="flex flex-col gap-6 py-4">
            
            <div className="flex items-center gap-4 p-4 rounded-xl bg-stone-50 border border-stone-100">
              <div className="relative group shrink-0">
                <div className="h-20 w-20 rounded-full overflow-hidden border-2 border-stone-200 shadow-sm relative">
                  {user?.avatarUrl ? (
                    <img src={user.avatarUrl} alt={user.fullName} className="h-full w-full object-cover" />
                  ) : (
                    <div className="h-full w-full bg-primary/10 flex items-center justify-center text-primary text-2xl font-bold">
                      {user?.fullName ? user.fullName.charAt(0).toUpperCase() : <UserCircle2 className="h-10 w-10" />}
                    </div>
                  )}
                  {isUploading && (
                    <div className="absolute inset-0 bg-white/70 flex items-center justify-center">
                      <div className="h-5 w-5 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                    </div>
                  )}
                </div>
                <input 
                  type="file" 
                  accept="image/*" 
                  className="hidden" 
                  ref={fileInputRef}
                  onChange={handleFileChange}
                />
                <button 
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading}
                  className="absolute bottom-0 right-0 h-7 w-7 bg-primary text-white rounded-full flex items-center justify-center shadow-md hover:scale-105 transition-transform"
                  title="Thay đổi ảnh đại diện"
                >
                  <UploadCloud className="h-3.5 w-3.5" />
                </button>
              </div>
              
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-stone-800 text-lg truncate">{user?.fullName}</h3>
                <p className="text-sm text-stone-500 truncate">{user?.username || user?.email}</p>
                {success && (
                  <div className="flex items-center gap-1.5 text-green-600 font-medium text-xs mt-1">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Thành công
                  </div>
                )}
                {errorMessage && (
                  <div className="text-rose-600 text-xs font-medium mt-1">
                    {errorMessage}
                  </div>
                )}
              </div>
            </div>
            
            <div className="flex flex-col gap-2">
              <Button variant="outline" className="justify-start h-12 px-4 gap-3 text-stone-700 hover:text-primary hover:bg-primary/5 transition-colors" onClick={() => { setActiveTab("name"); setNewName(user?.fullName || ""); setErrorMessage(null); }}>
                <UserPen className="h-5 w-5 text-stone-400" />
                Thay đổi tên hiển thị
              </Button>
              
              <Button variant="outline" className="justify-start h-12 px-4 gap-3 text-stone-700 hover:text-primary hover:bg-primary/5 transition-colors" onClick={() => { setActiveTab("password"); setErrorMessage(null); }}>
                <KeyRound className="h-5 w-5 text-stone-400" />
                Thay đổi mật khẩu
              </Button>
              
              {onLogout && (
                <Button variant="outline" className="justify-start h-12 px-4 gap-3 text-rose-600 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 transition-colors mt-2" onClick={() => { setIsOpen(false); onLogout(); }}>
                  <LogOut className="h-5 w-5 text-rose-500" />
                  Đăng xuất
                </Button>
              )}
            </div>
          </div>
        )}

        {activeTab === "name" && (
          <div className="flex flex-col gap-4 py-4">
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-stone-700">Tên hiển thị mới</label>
              <input 
                type="text" 
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="flex h-10 w-full rounded-md border border-stone-300 bg-transparent px-3 py-2 text-sm placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                placeholder="Nhập tên hiển thị mới"
              />
            </div>
            {errorMessage && (
              <div className="text-rose-600 text-xs font-medium">{errorMessage}</div>
            )}
            <div className="flex justify-end gap-2 mt-2">
              <Button variant="outline" onClick={() => setActiveTab("main")}>Hủy</Button>
              <Button onClick={handleUpdateName} disabled={!newName.trim() || isSubmittingName}>
                {isSubmittingName ? "Đang lưu..." : "Lưu thay đổi"}
              </Button>
            </div>
          </div>
        )}

        {activeTab === "password" && (
          <div className="flex flex-col gap-4 py-4">
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-stone-700">Mật khẩu hiện tại</label>
              <input 
                type="password" 
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="flex h-10 w-full rounded-md border border-stone-300 bg-transparent px-3 py-2 text-sm placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
              />
            </div>
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-stone-700">Mật khẩu mới</label>
              <input 
                type="password" 
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="flex h-10 w-full rounded-md border border-stone-300 bg-transparent px-3 py-2 text-sm placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
              />
            </div>
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-stone-700">Xác nhận mật khẩu mới</label>
              <input 
                type="password" 
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="flex h-10 w-full rounded-md border border-stone-300 bg-transparent px-3 py-2 text-sm placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
              />
            </div>
            {errorMessage && (
              <div className="text-rose-600 text-xs font-medium">{errorMessage}</div>
            )}
            <div className="flex justify-end gap-2 mt-2">
              <Button variant="outline" onClick={() => setActiveTab("main")}>Hủy</Button>
              <Button onClick={handleUpdatePassword} disabled={!currentPassword || !newPassword || newPassword !== confirmPassword || isSubmittingPassword}>
                {isSubmittingPassword ? "Đang lưu..." : "Đổi mật khẩu"}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
