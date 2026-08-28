import React, { useState, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { api } from "@/services/api";
import { useAuth } from "@/context/AuthContext";
import { UploadCloud, CheckCircle2, UserCircle2 } from "lucide-react";

export const ProfileAvatarModal: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [success, setSuccess] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [errorMessage, setErrorMessage] = useState<string | null>(null);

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
        const response = await fetch("http://localhost:5260/api/auth/profile/avatar", {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("token")}`
          },
          body: JSON.stringify({ avatarUrl: uploadResult.url })
        });
        
        if (response.ok) {
          // Trigger a re-sync of auth context to update user data across the app
          const meResponse = await fetch("http://localhost:5260/api/auth/me", {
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
          <DialogTitle>Ảnh đại diện</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col items-center justify-center py-6 gap-6">
          <div className="relative group">
            <div className="h-24 w-24 rounded-full overflow-hidden border-4 border-stone-100 shadow-sm relative">
              {user?.avatarUrl ? (
                <img src={user.avatarUrl} alt={user.fullName} className="h-full w-full object-cover" />
              ) : (
                <div className="h-full w-full bg-primary/10 flex items-center justify-center text-primary text-3xl font-bold">
                  {user?.fullName ? user.fullName.charAt(0).toUpperCase() : <UserCircle2 className="h-12 w-12" />}
                </div>
              )}
              {isUploading && (
                <div className="absolute inset-0 bg-white/70 flex items-center justify-center">
                  <div className="h-5 w-5 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                </div>
              )}
            </div>
          </div>
          
          <div className="flex flex-col items-center gap-2">
            <input 
              type="file" 
              accept="image/*" 
              className="hidden" 
              ref={fileInputRef}
              onChange={handleFileChange}
            />
            {success ? (
              <div className="flex items-center gap-2 text-green-600 font-medium text-sm bg-green-50 px-4 py-2 rounded-full">
                <CheckCircle2 className="h-4 w-4" /> Cập nhật thành công
              </div>
            ) : (
              <Button 
                variant="outline" 
                className="rounded-full gap-2" 
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading}
              >
                <UploadCloud className="h-4 w-4" /> Tải ảnh lên
              </Button>
            )}
            {errorMessage && (
              <div className="text-rose-600 text-xs font-semibold bg-rose-50 px-3 py-1.5 rounded-lg text-center">
                {errorMessage}
              </div>
            )}
            <p className="text-xs text-stone-400 mt-2">Định dạng hỗ trợ: JPG, PNG, GIF</p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
