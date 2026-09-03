import React, { useState, useEffect, useRef } from "react";
import { api } from "@/services/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Loader2, Copy, Check, QrCode, AlertCircle, ArrowLeft, ShieldCheck, CreditCard } from "lucide-react";

interface SePayPaymentViewProps {
  registration: any;
  onPaymentSuccess: (updatedReg: any) => void;
  onCancel: () => void;
  showToast?: (message: string, type?: "success" | "error" | "info") => void;
}

export const SePayPaymentView: React.FC<SePayPaymentViewProps> = ({
  registration,
  onPaymentSuccess,
  onCancel,
  showToast,
}) => {
  const [bankInfo, setBankInfo] = useState<{ bankName: string; accountNumber: string; accountName: string }>({
    bankName: import.meta.env.VITE_SEPAY_BANK_NAME || "MBBank",
    accountNumber: import.meta.env.VITE_SEPAY_ACCOUNT_NO || "0333333333",
    accountName: import.meta.env.VITE_SEPAY_ACCOUNT_NAME || "CHUA VAN DUC",
  });

  const [copiedField, setCopiedField] = useState<string | null>(null);

  const [polling, setPolling] = useState(true);
  const [showExitConfirm, setShowExitConfirm] = useState(false);

  const retreat = registration?.retreat || registration?.Retreat || {};
  const member = registration?.member || registration?.Member || {};
  const regNumber = registration?.registrationNumber || registration?.RegistrationNumber || 0;
  const cost = retreat?.cost ?? retreat?.Cost ?? 0;
  const retreatCode = (retreat?.retreatCode || retreat?.RetreatCode || "SEPAY").trim();
  const transferContent = `PAY ${retreatCode} ${regNumber}`;

  const onPaymentSuccessRef = useRef(onPaymentSuccess);
  useEffect(() => {
    onPaymentSuccessRef.current = onPaymentSuccess;
  }, [onPaymentSuccess]);

  // Fetch config from backend if available
  useEffect(() => {
    let isMounted = true;
    api.sepay
      .getConfig()
      .then((cfg) => {
        if (isMounted && cfg) {
          setBankInfo({
            bankName: cfg.bankName || bankInfo.bankName,
            accountNumber: cfg.accountNumber || bankInfo.accountNumber,
            accountName: cfg.accountName || bankInfo.accountName,
          });
        }
      })
      .catch(() => { });
    return () => {
      isMounted = false;
    };
  }, []);

  // Browser beforeunload handler to warn tu sinh when trying to F5 or leave tab
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "Bạn có chắc chắn muốn rời khỏi trang thanh toán? Bạn có thể tra cứu và thanh toán lại sau.";
      return e.returnValue;
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, []);

  // Polling check status every 4 seconds
  useEffect(() => {
    if (!polling || !registration?.id) return;

    const interval = setInterval(async () => {
      try {
        const res = await api.sepay.checkStatus(registration.id);
        if (res.isPaid) {
          setPolling(false);
          if (showToast) showToast("Xác nhận thanh toán thành công!", "success");
          onPaymentSuccessRef.current(res.registration || registration);
        }
      } catch (err) {
        // Silent error during background polling
      }
    }, 10000);

    return () => clearInterval(interval);
  }, [polling, registration?.id, showToast]);



  const handleCopy = (text: string, fieldName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    if (showToast) showToast(`Đã chép ${fieldName}`, "success");
    setTimeout(() => setCopiedField(null), 2000);
  };

  // SePay VietQR image URL
  const qrUrl = `https://qr.sepay.vn/img?bank=${encodeURIComponent(
    bankInfo.bankName
  )}&acc=${encodeURIComponent(bankInfo.accountNumber)}&template=compact&amount=${cost}&des=${encodeURIComponent(
    transferContent
  )}`;

  return (
    <div className="w-full max-w-3xl mx-auto font-sans animate-in fade-in zoom-in-95 duration-300">
      <Card className="border border-stone-200 bg-white shadow-xl overflow-hidden rounded-2xl">
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-800 via-emerald-700 to-teal-800 text-white p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 bg-emerald-950/40 text-emerald-200 border border-emerald-500/30 text-xs px-3 py-1 rounded-full font-semibold mb-2">
                <CreditCard className="h-3.5 w-3.5" />
                <span>Cổng Thanh Toán SePay</span>
              </div>
              <h2 className="font-heading text-xl sm:text-2xl font-bold text-white">{retreat.title || "Khóa Tu Học"}</h2>
              <p className="text-emerald-100/90 text-xs mt-1">
                Tu sinh: <strong className="text-white font-bold">{member.fullName}</strong> | STT:{" "}
                <strong className="text-amber-300 font-bold">#{regNumber}</strong>
              </p>
            </div>
            <div className="text-left sm:text-right bg-white/10 backdrop-blur-md p-4 rounded-xl border border-white/15">
              <span className="text-[11px] text-emerald-200 block">Số tiền cần thanh toán</span>
              <span className="text-2xl sm:text-3xl font-extrabold text-amber-300">
                {cost.toLocaleString("vi-VN")} đ
              </span>
            </div>
          </div>
        </div>

        <CardContent className="p-6 sm:p-8 space-y-6">
          {/* Instructions Notice */}
          <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-3 text-xs text-amber-900 leading-relaxed">
            <AlertCircle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <strong className="font-bold block mb-0.5">Lưu ý quan trọng khi quét mã QR thanh toán:</strong>
              Vui lòng giữ nguyên <strong>Nội dung chuyển khoản ({transferContent})</strong> để hệ thống tự động xác nhận ngay lập tức sau khi giao dịch thành công.
            </div>
          </div>

          {/* Main Grid: QR Code & Account Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
            {/* VietQR Code Box */}
            <div className="flex flex-col items-center justify-center p-6 bg-stone-50 border border-stone-200 rounded-2xl text-center space-y-3">
              <div className="relative group p-3 bg-white rounded-xl border border-stone-200 shadow-md">
                <img
                  src={qrUrl}
                  alt="Mã QR Thanh Toán SePay"
                  className="w-52 h-52 sm:w-60 sm:h-60 object-contain rounded-lg"
                />
              </div>
              <div className="flex items-center gap-2 text-xs text-stone-500 font-medium pt-1">
                <QrCode className="h-4 w-4 text-emerald-600" />
                <span>Mở App Ngân hàng bất kỳ để quét QR</span>
              </div>
            </div>

            {/* Manual Bank Account Details */}
            <div className="space-y-4 text-xs">
              <h3 className="font-bold text-stone-800 text-sm flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                Thông tin chuyển khoản thủ công
              </h3>

              {/* Ngân hàng */}
              <div className="p-3 bg-stone-50 rounded-xl border border-stone-200 flex justify-between items-center">
                <div>
                  <span className="text-stone-400 block text-[10px]">Ngân hàng</span>
                  <span className="font-bold text-stone-800 text-sm">{bankInfo.bankName}</span>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => handleCopy(bankInfo.bankName, "tên ngân hàng")}
                  className="h-8 px-2.5 text-[11px] text-emerald-700 hover:bg-emerald-50"
                >
                  {copiedField === "tên ngân hàng" ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                </Button>
              </div>

              {/* Số tài khoản */}
              <div className="p-3 bg-stone-50 rounded-xl border border-stone-200 flex justify-between items-center">
                <div>
                  <span className="text-stone-400 block text-[10px]">Số tài khoản</span>
                  <span className="font-bold text-stone-900 text-base tracking-wider">{bankInfo.accountNumber}</span>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => handleCopy(bankInfo.accountNumber, "số tài khoản")}
                  className="h-8 px-2.5 text-[11px] text-emerald-700 hover:bg-emerald-50"
                >
                  {copiedField === "số tài khoản" ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                </Button>
              </div>

              {/* Chủ tài khoản */}
              <div className="p-3 bg-stone-50 rounded-xl border border-stone-200 flex justify-between items-center">
                <div>
                  <span className="text-stone-400 block text-[10px]">Chủ tài khoản</span>
                  <span className="font-bold text-stone-800 text-xs uppercase">{bankInfo.accountName}</span>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => handleCopy(bankInfo.accountName, "tên chủ tài khoản")}
                  className="h-8 px-2.5 text-[11px] text-emerald-700 hover:bg-emerald-50"
                >
                  {copiedField === "tên chủ tài khoản" ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                </Button>
              </div>

              {/* Số tiền */}
              <div className="p-3 bg-stone-50 rounded-xl border border-stone-200 flex justify-between items-center">
                <div>
                  <span className="text-stone-400 block text-[10px]">Số tiền</span>
                  <span className="font-bold text-emerald-700 text-sm">{cost.toLocaleString("vi-VN")} VNĐ</span>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => handleCopy(cost.toString(), "số tiền")}
                  className="h-8 px-2.5 text-[11px] text-emerald-700 hover:bg-emerald-50"
                >
                  {copiedField === "số tiền" ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                </Button>
              </div>

              {/* Nội dung chuyển khoản */}
              <div className="p-3.5 bg-emerald-50/80 rounded-xl border border-emerald-200 flex justify-between items-center shadow-sm">
                <div>
                  <span className="text-emerald-800 font-semibold block text-[10px]">Nội dung chuyển khoản (Bắt buộc)</span>
                  <span className="font-bold text-emerald-950 text-base">{transferContent}</span>
                </div>
                <Button
                  size="sm"
                  onClick={() => handleCopy(transferContent, "nội dung chuyển khoản")}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white h-8 px-3 text-xs font-medium rounded-lg flex items-center gap-1.5 shadow-sm"
                >
                  {copiedField === "nội dung chuyển khoản" ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>Copy</span>
                </Button>
              </div>
            </div>
          </div>

          {/* Status Indicator & Action buttons */}
          <div className="pt-4 border-t border-stone-200 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2.5 text-xs text-stone-600">
              <Loader2 className="h-4 w-4 animate-spin text-emerald-600 shrink-0" />
              <span>Đang lắng nghe thanh toán tự động...</span>
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowExitConfirm(true)}
                className="border-stone-300 text-stone-600 hover:bg-stone-100 text-xs h-10 px-4 rounded-xl w-full sm:w-auto"
              >
                <ArrowLeft className="h-3.5 w-3.5 mr-1.5" />
                Rời trang thanh toán
              </Button>
            </div>

          </div>
        </CardContent>
      </Card>

      {/* Exit Confirmation Modal */}
      {showExitConfirm && (
        <div className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4 border border-stone-200">
            <div className="flex items-center gap-3 text-rose-600">
              <div className="p-2 bg-rose-100 rounded-full">
                <AlertCircle className="h-6 w-6" />
              </div>
              <h3 className="font-bold text-stone-850 text-base">Xác nhận rời trang thanh toán?</h3>
            </div>
            <p className="text-xs text-stone-600 leading-relaxed">
              Thông tin đăng ký của bạn đã được lưu lại với trạng thái{" "}
              <strong className="text-stone-800">"Đăng ký, chưa thanh toán"</strong>. Bạn có thể tra cứu số CCCD bất cứ lúc nào để tiếp tục thanh toán hoàn tất.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowExitConfirm(false)}
                className="text-xs rounded-xl h-9 px-4"
              >
                Ở lại thanh toán
              </Button>
              <Button
                type="button"
                onClick={onCancel}
                className="bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-xl h-9 px-4"
              >
                Xác nhận rời đi
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
