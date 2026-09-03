import React, { useState } from "react";
import { api } from "@/services/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Search, CheckCircle2, AlertCircle, Loader2, Calendar, MapPin, Clock, CreditCard } from "lucide-react";
import { cn } from "@/lib/utils";
import { Toast, type ToastMessage } from "@/components/ui/Toast";
import { SePayPaymentView } from "@/components/SePayPaymentView";

const STATUS_MAP: Record<string, { label: string; color: string; desc: string }> = {
  // Free retreat statuses
  PendingConfirmation: { label: "Chưa xác nhận", color: "bg-amber-50 text-amber-700 border-amber-200", desc: "Bạn chưa xác nhận tình trạng tham gia." },
  ConfirmedAttending: { label: "Đã xác nhận tham gia", color: "bg-emerald-50 text-emerald-700 border-emerald-200", desc: "Bạn đã xác nhận tham gia khóa tu này." },
  ConfirmedNotAttending: { label: "Đã xác nhận không tham gia", color: "bg-rose-50 text-rose-700 border-rose-200", desc: "Bạn đã xác nhận không thể tham gia khóa tu này." },
  // Paid retreat statuses
  Registered: { label: "Đăng ký, chưa đóng phí", color: "bg-sky-50 text-sky-700 border-sky-200", desc: "Đăng ký thành công. Vui lòng hoàn thành đóng phí để xác nhận suất tham gia." },
  PaidRegistered: { label: "Đã đăng ký và thanh toán", color: "bg-blue-50 text-blue-700 border-blue-200", desc: "Đăng ký và thanh toán hoàn tất. Chờ ban tổ chức xác nhận." },
  ConfirmedNotAttendingNotRefunded: { label: "Không tham gia (chưa hoàn tiền)", color: "bg-orange-50 text-orange-700 border-orange-200", desc: "Bạn sẽ không tham gia. Ban tổ chức đang xử lý hoàn tiền." },
  ConfirmedNotAttendingRefunded: { label: "Không tham gia (đã hoàn tiền)", color: "bg-stone-50 text-stone-600 border-stone-200", desc: "Không tham gia. Phí đã được hoàn trả." },
  // Legacy
  Approved: { label: "Đã duyệt", color: "bg-emerald-50 text-emerald-700 border-emerald-200", desc: "Ban tổ chức đã duyệt đăng ký của bạn." },
  Cancelled: { label: "Đã hủy", color: "bg-rose-50 text-rose-700 border-rose-200", desc: "Đăng ký đã bị hủy." },
};

interface RegistrationItem {
  id: string;
  registrationNumber: number;
  status: string;
  pickupPoint: string;
  borrowAoTrang: boolean;
  registrationTime: string;
  retreat: {
    id: string;
    title: string;
    location: string;
    startDate: string;
    endDate: string;
    departureTime: string;
    cost: number;
  };
  member: {
    fullName: string;
    dharmaName?: string;
    phoneNumber: string;
  };
}

export const RetreatStatusLookup: React.FC = () => {
  const [identityCard, setIdentityCard] = useState("");
  const [loading, setLoading] = useState(false);
  const [registrations, setRegistrations] = useState<RegistrationItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [paymentRegistration, setPaymentRegistration] = useState<any | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = (message: string, type: "success" | "error" | "info" = "success") => {
    setToast({ id: Date.now().toString(), message, type });
    setTimeout(() => setToast(null), 4500);
  };

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identityCard.trim()) return;
    setLoading(true);
    setError(null);
    setRegistrations(null);
    setPaymentRegistration(null);
    try {
      const data = await api.retreats.lookupByIdentityCard(identityCard.trim());
      setRegistrations(data);
    } catch (err: any) {
      setError(err.message || "Không tìm thấy tu sinh với số CCCD này.");
    } finally {
      setLoading(false);
    }
  };

  const handleMemberStatusUpdate = async (regId: string, newStatus: string) => {
    setUpdatingId(regId);
    try {
      await api.retreats.memberUpdateStatus(regId, identityCard.trim(), newStatus);
      showToast("Cập nhật trạng thái thành công!");
      // Refresh data
      const data = await api.retreats.lookupByIdentityCard(identityCard.trim());
      setRegistrations(data);
    } catch (err: any) {
      showToast(err.message || "Lỗi khi cập nhật trạng thái.", "error");
    } finally {
      setUpdatingId(null);
    }
  };

  const formatDate = (d: string) =>
    new Date(d).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });

  return (
    <div className="container mx-auto px-4 max-w-4xl py-10 font-sans">
      {/* Toast */}
      <Toast toast={toast} onClose={() => setToast(null)} />

      {paymentRegistration ? (
        <SePayPaymentView
          registration={paymentRegistration}
          onPaymentSuccess={async () => {
            setPaymentRegistration(null);
            showToast("Xác nhận thanh toán thành công!", "success");
            // Refresh lookup list
            if (identityCard.trim()) {
              const data = await api.retreats.lookupByIdentityCard(identityCard.trim());
              setRegistrations(data);
            }
          }}
          onCancel={() => {
            setPaymentRegistration(null);
            showToast("Bạn đã rời khỏi trang thanh toán.", "info");
          }}
          showToast={showToast}
        />
      ) : (
        <>
          {/* Header */}
      <div className="mb-8 text-center space-y-2">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-primary/10 mb-3">
          <Search className="h-7 w-7 text-primary" />
        </div>
        <h1 className="font-heading text-2xl font-bold text-stone-850">Tra Cứu Đăng Ký Khóa Tu</h1>
        <p className="text-stone-500 text-sm max-w-lg mx-auto">
          Nhập số Căn Cước Công Dân để xem trạng thái đăng ký và cập nhật xác nhận tham gia.
        </p>
      </div>

      {/* Lookup Form */}
      <Card className="border border-stone-200 bg-white shadow-sm mb-6">
        <CardContent className="pt-6">
          <form onSubmit={handleLookup} className="flex gap-3 items-end">
            <div className="flex-1 space-y-1.5">
              <Label htmlFor="lookup-cccd" className="text-xs font-semibold text-stone-700">
                Số CCCD / Căn Cước Công Dân <span className="text-rose-500">*</span>
              </Label>
              <Input
                id="lookup-cccd"
                placeholder="Nhập số căn cước công dân..."
                value={identityCard}
                onChange={(e) => setIdentityCard(e.target.value)}
                className="h-10 text-sm"
                required
              />
            </div>
            <Button
              type="submit"
              disabled={loading || !identityCard.trim()}
              className="bg-primary hover:bg-primary/90 text-white h-10 px-6 text-xs font-semibold rounded-lg flex items-center gap-2"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
              Tra cứu
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Error state */}
      {error && (
        <Card className="border border-rose-200 bg-rose-50 shadow-sm mb-6">
          <CardContent className="pt-5 pb-5 flex items-center gap-3">
            <AlertCircle className="h-5 w-5 text-rose-500 shrink-0" />
            <p className="text-rose-700 text-sm font-medium">{error}</p>
          </CardContent>
        </Card>
      )}

      {/* Results */}
      {registrations !== null && (
        <>
          {registrations.length === 0 ? (
            <Card className="border border-stone-200 bg-white shadow-sm">
              <CardContent className="pt-8 pb-8 text-center text-stone-500 text-sm">
                <Search className="h-8 w-8 mx-auto mb-3 text-stone-300" />
                <p>Không tìm thấy đăng ký nào cho CCCD này trong các khóa tu đang hoạt động.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {/* Member info header */}
              <div className="flex items-center gap-2 text-xs text-stone-500 font-medium px-1">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                Tìm thấy <strong className="text-stone-700">{registrations.length}</strong> đăng ký của{" "}
                <strong className="text-stone-700">{registrations[0]?.member?.fullName}</strong>
                {registrations[0]?.member?.dharmaName && (
                  <span>({registrations[0].member.dharmaName})</span>
                )}
              </div>

              {registrations.map((reg) => {
                const s = STATUS_MAP[reg.status] || { label: reg.status, color: "bg-stone-50 text-stone-600 border-stone-200", desc: "" };
                const isFree = reg.retreat.cost === 0;
                const isUpdating = updatingId === reg.id;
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
                  <Card key={reg.id} className="border border-stone-200 bg-white shadow-sm hover:shadow-md transition-shadow">
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <CardTitle className="font-heading text-base text-stone-850 line-clamp-1">
                            {reg.retreat.title}
                          </CardTitle>
                          <CardDescription className="text-xs mt-0.5">
                            STT của bạn: <strong className="text-primary font-bold text-sm">#{reg.registrationNumber}</strong>
                          </CardDescription>
                        </div>
                        <span className={cn("inline-flex shrink-0 px-2.5 py-1 rounded-full text-[11px] font-semibold border", s.color)}>
                          {s.label}
                        </span>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4 text-xs">
                      {/* Status description */}
                      {s.desc && (
                        <p className="text-stone-500 italic">{s.desc}</p>
                      )}

                      {/* Retreat info */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-3 bg-stone-50 rounded-lg">
                        <div className="flex items-center gap-1.5 text-stone-600">
                          <Calendar className="h-3.5 w-3.5 text-stone-400 shrink-0" />
                          <span>{formatDate(reg.retreat.startDate)} → {formatDate(reg.retreat.endDate)}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-stone-600">
                          <Clock className="h-3.5 w-3.5 text-stone-400 shrink-0" />
                          <span>Khởi hành: {reg.retreat.departureTime}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-stone-600">
                          <MapPin className="h-3.5 w-3.5 text-stone-400 shrink-0" />
                          <span>{reg.retreat.location}</span>
                        </div>
                      </div>

                      {/* Additional info */}
                      <div className="flex flex-wrap gap-3 text-stone-500">
                        <span>Điểm đón: <strong className="text-stone-700">{reg.pickupPoint}</strong></span>
                        {reg.borrowAoTrang && <span className="text-emerald-600 font-semibold">✓ Mượn áo tràng</span>}
                        {!isFree && (
                          <span>
                            Phí: <strong className="text-stone-700">{reg.retreat.cost.toLocaleString("vi-VN")}đ</strong>
                          </span>
                        )}
                        {isFree && <span className="text-emerald-600 font-semibold">Miễn phí</span>}
                      </div>

                      {/* Actions Area */}
                      {(canConfirm || needsPayment) && (
                        <div className="flex flex-wrap gap-2 pt-2 border-t border-stone-100">
                          {needsPayment ? (
                            <>
                              <p className="w-full text-amber-600 font-medium text-[11px] mb-1">Chưa thanh toán phí tham gia:</p>
                              <Button
                                size="sm"
                                onClick={() => setPaymentRegistration(reg)}
                                className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs h-8 px-4 rounded-full flex items-center gap-1.5 shadow-sm"
                              >
                                <CreditCard className="h-3.5 w-3.5" />
                                <span>Thanh toán ngay (Cổng SePay)</span>
                              </Button>
                            </>
                          ) : (
                            <>
                              <p className="w-full text-stone-400 text-[11px] mb-1">Cập nhật xác nhận tham gia:</p>
                              <Button
                                size="sm"
                                disabled={isUpdating || reg.status === "ConfirmedAttending"}
                                onClick={() => handleMemberStatusUpdate(reg.id, "ConfirmedAttending")}
                                className={cn(
                                  "text-xs h-8 px-4 rounded-full font-medium",
                                  reg.status === "ConfirmedAttending"
                                    ? "bg-emerald-600 text-white cursor-default"
                                    : "bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-600 hover:text-white"
                                )}
                              >
                                {isUpdating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "✓ Xác nhận tham gia"}
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={isUpdating || isCurrentlyNotAttending}
                                onClick={() => handleMemberStatusUpdate(reg.id, notAttendingStatus)}
                                className={cn(
                                  "text-xs h-8 px-4 rounded-full font-medium",
                                  isCurrentlyNotAttending
                                    ? "bg-rose-600 text-white border-rose-600 cursor-default"
                                    : "text-rose-600 border-rose-200 hover:bg-rose-600 hover:text-white hover:border-rose-600"
                                )}
                              >
                                {isUpdating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "✗ Xác nhận không tham gia"}
                              </Button>
                            </>
                          )}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </>
      )}
        </>
      )}
    </div>
  );
};
