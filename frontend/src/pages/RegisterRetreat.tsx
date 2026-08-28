import React, { useState, useEffect, useRef } from "react";
import { api } from "@/services/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Calendar, MapPin, Loader2, CheckCircle2, AlertCircle, Phone, Mail, Award, BookOpen, Clock, Download, Search, ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { Link } from "react-router-dom";
import { RetreatReceipt } from "@/components/RetreatReceipt";
import { LunarCalendarWidget } from "@/components/LunarCalendarWidget";
import { AdvertisementWidget } from "@/components/AdvertisementWidget";
import { Toast, type ToastMessage } from "@/components/ui/Toast";
import { SePayPaymentView } from "@/components/SePayPaymentView";

// Validation helpers
const VN_PHONE_REGEX = /^(0|\+84)(3[2-9]|5[25689]|7[06-9]|8[1-9]|9[0-9])[0-9]{7}$/;
const CURRENT_YEAR = new Date().getFullYear();
const validatePhone = (phone: string) => VN_PHONE_REGEX.test(phone.replace(/\s|-/g, ""));
const validateBirthYear = (year: number) => year >= 1900 && year <= CURRENT_YEAR - 5;

const LOOKUP_STATUS_MAP: Record<string, { label: string; color: string; desc: string }> = {
  PendingConfirmation: { label: "Chưa xác nhận", color: "bg-amber-50 text-amber-700 border-amber-200", desc: "Chưa xác nhận tình trạng tham gia." },
  ConfirmedAttending: { label: "Đã xác nhận tham gia", color: "bg-emerald-50 text-emerald-700 border-emerald-200", desc: "Đã xác nhận tham gia." },
  ConfirmedNotAttending: { label: "Đã xác nhận không tham gia", color: "bg-rose-50 text-rose-700 border-rose-200", desc: "Đã xác nhận không tham gia." },
  Registered: { label: "Đăng ký, chưa đóng phí", color: "bg-sky-50 text-sky-700 border-sky-200", desc: "Đã đăng ký, chưa đóng phí." },
  PaidRegistered: { label: "Đã đăng ký & thanh toán", color: "bg-blue-50 text-blue-700 border-blue-200", desc: "Đã hoàn thành đóng phí." },
  ConfirmedNotAttendingNotRefunded: { label: "Không tham gia (chưa hoàn tiền)", color: "bg-orange-50 text-orange-700 border-orange-200", desc: "Hủy tham gia, chờ hoàn tiền." },
  ConfirmedNotAttendingRefunded: { label: "Không tham gia (đã hoàn tiền)", color: "bg-stone-50 text-stone-600 border-stone-200", desc: "Đã hoàn tiền." },
  Approved: { label: "Đã duyệt", color: "bg-emerald-50 text-emerald-700 border-emerald-200", desc: "Đã duyệt." },
  Cancelled: { label: "Đã hủy", color: "bg-rose-50 text-rose-700 border-rose-200", desc: "Đã hủy." },
};

export const RegisterRetreat: React.FC = () => {
  const [retreats, setRetreats] = useState<any[]>([]);
  const [sidebarPosts, setSidebarPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRetreat, setSelectedRetreat] = useState<any | null>(null);

  // Ad settings for sidebar
  const [adImage, setAdImage] = useState<string | null>(null);
  const [adLink, setAdLink] = useState<string | null>(null);
  const [additionalAds, setAdditionalAds] = useState<string | null>(null);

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
  const [registrationResult, setRegistrationResult] = useState<any | null>(null);
  const [paymentRegistration, setPaymentRegistration] = useState<any | null>(null);
  const receiptRef = useRef<HTMLDivElement>(null);

  // Collapsible lookup state
  const [isLookupOpen, setIsLookupOpen] = useState(false);
  const [lookupCCCD, setLookupCCCD] = useState("");
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupResults, setLookupResults] = useState<any[] | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [updatingStatusId, setUpdatingStatusId] = useState<string | null>(null);

  const handleLookupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lookupCCCD.trim()) return;
    setLookupLoading(true);
    setLookupError(null);
    setLookupResults(null);
    try {
      const data = await api.retreats.lookupByIdentityCard(lookupCCCD.trim());
      setLookupResults(data);
    } catch (err: any) {
      setLookupError(err.message || "Không tìm thấy thông tin đăng ký cho CCCD này.");
    } finally {
      setLookupLoading(false);
    }
  };

  const handleMemberStatusUpdate = async (regId: string, newStatus: string) => {
    setUpdatingStatusId(regId);
    try {
      await api.retreats.memberUpdateStatus(regId, lookupCCCD.trim(), newStatus);
      showToast("Cập nhật trạng thái tham gia thành công!");
      const data = await api.retreats.lookupByIdentityCard(lookupCCCD.trim());
      setLookupResults(data);
    } catch (err: any) {
      showToast(err.message || "Không thể cập nhật trạng thái.", "error");
    } finally {
      setUpdatingStatusId(null);
    }
  };

  const downloadReceipt = async () => {
    if (!receiptRef.current || !registrationResult) return;
    try {
      const html2canvas = (await import("html2canvas")).default;
      const canvas = await html2canvas(receiptRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: null,
        logging: false,
      });
      const link = document.createElement("a");
      link.download = `bien-nhan-dang-ky-${registrationResult.registrationNumber}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    } catch (e) {
      console.error("Failed to download receipt", e);
    }
  };

  // Alert toast
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = (message: string, type: "success" | "error" | "info" = "success") => {
    setToast({ id: Date.now().toString(), message, type });
    setTimeout(() => setToast(null), 4500);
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
      setSidebarPosts(postsData.slice(0, 5)); // Display top 5 posts in the sidebar

      // Load ad settings
      try {
        const settings = await api.systemSettings.getAll();
        setAdImage(settings["HomepageAdImage"] || null);
        setAdLink(settings["HomepageAdLink"] || null);
        setAdditionalAds(settings["HomepageAdImagesJson"] || null);
      } catch (_) { /* ad settings are optional */ }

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
      const registrations = await api.retreats.getPublicRegistrations(retreat.id);
      setExistingRegistrations(registrations);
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
    if (!validatePhone(phoneNumber)) {
      showToast("Số điện thoại không hợp lệ. Vui lòng nhập đúng định dạng số điện thoại Việt Nam (VD: 0912345678).", "error");
      return;
    }
    if (emergencyPhone.trim() && !validatePhone(emergencyPhone)) {
      showToast("Số điện thoại người thân không hợp lệ. Vui lòng nhập đúng định dạng số điện thoại Việt Nam.", "error");
      return;
    }
    if (!validateBirthYear(Number(birthYear))) {
      showToast(`Năm sinh không hợp lệ. Vui lòng nhập năm sinh từ 1900 đến ${CURRENT_YEAR - 5}.`, "error");
      return;
    }

    const referredNumberValue = Number(referralNumber.trim());
    const referredMember = referralNumber.trim()
      ? existingRegistrations.find((reg) => (reg.registrationNumber === referredNumberValue || reg.RegistrationNumber === referredNumberValue))
      : null;

    setSubmitting(true);
    try {
      const res = await api.retreats.register(selectedRetreat.id, {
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

      fetchData(); // Reload stats and count
      try {
        const freshRegs = await api.retreats.getPublicRegistrations(selectedRetreat.id);
        setExistingRegistrations(freshRegs);
      } catch (err) {
        console.error("Error refreshing registrations list", err);
      }

      // Check if retreat has a fee
      const isFeeRetreat = selectedRetreat.cost > 0;
      if (isFeeRetreat) {
        setPaymentRegistration(res);
        showToast("Đã khởi tạo đăng ký. Vui lòng hoàn tất thanh toán để nhận biên nhận!", "info");
      } else {
        setRegistrationResult(res);
        showToast("Đăng ký tham gia khóa tu thành công!", "success");
      }
    } catch (err: any) {
      console.error("Error registering retreat", err);
      showToast(err.message || "Lỗi khi đăng ký khóa tu. Vui lòng thử lại!", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-10 font-sans">
      {/* Fixed Top-Right Toast Alert */}
      <Toast toast={toast} onClose={() => setToast(null)} />

      {paymentRegistration ? (
        <SePayPaymentView
          registration={paymentRegistration}
          onPaymentSuccess={(updatedReg) => {
            setPaymentRegistration(null);
            const fullReg = {
              ...paymentRegistration,
              ...updatedReg,
              retreat: updatedReg?.retreat || updatedReg?.Retreat || paymentRegistration?.retreat || selectedRetreat,
              member: updatedReg?.member || updatedReg?.Member || paymentRegistration?.member || { fullName, dharmaName }
            };
            setRegistrationResult(fullReg);
            showToast("Xác nhận thanh toán thành công! Đây là biên nhận của bạn.", "success");
          }}
          onCancel={() => {
            setPaymentRegistration(null);
            showToast("Bạn đã rời khỏi trang thanh toán. Thông tin đã lưu ở trạng thái chưa thanh toán.", "info");
          }}
          showToast={showToast}
        />
      ) : loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <div className="h-64 rounded-xl bg-stone-100 animate-pulse" />
            <div className="h-96 rounded-xl bg-stone-100 animate-pulse" />
          </div>
          <div className="space-y-6">
            <div className="h-48 rounded-xl bg-stone-100 animate-pulse" />
            <div className="h-64 rounded-xl bg-stone-100 animate-pulse" />
          </div>
        </div>
      ) : retreats.length === 0 ? (
        /* Empty/404 state in 8:4 layout */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-in fade-in duration-300">
          {/* Main 8-col Content: Empty State */}
          <div className="lg:col-span-2 flex flex-col items-center justify-center py-20 border border-dashed rounded-2xl bg-white shadow-sm gap-5 text-center px-6">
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

          {/* Sidebar – sticky like SinglePost */}
          <div className="w-full flex flex-col gap-8 lg:sticky lg:top-24 lg:self-start">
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
            <LunarCalendarWidget />
            <AdvertisementWidget imageUrl={adImage} linkUrl={adLink} additionalAds={additionalAds} />
          </div>
        </div>
      ) : (
        /* Standard 2:1 Active Content Layout – matches SinglePost */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-in fade-in duration-300">

          {/* Main Content (2 cols) */}
          <div className="lg:col-span-2 flex flex-col gap-6">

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
                </div>
              </CardContent>
            </Card>

            {/* === Biểu mẫu Tra cứu Đăng ký (Collapsible - Nằm giữa Poster thông tin & Form đăng ký) === */}
            <Card className="border border-emerald-200/80 bg-emerald-50/30 shadow-sm overflow-hidden transition-all">
              <button
                type="button"
                onClick={() => setIsLookupOpen(!isLookupOpen)}
                className="w-full px-5 py-3.5 flex items-center justify-between hover:bg-emerald-100/40 transition-colors text-left"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-emerald-100 text-emerald-800 shrink-0">
                    <Search className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-stone-800">Tra cứu & Cập nhật trạng thái đăng ký</h3>
                    <p className="text-xs text-stone-500">Đã đăng ký trước đó? Nhập CCCD để kiểm tra số báo danh hoặc xác nhận tham gia</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded-full">
                    {isLookupOpen ? "Thu gọn" : "Mở tra cứu"}
                  </span>
                  {isLookupOpen ? (
                    <ChevronUp className="h-4 w-4 text-emerald-700" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-emerald-700" />
                  )}
                </div>
              </button>

              {isLookupOpen && (
                <CardContent className="pt-4 pb-5 px-5 border-t border-emerald-100 bg-white space-y-4">
                  <form onSubmit={handleLookupSubmit} className="flex flex-col sm:flex-row gap-3 items-end">
                    <div className="flex-1 space-y-1.5 w-full">
                      <Label htmlFor="reg-lookup-cccd" className="text-xs font-semibold text-stone-700">
                        Số Căn Cước Công Dân (CCCD) <span className="text-rose-500">*</span>
                      </Label>
                      <Input
                        id="reg-lookup-cccd"
                        placeholder="Nhập số CCCD đã dùng khi đăng ký..."
                        value={lookupCCCD}
                        onChange={(e) => setLookupCCCD(e.target.value)}
                        className="h-10 text-sm"
                        required
                      />
                    </div>
                    <Button
                      type="submit"
                      disabled={lookupLoading || !lookupCCCD.trim()}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white h-10 px-6 text-xs font-semibold rounded-lg flex items-center gap-2 w-full sm:w-auto"
                    >
                      {lookupLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                      Tra cứu
                    </Button>
                  </form>

                  {lookupError && (
                    <div className="flex items-center gap-2 p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700 font-medium">
                      <AlertCircle className="h-4 w-4 text-rose-500 shrink-0" />
                      <span>{lookupError}</span>
                    </div>
                  )}

                  {lookupResults !== null && (
                    <div className="space-y-3 pt-2">
                      {lookupResults.length === 0 ? (
                        <div className="p-4 text-center text-xs text-stone-500 bg-stone-50 rounded-lg border border-stone-200">
                          Không tìm thấy thông tin đăng ký nào phù hợp với CCCD này.
                        </div>
                      ) : (
                        <div className="space-y-3">
                          <div className="text-xs text-stone-600 font-semibold flex items-center gap-1.5">
                            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                            Tìm thấy {lookupResults.length} đăng ký của tu sinh <span className="text-stone-850 font-bold">{lookupResults[0]?.member?.fullName}</span>:
                          </div>
                          {lookupResults.map((reg: any) => {
                            const stInfo = LOOKUP_STATUS_MAP[reg.status] || { label: reg.status, color: "bg-stone-100 text-stone-700", desc: "" };
                            const isUpdating = updatingStatusId === reg.id;

                            const isFree = reg.retreat?.cost === 0;
                            let canConfirm = false;
                            if (isFree) {
                              canConfirm = ["PendingConfirmation", "ConfirmedAttending", "ConfirmedNotAttending"].includes(reg.status);
                            } else {
                              canConfirm = ["PaidRegistered", "ConfirmedAttending", "ConfirmedNotAttendingNotRefunded", "ConfirmedNotAttendingRefunded"].includes(reg.status);
                            }
                            const needsPayment = !isFree && reg.status === "Registered";
                            const notAttendingStatus = isFree ? "ConfirmedNotAttending" : "ConfirmedNotAttendingNotRefunded";
                            const isCurrentlyNotAttending = reg.status === "ConfirmedNotAttending" || reg.status === "ConfirmedNotAttendingNotRefunded" || reg.status === "ConfirmedNotAttendingRefunded";

                            return (
                              <div key={reg.id} className="p-3.5 bg-stone-50/80 rounded-xl border border-stone-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                                <div className="space-y-1">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="font-bold text-sm text-stone-850">{reg.retreat?.title}</span>
                                    <span className="bg-primary/10 text-primary text-[11px] font-bold px-2 py-0.5 rounded-full">
                                      STT #{reg.registrationNumber}
                                    </span>
                                  </div>
                                  <p className="text-xs text-stone-500">
                                    Điểm đón: <strong className="text-stone-700">{reg.pickupPoint}</strong> | Áo tràng: <strong className="text-stone-700">{reg.borrowAoTrang ? "Mượn" : "Tự chuẩn bị"}</strong>
                                  </p>
                                  <div className="pt-1">
                                    <span className={cn("text-[11px] font-semibold px-2.5 py-0.5 rounded-full border inline-block", stInfo.color)}>
                                    </span>
                                  </div>
                                </div>

                                {/* Actions Area */}
                                  {(canConfirm || needsPayment) && (
                                    <div className="flex items-center gap-2 pt-2 sm:pt-0 shrink-0 w-full sm:w-auto">
                                      {needsPayment ? (
                                        <Button
                                          type="button"
                                          size="sm"
                                          onClick={() => {
                                            setPaymentRegistration(reg);
                                            setIsLookupOpen(false);
                                          }}
                                          className="bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] h-8 px-3 rounded-lg flex-1 sm:flex-initial"
                                        >
                                          💳 Thanh toán ngay (Cổng SePay)
                                        </Button>
                                      ) : (
                                        <>
                                          <Button
                                            type="button"
                                            size="sm"
                                            disabled={isUpdating || reg.status === "ConfirmedAttending"}
                                            onClick={() => handleMemberStatusUpdate(reg.id, "ConfirmedAttending")}
                                            className={cn(
                                              "text-[11px] h-8 px-3 rounded-lg flex-1 sm:flex-initial",
                                              reg.status === "ConfirmedAttending"
                                                ? "bg-emerald-600 text-white cursor-default"
                                                : "bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-600 hover:text-white"
                                            )}
                                          >
                                            {isUpdating ? <Loader2 className="h-3 w-3 animate-spin" /> : "✓ Xác nhận Tham Gia"}
                                          </Button>
                                          <Button
                                            type="button"
                                            size="sm"
                                            variant="outline"
                                            disabled={isUpdating || isCurrentlyNotAttending}
                                            onClick={() => handleMemberStatusUpdate(reg.id, notAttendingStatus)}
                                            className={cn(
                                              "text-[11px] h-8 px-3 rounded-lg flex-1 sm:flex-initial",
                                              isCurrentlyNotAttending
                                                ? "bg-rose-600 text-white border-rose-600 cursor-default"
                                                : "text-rose-600 border-rose-200 hover:bg-rose-600 hover:text-white hover:border-rose-600"
                                            )}
                                          >
                                            {isUpdating ? <Loader2 className="h-3 w-3 animate-spin" /> : "✗ Báo Không Tham Gia"}
                                          </Button>
                                        </>
                                      )}
                                    </div>
                                  )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              )}
            </Card>

            {registrationResult ? (
              /* === Biên nhận đăng ký thành công === */
              <div className="flex flex-col items-center gap-4">
                {/* Receipt design */}
                <div className="overflow-hidden rounded-2xl shadow-xl w-full" style={{ maxWidth: "800px" }}>
                  <div className="overflow-x-auto">
                    <RetreatReceipt
                      ref={receiptRef}
                      registrationNumber={registrationResult.registrationNumber}
                      retreatTitle={registrationResult.retreat?.title || selectedRetreat?.title || ""}
                      location={registrationResult.retreat?.location || selectedRetreat?.location || ""}
                      startDate={registrationResult.retreat?.startDate || selectedRetreat?.startDate || ""}
                      endDate={registrationResult.retreat?.endDate || selectedRetreat?.endDate || ""}
                      departureTime={registrationResult.retreat?.departureTime || selectedRetreat?.departureTime || ""}
                      memberName={registrationResult.member?.fullName || fullName}
                      dharmaName={registrationResult.member?.dharmaName || dharmaName || undefined}
                    />
                  </div>
                </div>

                {/* Notes from BTC if any */}
                {registrationResult.retreat?.notes && (
                  <div className="bg-amber-50/80 backdrop-blur-sm rounded-xl border border-amber-200 p-4 w-full space-y-2 text-left shadow-sm">
                    <h3 className="font-bold text-amber-800 flex items-center gap-1.5 text-xs">
                      <AlertCircle className="h-4 w-4 text-amber-600" /> Lưu ý từ Ban Tổ Chức
                    </h3>
                    <div
                      className="text-stone-600 text-xs leading-relaxed html-content"
                      dangerouslySetInnerHTML={{ __html: registrationResult.retreat.notes }}
                    />
                  </div>
                )}

                {/* Action buttons */}
                <div className="flex flex-wrap gap-3 justify-center pt-1">
                  <Button
                    type="button"
                    onClick={downloadReceipt}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-full px-6 text-xs h-9 flex items-center gap-2 shadow-md"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Tải biên nhận
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setRegistrationResult(null);
                      setFullName("");
                      setDharmaName("");
                      setPhoneNumber("");
                      setEmergencyPhone("");
                      setIdentityCard("");
                      setGender("Nam");
                      setBirthYear(new Date().getFullYear() - 20);
                      setBorrowAoTrang(false);
                      setReferralNumber("");
                      fetchData();
                    }}
                    className="border-stone-300 text-stone-700 hover:bg-stone-50 rounded-full px-6 text-xs h-9"
                  >
                    Đăng ký tham gia cho thành viên mới
                  </Button>
                </div>
              </div>
            ) : (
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
                            (reg) => (reg.registrationNumber === num || reg.RegistrationNumber === num)
                          );
                          if (referredMember) {
                            const name = referredMember.fullName || referredMember.FullName;
                            const dName = referredMember.dharmaName || referredMember.DharmaName;
                            return (
                              <p className="text-[11px] text-emerald-600 font-semibold mt-1">
                                ✓ Thành viên đi cùng: {name} {dName ? `(${dName})` : ""}
                              </p>
                            );
                          }
                          return (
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
            )}
          </div>

          {/* Sidebar (1 col) – sticky like SinglePost */}
          <div className="w-full flex flex-col gap-8 lg:sticky lg:top-24 lg:self-start">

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
            <LunarCalendarWidget />
            <AdvertisementWidget imageUrl={adImage} linkUrl={adLink} additionalAds={additionalAds} />
          </div>
        </div>
      )}
    </div>
  );
};
