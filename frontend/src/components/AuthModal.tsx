import React, { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/services/api";

export const AuthModal: React.FC = () => {
  const { isAuthModalOpen, closeAuthModal, login } = useAuth();
  const [view, setView] = useState<"login" | "register" | "success">("login");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Form State
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");

  const resetForm = () => {
    setUsername("");
    setPassword("");
    setConfirmPassword("");
    setFullName("");
    setEmail("");
    setError("");
  };

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      closeAuthModal();
      setTimeout(() => {
        setView("login");
        resetForm();
      }, 300);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) {
      setError("Vui lòng điền đầy đủ tên đăng nhập và mật khẩu.");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      await login({ username, password });
      handleOpenChange(false); // Close on success
    } catch (err: any) {
      setError(err.message || "Đăng nhập thất bại. Kiểm tra lại thông tin.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password || !fullName || !email) {
      setError("Vui lòng điền đầy đủ tất cả thông tin.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Mật khẩu xác nhận không khớp.");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      await api.auth.register({ username, password, fullName, email });
      setView("success");
    } catch (err: any) {
      setError(err.message || "Đăng ký thất bại. Tên đăng nhập có thể đã tồn tại.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={isAuthModalOpen} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md bg-white border-stone-200">
        <DialogHeader className="text-center">
          <DialogTitle className="font-heading text-xl sm:text-2xl font-bold text-neutral-800 text-center">
            {view === "login" ? "Đăng Nhập" : view === "register" ? "Đăng Ký" : "Thành Công"}
          </DialogTitle>
          <DialogDescription className="text-center text-xs sm:text-sm">
            {view === "login" ? "Đăng nhập để tương tác với Đạo tràng" : view === "register" ? "Tạo tài khoản để tham gia các hoạt động" : ""}
          </DialogDescription>
        </DialogHeader>

        {view === "success" ? (
          <div className="py-8 text-center space-y-4">
            <div className="text-4xl">🎉</div>
            <p className="text-sm font-semibold text-primary">Đăng ký thành công!</p>
            <p className="text-xs text-stone-500">Bạn có thể đăng nhập ngay bây giờ.</p>
            <Button className="mt-4 w-full" onClick={() => setView("login")}>
              Chuyển tới Đăng Nhập
            </Button>
          </div>
        ) : (
          <form onSubmit={view === "login" ? handleLogin : handleRegister} className="space-y-4 mt-2">
            {error && (
              <div className="p-3 text-xs bg-rose-50 border border-rose-100 text-rose-600 rounded-lg">
                ⚠️ {error}
              </div>
            )}
            
            {view === "register" && (
              <>
                <div className="space-y-1.5">
                  <Label htmlFor="modal-fullName">Họ và Tên</Label>
                  <Input
                    id="modal-fullName"
                    type="text"
                    placeholder="Nhập họ và tên tu sinh"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="modal-email">Email</Label>
                  <Input
                    id="modal-email"
                    type="email"
                    placeholder="name@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="modal-username">Tên đăng nhập</Label>
              <Input
                id="modal-username"
                type="text"
                placeholder={view === "register" ? "Nhập tên đăng nhập viết liền không dấu" : "Nhập tên đăng nhập"}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>
            
            <div className="space-y-1.5">
              <div className="flex justify-between items-center">
                 <Label htmlFor="modal-password">Mật khẩu</Label>
              </div>
              <Input
                id="modal-password"
                type="password"
                placeholder="Nhập mật khẩu"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            {view === "register" && (
              <div className="space-y-1.5">
                <Label htmlFor="modal-confirmPassword">Xác nhận mật khẩu</Label>
                <Input
                  id="modal-confirmPassword"
                  type="password"
                  placeholder="Xác nhận mật khẩu"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </div>
            )}

            <Button type="submit" className="w-full bg-primary hover:bg-primary/90 mt-2" disabled={submitting}>
              {submitting ? "Đang xử lý..." : view === "login" ? "Đăng Nhập" : "Đăng Ký"}
            </Button>

            <div className="text-center mt-4">
              {view === "login" ? (
                <p className="text-xs text-stone-500">
                  Chưa có tài khoản?{" "}
                  <button type="button" onClick={() => { setView("register"); setError(""); }} className="text-primary font-semibold hover:underline">
                    Đăng ký ngay
                  </button>
                </p>
              ) : (
                <p className="text-xs text-stone-500">
                  Đã có tài khoản?{" "}
                  <button type="button" onClick={() => { setView("login"); setError(""); }} className="text-primary font-semibold hover:underline">
                    Đăng nhập
                  </button>
                </p>
              )}
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
};
