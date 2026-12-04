import React, { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Printer, X, ChevronLeft, ChevronRight, Sliders, RotateCcw,
  FileText, AlertCircle,
  ReceiptText
} from "lucide-react";

const THIEN_CAN = ["Canh", "Tân", "Nhâm", "Quý", "Giáp", "Ất", "Bính", "Đinh", "Mậu", "Kỷ"];
const DIA_CHI = ["Thân", "Dậu", "Tuất", "Hợi", "Tý", "Sửu", "Dần", "Mão", "Thìn", "Tỵ", "Ngọ", "Mùi"];

function getCanChi(year: number): string {
  return `${THIEN_CAN[year % 10]} ${DIA_CHI[year % 12]}`;
}

function getDefaultQuyYDate(date = new Date()): string {
  try {
    const solarYear = date.getFullYear();
    const solarMonth = date.getMonth() + 1;
    const solarDay = date.getDate();
    const phatLich = solarYear + 544;

    const formatter = new Intl.DateTimeFormat("vi-VN-u-ca-chinese", {
      day: "numeric",
      month: "numeric",
    });
    const parts = formatter.formatToParts(date);
    let lDay = "", lMonth = "";
    parts.forEach((p) => {
      if (p.type === "day") lDay = p.value;
      if (p.type === "month") lMonth = p.value;
    });
    const canChi = getCanChi(solarYear);

    const lDayStr = lDay ? String(lDay).padStart(2, "0") : "...";
    const lMonthStr = lMonth ? String(lMonth).padStart(2, "0") : "...";
    const sDayStr = String(solarDay).padStart(2, "0");
    const sMonthStr = String(solarMonth).padStart(2, "0");

    return `Phật lịch ${phatLich}, ngày ${sDayStr} tháng ${sMonthStr} năm ${solarYear} (nhằm ngày ${lDayStr} tháng ${lMonthStr} năm ${canChi})`;
  } catch {
    return `Phật lịch ${date.getFullYear() + 544}, ngày ${date.getDate()} tháng ${date.getMonth() + 1} năm ${date.getFullYear()}`;
  }
}

const isFemaleGender = (gender?: string) => {
  if (!gender) return false;
  const g = gender.trim().toLowerCase();
  return g === "nữ" || g === "nu" || g === "female";
};

const getDharmaPrefix = (gender?: string) => {
  return isFemaleGender(gender) ? "Tín" : "Nguyện";
};

const formatFullDharmaName = (prefix: string, suffix: string) => {
  const trimmed = suffix.trim();
  if (!trimmed) return prefix;
  return `${prefix} ${trimmed}`;
};

const getDharmaNameForSub = (sub: any, dharmaSuffixes: Record<string, string>) => {
  const prefix = getDharmaPrefix(sub.gender);
  if (dharmaSuffixes[sub.id] !== undefined) {
    return formatFullDharmaName(prefix, dharmaSuffixes[sub.id]);
  }
  if (!sub.dharmaName || !sub.dharmaName.trim()) {
    return prefix;
  }
  const cleaned = sub.dharmaName.trim();
  if (cleaned.startsWith("Tín ") || cleaned.startsWith("Nguyện ")) {
    return cleaned;
  }
  return `${prefix} ${cleaned}`;
};

const getAgeText = (birthYear?: number | string | null) => {
  if (!birthYear) return "... tuổi";
  const y = typeof birthYear === "number" ? birthYear : parseInt(birthYear, 10);
  if (isNaN(y) || y <= 1900 || y > new Date().getFullYear()) return "... tuổi";
  const currentYear = new Date().getFullYear();
  return `${currentYear - y} tuổi`;
};

interface QuyYPrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  form: any;
  submissions: any[];
  selectedSubmissionId?: string | null;
  dharmaSuffixes?: Record<string, string>;
}

export const QuyYPrintModal: React.FC<QuyYPrintModalProps> = ({
  isOpen,
  onClose,
  form,
  submissions,
  selectedSubmissionId,
  dharmaSuffixes = {},
}) => {
  const [printScope, setPrintScope] = useState<"current" | "all" | "approved">("current");
  const [currentIndex, setCurrentIndex] = useState(0);
  const [previewIndex, setPreviewIndex] = useState(0);

  // Settings with sensible defaults matching requirements
  const [topOffsetCm, setTopOffsetCm] = useState(10.5); // "chiều cao từ trên xuống dòng 1 là 10.5cm"
  const [leftOffsetCm, setLeftOffsetCm] = useState(3.5); // Left alignment
  const [gapLine23Cm, setGapLine23Cm] = useState(1.0); // "cách 1cm dòng 3"
  const [gapLine34Cm, setGapLine34Cm] = useState(1.0); // khoảng cách dòng 3 và 4
  const [fontSizePt, setFontSizePt] = useState(14); // 14pt (approx 0.5cm / 5mm)
  const [tabWidthCm, setTabWidthCm] = useState(1.2);
  const [line3Custom, setLine3Custom] = useState("");

  const printIframeRef = useRef<HTMLIFrameElement | null>(null);

  // Initialize line 3 with form.quyYDate or default
  useEffect(() => {
    if (form?.quyYDate && form.quyYDate.trim()) {
      setLine3Custom(form.quyYDate.trim());
    } else {
      setLine3Custom(getDefaultQuyYDate());
    }
  }, [form]);

  // Handle selected submission on open
  useEffect(() => {
    if (!isOpen) return;

    if (selectedSubmissionId) {
      const idx = submissions.findIndex((s) => s.id === selectedSubmissionId);
      if (idx !== -1) {
        setCurrentIndex(idx);
        setPrintScope("current");
        return;
      }
    }

    if (submissions.length > 0) {
      setCurrentIndex(0);
      setPrintScope("all");
    }
  }, [isOpen, selectedSubmissionId, submissions]);

  useEffect(() => {
    setPreviewIndex(0);
  }, [printScope, isOpen]);

  if (!isOpen) return null;

  const approvedSubmissions = submissions.filter((s) => s.status === "Approved");

  // Determine list of items to print
  const getItemsToPrint = () => {
    if (printScope === "current") {
      const current = submissions[currentIndex];
      return current ? [current] : [];
    }
    if (printScope === "all") {
      return submissions;
    }
    return approvedSubmissions;
  };

  const previewItems = getItemsToPrint();
  const safePreviewIndex = previewItems.length > 0 ? Math.min(previewIndex, previewItems.length - 1) : 0;
  const currentPreviewSub = previewItems[safePreviewIndex] || null;

  const handleNext = () => {
    if (safePreviewIndex < previewItems.length - 1) {
      setPreviewIndex(safePreviewIndex + 1);
    }
  };

  const handlePrev = () => {
    if (safePreviewIndex > 0) {
      setPreviewIndex(safePreviewIndex - 1);
    }
  };

  const handleResetSettings = () => {
    setTopOffsetCm(10.5);
    setLeftOffsetCm(3.5);
    setGapLine23Cm(1.0);
    setGapLine34Cm(1.0);
    setFontSizePt(14);
    setTabWidthCm(1.2);
    if (form?.quyYDate && form.quyYDate.trim()) {
      setLine3Custom(form.quyYDate.trim());
    } else {
      setLine3Custom(getDefaultQuyYDate());
    }
  };

  const handleExecutePrint = () => {
    const items = getItemsToPrint();
    if (items.length === 0) {
      alert("Không có bản đăng ký nào phù hợp để in.");
      return;
    }

    // Build print HTML pages
    const pagesHtml = items
      .map((sub) => {
        const fullName = (sub.fullName || "").toUpperCase();
        const ageText = getAgeText(sub.birthYear);
        const dharmaName = getDharmaNameForSub(sub, dharmaSuffixes);
        const address = sub.address || "";
        const line3Text = line3Custom.trim() || (form?.quyYDate && form.quyYDate.trim()) || getDefaultQuyYDate();
        const stt = sub.registrationNumber || sub._stt || (submissions.findIndex((s) => s.id === sub.id) + 1 || 1);

        return `
          <div class="cert-page">
            <div class="content-box">
              <table class="certificate-lines">
                <colgroup>
                  <col class="label-column" />
                  <col />
                </colgroup>
                <tbody>
                  <tr class="line-1">
                    <td>Nay đệ tử:</td>
                    <td>
                      <span class="bold">${fullName}</span>
                      <span class="tab"></span>
                      <span class="bold">${ageText}</span>
                      <span class="tab"></span>
                      <span>Pháp danh: <strong class="bold" style="text-transform: uppercase;">${dharmaName}</strong></span>
                    </td>
                  </tr>
                  <tr class="line-2">
                    <td class="bold">Ngụ tại:</td>
                    <td class="bold">${address}</td>
                  </tr>
                  <tr class="line-spacer" aria-hidden="true">
                    <td colspan="2"></td>
                  </tr>
                  <tr class="line-3">
                    <td colspan="2" class="bold">${line3Text}</td>
                  </tr>
                  <tr class="line-spacer-34" aria-hidden="true">
                    <td colspan="2"></td>
                  </tr>
                  <tr class="line-4">
                    <td style="text-align: center;" class="bold">${stt}</td>
                    <td></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        `;
      })
      .join("");

    const fullHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8" />
        <title>In Phái Quy Y</title>
        <style>
          @page {
            size: 310mm 220mm landscape;
            margin: 0;
          }
          @media print {
            html, body {
              width: 310mm;
              height: 220mm;
              margin: 0;
              padding: 0;
            }
            .cert-page {
              page-break-after: always;
              break-after: page;
            }
            .cert-page:last-child {
              page-break-after: avoid;
              break-after: avoid;
            }
          }
          * {
            box-sizing: border-box;
            margin: 0;
            padding: 0;
          }
          body {
            font-family: "Times New Roman", Times, "Palatino Linotype", serif;
            background: #ffffff;
            color: #000000;
            font-weight:700;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          .cert-page {
            width: 310mm;
            height: 220mm;
            position: relative;
            overflow: hidden;
            background: transparent;
          }
          .content-box {
            position: absolute;
            top: ${topOffsetCm}cm;
            left: ${leftOffsetCm}cm;
            right: 1.5cm;
            font-size: ${fontSizePt}pt;
            line-height: 1.6;
          }
          .certificate-lines {
            width: 100%;
            border-collapse: collapse;
            table-layout: fixed;
          }
          .certificate-lines td {
            padding: 0;
            vertical-align: top;
          }
          .label-column {
            width: 3cm;
          }
          .line-1 td,
          .line-2 td {
            white-space: nowrap;
          }
          .line-2 td {
            padding-top: 0.15cm;
          }
          .line-spacer {
            height: ${gapLine23Cm}cm;
          }
          .line-spacer-34 {
            height: ${gapLine34Cm}cm;
          }
          .line-3 td,
          .line-4 td {
            white-space: nowrap;
          }
          .tab {
            display: inline-block;
            width: ${tabWidthCm}cm;
          }
          .bold {
            font-weight: bold;
          }
        </style>
      </head>
      <body>
        ${pagesHtml}
      </body>
      </html>
    `;

    // Create invisible iframe to trigger native print dialog
    let iframe = printIframeRef.current;
    if (!iframe) {
      iframe = document.createElement("iframe");
      iframe.style.position = "fixed";
      iframe.style.right = "0";
      iframe.style.bottom = "0";
      iframe.style.width = "0";
      iframe.style.height = "0";
      iframe.style.border = "0";
      document.body.appendChild(iframe);
      printIframeRef.current = iframe;
    }

    const doc = iframe.contentWindow?.document;
    if (doc) {
      doc.open();
      doc.write(fullHtml);
      doc.close();

      setTimeout(() => {
        iframe?.contentWindow?.focus();
        iframe?.contentWindow?.print();
      }, 350);
    }
  };

  const previewFullName = currentPreviewSub ? (currentPreviewSub.fullName || "").toUpperCase() : "NGUYỄN VĂN A";
  const previewAgeText = currentPreviewSub ? getAgeText(currentPreviewSub.birthYear) : "25 tuổi";
  const previewDharmaName = currentPreviewSub ? getDharmaNameForSub(currentPreviewSub, dharmaSuffixes) : "Tín Tâm";
  const previewAddress = currentPreviewSub ? (currentPreviewSub.address || "123 Đường Phật Quang, TP. Thủ Đức") : "123 Đường Phật Quang, TP. Thủ Đức";
  const previewLine3 = line3Custom.trim() || (form?.quyYDate && form.quyYDate.trim()) || getDefaultQuyYDate();
  const previewStt = currentPreviewSub
    ? currentPreviewSub.registrationNumber || currentPreviewSub._stt || safePreviewIndex + 1
    : 1;

  return (
    <div className="fixed inset-0 !mt-0 z-50 bg-black/60 flex items-center justify-center p-3 sm:p-5 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-lg shadow-2xl border border-stone-200 w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in-50 zoom-in-95 duration-200">

        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-stone-200 flex items-center justify-between bg-stone-50/80">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-amber-500/10 text-amber-600 flex items-center justify-center">
              <Printer className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-neutral-900 flex items-center gap-2">
                In Phái Quy Y Tam Bảo - Khổ giấy 31cm × 22cm
              </h2>
              <p className="text-xs text-stone-500">
                Căn chỉnh in 3 dòng chuẩn xác lên phôi giấy đã in sẵn hoa văn của Chùa.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-stone-400 hover:text-stone-600 p-1.5 hover:bg-stone-200/60 rounded-lg transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Modal Body: 2 Columns */}
        <div className="p-5 overflow-y-auto flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 bg-stone-100/40">

          {/* Left Column: Settings & Selection (5 cols) */}
          <div className="lg:col-span-5 space-y-4">

            {/* Scope Selection Card */}
            <div className="bg-white p-4 rounded-lg border border-stone-200 shadow-xs space-y-3">
              <Label className="text-xs font-bold text-stone-800 uppercase tracking-wider flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5 text-stone-500" />
                Đối tượng in
              </Label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setPrintScope("current")}
                  className={`p-2 rounded-lg text-xs font-semibold border transition-all text-center ${printScope === "current"
                    ? "bg-amber-50 border-amber-500 text-amber-900 ring-1 ring-amber-500"
                    : "bg-stone-50 border-stone-200 text-stone-700 hover:bg-stone-100"
                    }`}
                >
                  Người đang xem
                </button>
                <button
                  type="button"
                  onClick={() => setPrintScope("all")}
                  className={`p-2 rounded-lg text-xs font-semibold border transition-all text-center ${printScope === "all"
                    ? "bg-amber-50 border-amber-500 text-amber-900 ring-1 ring-amber-500"
                    : "bg-stone-50 border-stone-200 text-stone-700 hover:bg-stone-100"
                    }`}
                >
                  Tất cả ({submissions.length})
                </button>
                <button
                  type="button"
                  onClick={() => setPrintScope("approved")}
                  className={`p-2 rounded-lg text-xs font-semibold border transition-all text-center ${printScope === "approved"
                    ? "bg-amber-50 border-amber-500 text-amber-900 ring-1 ring-amber-500"
                    : "bg-stone-50 border-stone-200 text-stone-700 hover:bg-stone-100"
                    }`}
                >
                  Đã duyệt ({approvedSubmissions.length})
                </button>
              </div>

              {/* Navigation for Preview */}
              <div className="pt-1 flex items-center justify-between text-xs text-stone-600 border-t border-stone-100">
                <span className="font-medium">
                  {previewItems.length === 0
                    ? "Không có người nào trong danh sách đã chọn"
                    : `Xem mẫu người thứ ${safePreviewIndex + 1} / ${previewItems.length}`}
                </span>
                <div className="flex items-center gap-1">
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-7 w-7 p-0 rounded-lg"
                    onClick={handlePrev}
                    disabled={previewItems.length === 0 || safePreviewIndex === 0}
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-7 w-7 p-0 rounded-lg"
                    onClick={handleNext}
                    disabled={previewItems.length === 0 || safePreviewIndex >= previewItems.length - 1}
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </div>

            {/* Dòng 3 (Ngày Quy Y) Customization */}
            <div className="bg-white p-4 rounded-lg border border-stone-200 shadow-xs space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="line3-input" className="text-xs font-bold text-stone-800 flex items-center gap-1.5">
                  <ReceiptText className="h-3.5 w-3.5 text-amber-600" />
                  Ngày quy y
                </Label>
                <button
                  type="button"
                  onClick={() => setLine3Custom(form?.quyYDate?.trim() || getDefaultQuyYDate())}
                  className="text-[11px] text-amber-700 hover:underline flex items-center gap-1"
                  title="Đặt lại ngày theo cấu hình form"
                >
                  <RotateCcw className="h-3 w-3" />
                  Mặc định
                </button>
              </div>
              <textarea
                id="line3-input"
                rows={3}
                value={line3Custom}
                onChange={(e) => setLine3Custom(e.target.value)}
                placeholder="VD: Phật lịch 2568, ngày 15 tháng 07 năm 2026 (nhằm ngày 12 tháng 06 năm Bính Ngọ)"
                className="w-full text-xs p-2.5 rounded-lg border border-stone-200 focus:outline-none focus:ring-1 focus:ring-amber-500 font-serif leading-relaxed"
              />
            </div>

            {/* Advanced Calibration Controls */}
            <div className="bg-white p-4 rounded-lg border border-stone-200 shadow-xs space-y-3">
              <div className="flex items-center justify-between border-b border-stone-100 pb-2">
                <Label className="text-xs font-bold text-stone-800 flex items-center gap-1.5">
                  <Sliders className="h-3.5 w-3.5 text-stone-500" />
                  Căn chỉnh kích thước & Lề in
                </Label>
                <button
                  type="button"
                  onClick={handleResetSettings}
                  className="text-[11px] text-stone-500 hover:text-stone-800 flex items-center gap-1"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                {/* Top Offset */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-stone-600">Lề trên (cm):</span>
                  </div>
                  <Input
                    type="number"
                    step="0.1"
                    min="1"
                    max="20"
                    value={topOffsetCm}
                    onChange={(e) => setTopOffsetCm(parseFloat(e.target.value) || 0)}
                    className="h-8 text-xs"
                  />
                  <span className="text-[10px] text-stone-400">Yêu cầu chuẩn: 10.5 cm</span>
                </div>

                {/* Gap before line 3 */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-stone-600">Khoảng trống trước dòng ngày (cm):</span>
                  </div>
                  <Input
                    type="number"
                    step="0.1"
                    min="0"
                    max="5"
                    value={gapLine23Cm}
                    onChange={(e) => setGapLine23Cm(parseFloat(e.target.value) || 0)}
                    className="h-8 text-xs"
                  />
                  <span className="text-[10px] text-stone-400">Yêu cầu chuẩn: 1.0 cm</span>
                </div>

                {/* Gap before line 4 (STT) */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-stone-600">Khoảng cách dòng 3 - 4 (cm):</span>
                  </div>
                  <Input
                    type="number"
                    step="0.1"
                    min="0"
                    max="5"
                    value={gapLine34Cm}
                    onChange={(e) => setGapLine34Cm(parseFloat(e.target.value) || 0)}
                    className="h-8 text-xs"
                  />
                  <span className="text-[10px] text-stone-400">Khoảng cách tới dòng STT</span>
                </div>

                {/* Left Offset */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-stone-600">Lề trái (cm):</span>
                  </div>
                  <Input
                    type="number"
                    step="0.1"
                    min="0"
                    max="15"
                    value={leftOffsetCm}
                    onChange={(e) => setLeftOffsetCm(parseFloat(e.target.value) || 0)}
                    className="h-8 text-xs"
                  />
                  <span className="text-[10px] text-stone-400">Canh lề nội dung</span>
                </div>

                {/* Font Size */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-stone-600">Cỡ chữ (pt):</span>
                  </div>
                  <Input
                    type="number"
                    step="0.5"
                    min="6"
                    max="36"
                    value={fontSizePt}
                    onChange={(e) => setFontSizePt(parseFloat(e.target.value) || 14)}
                    className="h-8 text-xs"
                  />
                  <span className="text-[10px] text-stone-400">Chuẩn phái: 14pt</span>
                </div>
              </div>
            </div>

          </div>

          {/* Right Column: Live Certificate Paper Preview (7 cols) */}
          <div className="lg:col-span-7 flex flex-col space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-stone-700 uppercase tracking-wider">
                Mô phỏng vị trí in trên khổ 31cm × 22cm
              </span>
              <span className="text-[11px] text-stone-500 italic">
                * Tỷ lệ xem trước thu nhỏ theo tỷ lệ thực
              </span>
            </div>

            {/* Paper Container (Aspect Ratio 31 : 22) */}
            <div className="bg-amber-50/20 border-2 border-dashed border-amber-300 rounded-lg p-3 sm:p-4 flex-1 flex items-center justify-center min-h-[340px]">
              <div
                className="w-full bg-white rounded-lg shadow-md border border-stone-300 relative overflow-hidden"
                style={{
                  aspectRatio: "31 / 22", // Exactly 31cm width by 22cm height
                }}
              >
                {/* Paper decorative marks & dimensions indicators */}
                <div className="absolute top-1.5 left-2 text-[9px] font-mono text-stone-400">
                  Khổ giấy ngang: 31cm × cao: 22cm
                </div>

                {/* 10.5cm Top Margin Guideline (10.5 / 22 ≈ 47.7%) */}
                <div
                  className="absolute left-0 right-0 border-b border-rose-300/60 pointer-events-none"
                  style={{ top: `${(topOffsetCm / 22) * 100}%` }}
                >
                  <span className="absolute -top-3.5 right-2 text-[8px] font-mono text-rose-500 bg-white/80 px-1 rounded">
                    Lề trên: {topOffsetCm}cm
                  </span>
                </div>

                {/* Content Box positioned proportionally */}
                <div
                  className="absolute font-serif text-black select-none"
                  style={{
                    top: `${(topOffsetCm / 22) * 100}%`,
                    left: `${(leftOffsetCm / 31) * 100}%`,
                    right: "4%",
                    fontSize: `${Math.max(8, fontSizePt * 0.92)}px`, // Scaled for preview display
                    lineHeight: 1.5,
                  }}
                >
                  <table className="w-full table-fixed border-collapse text-left">
                    <colgroup>
                      <col style={{ width: "11%" }} />
                      <col />
                    </colgroup>
                    <tbody>
                      <tr className="whitespace-nowrap">
                        <td className="p-0 align-top text-stone-800 font-bold">Nay đệ tử:</td>
                        <td className="p-0 align-top">
                          <span className="font-bold tracking-wide text-neutral-900">{previewFullName}</span>
                          <span style={{ display: "inline-block", width: `${tabWidthCm * 1.5}rem` }}></span>
                          <span className="text-stone-800 font-bold">{previewAgeText}</span>
                          <span style={{ display: "inline-block", width: `${tabWidthCm * 1.5}rem` }}></span>
                          <span className="text-stone-800 font-bold">
                            pháp danh: <strong className="font-bold text-amber-900">{previewDharmaName}</strong>
                          </span>
                        </td>
                      </tr>
                      <tr className="whitespace-nowrap">
                        <td className="p-0 pt-1 align-top text-stone-800 font-bold">Ngụ tại:</td>
                        <td className="p-0 pt-1 align-top text-neutral-900 font-bold">{previewAddress}</td>
                      </tr>
                      <tr aria-hidden="true" style={{ height: `${gapLine23Cm * 1.4}rem` }}>
                        <td colSpan={2} className="p-0"></td>
                      </tr>
                      <tr className="whitespace-nowrap text-stone-800 font-bold">
                        <td colSpan={2} className="p-0 align-top">{previewLine3}</td>
                      </tr>
                      <tr aria-hidden="true" style={{ height: `${gapLine34Cm * 1.4}rem` }}>
                        <td colSpan={2} className="p-0"></td>
                      </tr>
                      <tr className="whitespace-nowrap text-stone-800 font-bold">
                        <td className="p-0 align-top" style={{ textAlign: "center" }}>{previewStt}</td>
                        <td className="p-0 align-top"></td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Watermark indication */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-5">
                  <span className="text-4xl font-bold font-serif uppercase tracking-widest">
                    PHÁI QUY Y TAM BẢO
                  </span>
                </div>
              </div>
            </div>

            {/* Note box */}
            <div className="text-[11px] text-stone-500 bg-amber-50/60 border border-amber-200/70 p-2.5 rounded-lg flex items-start gap-2">
              <AlertCircle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <strong>Lưu ý khi bấm In trong trình duyệt:</strong>
                <p>
                  Tại hộp thoại in, chọn đúng <strong>Khổ giấy (Paper size)</strong> là 310×220mm (hoặc Landscape/Ngang),
                  phần <strong>Lề (Margins)</strong> chọn <strong>None (Không lề)</strong> để máy in giữ nguyên tọa độ lề trên 10.5cm chuẩn xác.
                </p>
              </div>
            </div>

          </div>

        </div>

        {/* Modal Footer */}
        <div className="px-5 py-3.5 border-t border-stone-200 flex items-center justify-between bg-stone-50/80">
          <div className="text-xs text-stone-600">
            Số lượng trang in: <strong className="text-neutral-900">{getItemsToPrint().length} phái</strong>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={onClose}
              className="text-xs font-semibold rounded-lg h-9 px-4 border-stone-300"
            >
              Đóng
            </Button>
            <Button
              onClick={handleExecutePrint}
              disabled={getItemsToPrint().length === 0}
              className="bg-amber-600 hover:bg-amber-700 text-white flex items-center gap-1.5 text-xs font-bold rounded-lg h-9 px-5 shadow-xs"
            >
              <Printer className="h-4 w-4" />
              <span>In ngay ({getItemsToPrint().length})</span>
            </Button>
          </div>
        </div>

      </div>
    </div>
  );
};
