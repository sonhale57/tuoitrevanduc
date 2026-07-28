import React, { useState, useEffect } from "react";
import { api } from "@/services/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Calendar, MapPin, Loader2, CheckCircle2, AlertCircle, Phone, Mail, Award, BookOpen, Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import { Link } from "react-router-dom";

export const RegisterRetreat: React.FC = () => {
  const [retreats, setRetreats] = useState<any[]>([]);
  const [sidebarPosts, setSidebarPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRetreat, setSelectedRetreat] = useState<any | null>(null);

  // Form registration state
  const [fullName, setFullName] = useState("");
  const [dharmaName, setDharmaName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [emergencyPhone, setEmergencyPhone] = useState("");
  const [identityCard, setIdentityCard] = useState("");
  const [gender, setGender] = useState("Nam");
  const [birthYear, setBirthYear] = useState<number>(new Date().getFullYear() - 20);
  const [borrowAoTrang, setBorrowAoTrang] = useState(false);
  const [referralNumber, setReferralNumber] = useState("");
  const [pickupPoint, setPickupPoint] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [existingRegistrations, setExistingRegistrations] = useState<any[]>([]);

  // Alert toast
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  const showToast = (message: string, type: "success" | "error" = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const [retreatsData, postsData] = await Promise.all([
        api.retreats.getAll(),
        api.contents.getAll("Post")
      ]);

      const now = new Date();
      // Filter active upcoming retreats (startDate > now and isActive is true)
      const activeRetreats = retreatsData.filter((r) => {
        const start = new Date(r.startDate);
        return start > now && r.isActive !== false;
      });

      setRetreats(activeRetreats);
      setSidebarPosts(postsData.slice(0, 3)); // Display top 3 posts in the sidebar

      // Auto select the first active retreat if available
      if (activeRetreats.length > 0) {
        handleSelectRetreat(activeRetreats[0]);
      }
    } catch (err) {
      console.error("Error loading register page data", err);
      showToast("Lỗi khi tải dữ liệu trang!", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSelectRetreat = async (retreat: any) => {
    setSelectedRetreat(retreat);
    const points = retreat.pickupPoints.split("|").map((p: string) => p.trim());
    if (points.length > 0) {
      setPickupPoint(points[0]);
    } else {
      setPickupPoint("");
    }

    // Fetch existing registrations to show in "Đi cùng với" selector
    try {
      const registrations = await api.retreats.getRegistrations(retreat.id);
      setExistingRegistrations(registrations.filter((r: any) => r.status !== "Cancelled"));
    } catch (err) {
      console.error("Error loading existing registrations", err);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRetreat) return;
    if (!fullName.trim() || !phoneNumber.trim() || !identityCard.trim() || !pickupPoint) {
      showToast("Vui lòng điền đầy đủ thông tin bắt buộc!", "error");
      return;
    }

    const referredMember = referralNumber.trim()
      ? existingRegistrations.find((reg) => reg.registrationNumber === Number(referralNumber.trim()))
      : null;

    setSubmitting(true);
    try {
      await api.retreats.register(selectedRetreat.id, {
        fullName,
        dharmaName: dharmaName.trim() || null,
        phoneNumber,
        emergencyPhone: emergencyPhone.trim() || null,
        identityCard: identityCard.trim(),
        gender,
        birthYear: Number(birthYear),
        borrowAoTrang,
        referralRegistrationId: referredMember?.id || null,
        pickupPoint
      });
      showToast("Đăng ký tham gia khóa tu thành công! Ban tổ chức sẽ liên hệ duyệt sớm nhất.", "success");
      setFullName("");
      setDharmaName("");
      setPhoneNumber("");
      setEmergencyPhone("");
      setIdentityCard("");
      setGender("Nam");
      setBirthYear(new Date().getFullYear() - 20);
      setBorrowAoTrang(false);
      setReferralNumber("");
      fetchData(); // Reload stats and count
    } catch (err: any) {
      console.error("Error registering retreat", err);
      showToast(err.message || "Lỗi khi đăng ký khóa tu. Vui lòng thử lại!", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container mx-auto px-4 max-w-7xl py-10 font-sans">
      {/* Toast Alert */}
      {toast && (
        <div className="fixed top-4 right-4 z-50 animate-in slide-in-from-top-4 duration-300">
          <div className={cn(
            "flex items-center gap-2 px-4 py-3 rounded-lg shadow-lg text-sm font-semibold border",
            toast.type === "success"
              ? "bg-emerald-50 border-emerald-250 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-800"
          )}>
            {toast.type === "success" ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : <AlertCircle className="h-4 w-4 text-rose-600" />}
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 space-y-6">
            <div className="h-64 rounded-xl bg-stone-100 animate-pulse" />
            <div className="h-96 rounded-xl bg-stone-100 animate-pulse" />
          </div>
          <div className="lg:col-span-4 space-y-6">
            <div className="h-48 rounded-xl bg-stone-100 animate-pulse" />
            <div className="h-64 rounded-xl bg-stone-100 animate-pulse" />
          </div>
        </div>
      ) : retreats.length === 0 ? (
        /* Empty/404 state in 8:4 layout */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-in fade-in duration-300">
          {/* Main 8-col Content: Empty State */}
          <div className="lg:col-span-8 flex flex-col items-center justify-center py-20 border border-dashed rounded-2xl bg-white shadow-sm gap-5 text-center px-6">
            <img src="/images/404.png" alt="Không tìm thấy" className="max-w-[280px] h-auto opacity-75 object-contain" />
            <div className="space-y-1">
              <h1 className="font-heading text-xl font-bold text-stone-800">Opps!</h1>
              <h3 className="font-heading text-lg font-bold text-stone-800">Chưa có khóa tu nào mở đăng ký</h3>
              <p className="text-xs text-stone-500 max-w-md">
                Hiện tại các khóa tu học đã hoàn thành hoặc chưa mở cổng đăng ký mới. Ban tổ chức sẽ sớm cập nhật lịch biểu mới. Hãy quay lại lần sau bạn nhé!
              </p>
            </div>
            <Link to="/">
              <Button className="bg-primary hover:bg-primary/90 text-white rounded-full px-6 text-xs">
                Quay về trang chủ
              </Button>
            </Link>
          </div>

          {/* Sidebar 4-col Content */}
          <div className="lg:col-span-4 flex flex-col gap-6">
            {/* Contact Support Widget */}
            <Card className="border border-stone-200 bg-white shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-bold flex items-center gap-1.5 text-neutral-850">
                  <Phone className="h-4 w-4 text-primary" /> Ban Tổ Chức Hỗ Trợ
                </CardTitle>
                <CardDescription className="text-[11px]">Liên hệ trực tiếp khi gặp khó khăn về việc đăng ký.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="flex items-center gap-2 text-stone-600">
                  <Phone className="h-3.5 w-3.5 text-stone-400 shrink-0" />
                  <span>Điện thoại: 0909.xxx.xxx (Thầy hướng dẫn)</span>
                </div>
                <div className="flex items-center gap-2 text-stone-600">
                  <Mail className="h-3.5 w-3.5 text-stone-400 shrink-0" />
                  <span>Email: tuoitrevanduc@gmail.com</span>
                </div>
              </CardContent>
            </Card>

            {/* Featured Articles Widget */}
            {sidebarPosts.length > 0 && (
              <Card className="border border-stone-200 bg-white shadow-sm">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-bold flex items-center gap-1.5 text-neutral-850">
                    <BookOpen className="h-4 w-4 text-primary" /> Góc Tu Học & Chia Sẻ
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {sidebarPosts.map((post) => (
                    <div key={post.id} className="group flex gap-3 border-b border-stone-100 last:border-0 pb-3 last:pb-0">
                      {post.imageUrl && (
                        <img src={post.imageUrl} alt={post.title} className="w-12 h-12 rounded object-cover shrink-0 bg-stone-50" />
                      )}
                      <div className="overflow-hidden flex flex-col justify-center">
                        <h4 className="font-semibold text-xs text-stone-800 line-clamp-1 group-hover:text-primary transition-colors">{post.title}</h4>
                        <p className="text-[10px] text-stone-500 line-clamp-2 mt-0.5 leading-relaxed">{post.body}</p>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      ) : (
        /* Standard 8:4 Active Content Layout */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-in fade-in duration-300">

          {/* Main 8-col Content: Retreat details and Register Form */}
          <div className="lg:col-span-8 flex flex-col gap-6">

            {/* Retreat Details info box */}
            <Card className="border border-stone-200 bg-white shadow-sm overflow-hidden [--card-spacing:0rem]">
              <div className="relative">
                {selectedRetreat.posterUrl ? (
                  <img src={selectedRetreat.posterUrl} alt={selectedRetreat.title} className="w-full aspect-[21/9] object-cover" />
                ) : (
                  <div className="w-full aspect-[21/9] bg-stone-100 flex items-center justify-center text-stone-300 text-sm font-medium">
                    Không có hình ảnh bìa
                  </div>
                )}
                <div className="absolute top-4 left-4">
                  <span className="bg-primary/95 text-white text-[10px] font-bold px-2.5 py-1 rounded-full shadow-sm">
                    Đang mở đăng ký
                  </span>
                </div>
              </div>

              <CardContent className="py-4 px-6">
                <h2 className="font-heading text-xl sm:text-xl font-bold text-stone-850 mb-4">{selectedRetreat.title}</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-stone-600 font-semibold border-b pb-4 mb-4">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-primary shrink-0" />
                    <span>Bắt đầu: {new Date(selectedRetreat.startDate).toLocaleDateString("vi-VN", {
                      weekday: "long",
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-primary shrink-0" />
                    <span>Kết thúc: {new Date(selectedRetreat.endDate).toLocaleDateString("vi-VN", {
                      weekday: "long",
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-primary shrink-0" />
                    <span>Khởi hành: {selectedRetreat.departureTime}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-accent shrink-0" />
                    <span>Địa điểm: {selectedRetreat.location}</span>
                  </div>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-stone-500">
                    Chi phí: <strong className="text-stone-800">{selectedRetreat.cost === 0 ? "Miễn phí" : `${selectedRetreat.cost.toLocaleString("vi-VN")} đ`}</strong>
                  </span>
                  <span className="text-stone-500">
                    Đã đăng ký: <strong className="text-stone-800">{selectedRetreat.registeredCount} / {selectedRetreat.quantity}</strong> người
                  </span>
                </div>
              </CardContent>
            </Card>

            {/* Registration Form */}
            <Card className="border border-stone-200 bg-white shadow-sm">
              <CardHeader className="pb-4">
                <CardTitle className="font-heading text-lg text-neutral-800">Phiếu Đăng Ký Tham Gia</CardTitle>
                <CardDescription className="text-xs">Vui lòng hoàn thành phiếu để đạo tràng sắp xếp đón đưa và ăn nghỉ cho chu đáo.</CardDescription>
              </CardHeader>
              <form onSubmit={handleRegister}>
                <CardContent className="space-y-4">
                  {/* Row 1: Họ tên & Pháp danh */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="reg-name" className="text-xs font-semibold text-stone-700">Họ và Tên <span className="text-rose-500">*</span></Label>
                      <Input
                        id="reg-name"
                        placeholder="Nhập họ và tên..."
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="h-10 text-sm"
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="reg-dharma" className="text-xs font-semibold text-stone-700">Pháp danh (Nếu có)</Label>
                      <Input
                        id="reg-dharma"
                        placeholder="VD: Nguyện Tâm..."
                        value={dharmaName}
                        onChange={(e) => setDharmaName(e.target.value)}
                        className="h-10 text-sm"
                      />
                    </div>
                  </div>

                  {/* Row 2: SĐT & SĐT người thân */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="reg-phone" className="text-xs font-semibold text-stone-700">Số điện thoại liên lạc <span className="text-rose-500">*</span></Label>
                      <Input
                        id="reg-phone"
                        type="tel"
                        placeholder="Nhập số điện thoại..."
                        value={phoneNumber}
                        onChange={(e) => setPhoneNumber(e.target.value)}
                        className="h-10 text-sm"
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="reg-emg-phone" className="text-xs font-semibold text-stone-700">Số điện thoại người thân (Khẩn cấp)</Label>
                      <Input
                        id="reg-emg-phone"
                        type="tel"
                        placeholder="Số điện thoại liên hệ khẩn cấp..."
                        value={emergencyPhone}
                        onChange={(e) => setEmergencyPhone(e.target.value)}
                        className="h-10 text-sm"
                      />
                    </div>
                  </div>

                  {/* Row 3: CCCD, Giới tính, Năm sinh */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="reg-cccd" className="text-xs font-semibold text-stone-700">Số CCCD <span className="text-rose-500">*</span></Label>
                      <Input
                        id="reg-cccd"
                        placeholder="Nhập số căn cước..."
                        value={identityCard}
                        onChange={(e) => setIdentityCard(e.target.value)}
                        className="h-10 text-sm"
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="reg-gender" className="text-xs font-semibold text-stone-700">Giới tính</Label>
                      <select
                        id="reg-gender"
                        value={gender}
                        onChange={(e) => setGender(e.target.value)}
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 cursor-pointer border-stone-200"
                      >
                        <option value="Nam">Nam</option>
                        <option value="Nữ">Nữ</option>
                        <option value="Khác">Khác</option>
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="reg-birth" className="text-xs font-semibold text-stone-700">Năm sinh</Label>
                      <Input
                        id="reg-birth"
                        type="number"
                        min={1920}
                        max={new Date().getFullYear()}
                        value={birthYear}
                        onChange={(e) => setBirthYear(Number(e.target.value))}
                        className="h-10 text-sm"
                        required
                      />
                    </div>
                  </div>

                  {/* Điểm đón */}
                  <div className="space-y-1.5">
                    <Label htmlFor="reg-pickup" className="text-xs font-semibold text-stone-700">Chọn điểm đón xe tập trung <span className="text-rose-500">*</span></Label>
                    <select
                      id="reg-pickup"
                      value={pickupPoint}
                      onChange={(e) => setPickupPoint(e.target.value)}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer border-stone-200"
                    >
                      {selectedRetreat.pickupPoints.split("|").map((point: string, idx: number) => (
                        <option key={idx} value={point.trim()}>{point.trim()}</option>
                      ))}
                    </select>
                  </div>

                  {/* Đi cùng với ai & Mượn áo tràng */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                    <div className="space-y-1.5">
                      <Label htmlFor="reg-referral" className="text-xs font-semibold text-stone-700">Đi cùng với (Nhập số thứ tự (STT) của người đăng ký trước)</Label>
                      <Input
                        id="reg-referral"
                        placeholder="Nhập số thứ tự (STT) của thành viên..."
                        value={referralNumber}
                        onChange={(e) => setReferralNumber(e.target.value)}
                        className="h-10 text-sm"
                      />
                      {referralNumber.trim() && (() => {
                        const num = Number(referralNumber.trim());
                        const referredMember = isNaN(num) ? null : existingRegistrations.find(
                          (reg) => reg.registrationNumber === num
                        );
                        return referredMember ? (
                          <p className="text-[11px] text-emerald-600 font-semibold mt-1">
                            ✓ Thành viên đi cùng: {referredMember.fullName} {referredMember.dharmaName ? `(${referredMember.dharmaName})` : ""}
                          </p>
                        ) : (
                          <p className="text-[11px] text-rose-500 font-semibold mt-1">
                            ✗ Không tìm thấy thành viên với số thứ tự này.
                          </p>
                        );
                      })()}
                    </div>
                    <div className="flex items-center gap-2 pt-8">
                      <input
                        type="checkbox"
                        id="reg-borrow"
                        checked={borrowAoTrang}
                        onChange={(e) => setBorrowAoTrang(e.target.checked)}
                        className="h-4 w-4 rounded border-stone-300 text-primary focus:ring-primary cursor-pointer"
                      />
                      <Label htmlFor="reg-borrow" className="text-xs font-semibold text-stone-750 cursor-pointer select-none">
                        Đăng ký mượn Áo Tràng từ Đạo tràng
                      </Label>
                    </div>
                  </div>
                </CardContent>
                <CardContent className="pt-4 border-t flex justify-end gap-2 shrink-0">
                  <Button type="submit" className="bg-primary hover:bg-primary/90 text-white font-medium text-xs px-6 h-10" disabled={submitting}>
                    {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Gửi thông tin đăng ký"}
                  </Button>
                </CardContent>
              </form>
            </Card>
          </div>

          {/* Sidebar 4-col Content */}
          <div className="lg:col-span-4 flex flex-col gap-6">

            {/* List of active retreats to select if there are multiple */}
            {retreats.length > 1 && (
              <Card className="border border-stone-200 bg-white shadow-sm">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-bold flex items-center gap-1.5 text-neutral-850">
                    <Award className="h-4 w-4 text-primary" /> Khóa tu khác đang mở
                  </CardTitle>
                  <CardDescription className="text-[11px]">Click để đổi biểu mẫu đăng ký khóa tu tương ứng.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {retreats.map((r) => (
                    <button
                      key={r.id}
                      onClick={() => handleSelectRetreat(r)}
                      className={cn(
                        "w-full text-left p-3 rounded-lg border text-xs transition-all flex flex-col gap-1.5",
                        selectedRetreat.id === r.id
                          ? "border-primary bg-primary/5 font-semibold text-primary"
                          : "border-stone-100 hover:bg-stone-50"
                      )}
                    >
                      <span className="line-clamp-1">{r.title}</span>
                      <span className="text-[10px] text-stone-400 font-semibold block">
                        Ngày bắt đầu: {new Date(r.startDate).toLocaleDateString("vi-VN")}
                      </span>
                    </button>
                  ))}
                </CardContent>
              </Card>
            )}

            {/* Standard contact support widget */}
            <Card className="border border-stone-200 bg-white shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-bold flex items-center gap-1.5 text-neutral-850">
                  <Phone className="h-4 w-4 text-primary" /> Ban Tổ Chức Hỗ Trợ
                </CardTitle>
                <CardDescription className="text-[11px]">Liên hệ BTC khi gặp khó khăn về việc đăng ký.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="flex items-center gap-2 text-stone-600">
                  <Phone className="h-3.5 w-3.5 text-stone-400 shrink-0" />
                  <span>Điện thoại: 0909.xxx.xxx (Thầy hướng dẫn)</span>
                </div>
                <div className="flex items-center gap-2 text-stone-600">
                  <Mail className="h-3.5 w-3.5 text-stone-400 shrink-0" />
                  <span>Email: tuoitrevanduc@gmail.com</span>
                </div>
              </CardContent>
            </Card>

            {/* Featured Articles Widget */}
            {sidebarPosts.length > 0 && (
              <Card className="border border-stone-200 bg-white shadow-sm">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-bold flex items-center gap-1.5 text-neutral-850">
                    <BookOpen className="h-4 w-4 text-primary" /> Góc Tu Học & Chia Sẻ
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {sidebarPosts.map((post) => (
                    <div key={post.id} className="group flex gap-3 border-b border-stone-100 last:border-0 pb-3 last:pb-0">
                      {post.imageUrl && (
                        <img src={post.imageUrl} alt={post.title} className="w-12 h-12 rounded object-cover shrink-0 bg-stone-50" />
                      )}
                      <div className="overflow-hidden flex flex-col justify-center">
                        <h4 className="font-semibold text-xs text-stone-800 line-clamp-1 group-hover:text-primary transition-colors">{post.title}</h4>
                        <p className="text-[10px] text-stone-500 line-clamp-2 mt-0.5 leading-relaxed">{post.body}</p>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
