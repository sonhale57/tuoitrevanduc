import { forwardRef } from "react";

export interface RetreatReceiptProps {
  registrationNumber: number;
  retreatTitle: string;
  location: string;
  startDate: string;
  endDate: string;
  departureTime: string;
  memberName: string;
  dharmaName?: string;
  borrowAoTrang?: boolean;
  pickupPoint?: string;
  phoneNumber?: string;
  createdAt?: string;
}

/**
 * RetreatReceipt — Clean, elegant Buddhist certificate/receipt.
 * Designed with pure typography and minimal dividers (no nested boxes or corner frames)
 * ensuring 100% visual consistency between web display and html2canvas download.
 */
export const RetreatReceipt = forwardRef<HTMLDivElement, RetreatReceiptProps>(
  (
    {
      registrationNumber,
      retreatTitle,
      location,
      startDate,
      endDate,
      departureTime,
      memberName,
      dharmaName,
      pickupPoint,
    },
    ref
  ) => {
    const formatDate = (d: string) => {
      try {
        return new Date(d).toLocaleDateString("vi-VN", {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
        });
      } catch {
        return d;
      }
    };

    const sttFormatted = String(registrationNumber).padStart(2, "0");
    const baseFont = "'Nunito Sans', sans-serif";

    return (
      <div
        ref={ref}
        style={{
          width: "760px",
          backgroundColor: "#ffffff",
          boxSizing: "border-box",
          fontFamily: baseFont,
          color: "#1e293b",
          margin: "24px auto",
          padding: "36px 42px",
          border: "1.5px solid #d4af37",
          borderRadius: "8px",
          display: "flex",
          flexDirection: "column",
          gap: "10px",
          textAlign: "left",
        }}
      >

        {/* ── 1. HEADER ── */}
        <div style={{ textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center" }}>
          <h1 style={{ fontWeight: "800", fontSize: "18px", lineHeight: "30px", color: "#14532d" }}>BIÊN NHẬN ĐĂNG KÝ THÀNH CÔNG</h1>
        </div>
        <div style={{ height: "1px", backgroundColor: "#d4af37", width: "50%", margin: "0 auto" }} />


        {/* ── 3. TU SINH & KHÓA TU CONFIRMATION ── */}
        <div
          style={{
            textAlign: "center",
            padding: "0 10px",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "5px",
          }}
        >
          <div style={{ fontSize: "13px", color: "#334155" }}>
            Xác nhận:{" "}
            <span style={{ fontSize: "13px", fontWeight: "700", color: "#14532d" }}>
              {memberName}
            </span>
            {dharmaName && (
              <span style={{ fontSize: "13px", fontWeight: "700" }}>
                {" "} - Pháp danh: <span style={{ color: "#14532d" }}>{dharmaName}</span>
              </span>
            )}
            {" "} - STT: <span style={{ fontWeight: "700", color: "#14532d" }}>{sttFormatted}</span>
          </div>


          <div
            style={{
              fontSize: "13px",
              color: "#334155",
              lineHeight: "1.5",
              maxWidth: "100%",
              marginBottom: "10px",
              wordBreak: "break-word",
            }}
          >
            Đã đăng ký tham gia:{" "}
            <span style={{ fontWeight: "700", color: "#14532d" }}>
              {retreatTitle}
            </span>
          </div>
        </div>

        {/* Subtle separator */}
        <div style={{ height: "1px", backgroundColor: "#e2e8f0", width: "100%", margin: "2px 0" }} />

        {/* ── 4. RETREAT DETAILS (CLEAN KEY-VALUE LIST - NO BOXES) ── */}
        <div style={{ display: "flex", flexDirection: "column", gap: "10px", padding: "0 6px" }}>
          <div style={{ display: "flex", alignItems: "flex-start", gap: "10px", fontSize: "13px", lineHeight: "1.5" }}>
            <div style={{ color: "#475569" }}>
              📅 Thời gian diễn ra:{" "}
              <strong style={{ color: "#0f172a" }}>
                {formatDate(startDate)} - {formatDate(endDate)}
              </strong>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "flex-start", gap: "10px", fontSize: "13px", lineHeight: "1.5" }}>
            <div style={{ color: "#475569" }}>
              🚌 Thời gian khởi hành:{" "}
              <strong style={{ color: "#0f172a" }}>{departureTime || "Theo thông báo từ Ban Tổ Chức"}</strong>
            </div>
          </div>

          {(pickupPoint) && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: "18px", fontSize: "13px", paddingTop: "2px", color: "#475569", marginBottom: "10px" }}>
              <div style={{ color: "#475569", flex: 1, wordBreak: "break-word" }}>
                📍 Địa điểm:{" "}
                <strong style={{ color: "#0f172a" }}>{location}</strong>
              </div>
              {pickupPoint && (
                <div>
                  🚌 Điểm đón: <strong style={{ color: "#0f172a" }}>{pickupPoint}</strong>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Subtle separator */}
        <div style={{ height: "1px", backgroundColor: "#e2e8f0", width: "100%", margin: "2px 0" }} />

        {/* ── 5. FOOTER (NOTE & TIMESTAMP - NO RED SEAL STAMP) ── */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "8px",
            fontSize: "9px",
            color: "#64748b",
            padding: "0 6px",
          }}
        >
          <div style={{ fontStyle: "italic", flex: 1, minWidth: "260px" }}>
            * Quý tu sinh vui lòng lưu lại biên nhận này để đối chiếu khi làm thủ tục check-in tại khóa tu.
          </div>
        </div>
      </div>
    );
  }
);

RetreatReceipt.displayName = "RetreatReceipt";
