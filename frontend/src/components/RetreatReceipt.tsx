import { forwardRef } from "react";

interface RetreatReceiptProps {
  registrationNumber: number;
  retreatTitle: string;
  location: string;
  startDate: string;
  endDate: string;
  departureTime: string;
  memberName: string;
  dharmaName?: string;
}

/**
 * RetreatReceipt — Biên nhận đăng ký khóa tu với thiết kế đẹp.
 * Dùng forwardRef để html2canvas có thể capture.
 */
export const RetreatReceipt = forwardRef<HTMLDivElement, RetreatReceiptProps>(
  (
    {
      registrationNumber,
      retreatTitle,
      location,
      startDate,
      endDate,
      departureTime
    },
    ref
  ) => {
    const formatDate = (d: string) =>
      new Date(d).toLocaleDateString("vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      });

    const sttPadded = String(registrationNumber).padStart(2, "0");

    return (
      <div
        ref={ref}
        style={{
          width: "800px",
          height: "520px",
          position: "relative",
          overflow: "hidden",
          fontFamily: "'Nunito Sans', 'Inter', sans-serif",
          background: "linear-gradient(135deg, #d4edda 0%, #e8f5e3 30%, #f0faf0 60%, #d4edda 100%)",
        }}
      >
        {/* Background decorative elements — leaves */}


        {/* Light wave effects */}
        <svg style={{ position: "absolute", bottom: 0, left: 0, width: "100%", opacity: 0.2 }} viewBox="0 0 800 100" fill="none">
          <path d="M0,50 Q200,0 400,50 Q600,100 800,50 L800,100 L0,100 Z" fill="#4CAF50" />
        </svg>
        <svg style={{ position: "absolute", bottom: 0, left: 0, width: "100%", opacity: 0.15 }} viewBox="0 0 800 80" fill="none">
          <path d="M0,40 Q200,80 400,40 Q600,0 800,40 L800,80 L0,80 Z" fill="#2E7D32" />
        </svg>

        {/* Outer gold border frame */}
        <div style={{
          position: "absolute",
          inset: "12px",
          border: "2px solid #C8A800",
          borderRadius: "18px",
          pointerEvents: "none",
          boxShadow: "0 0 0 1px rgba(200,168,0,0.3) inset, 0 0 20px rgba(200,168,0,0.15)",
        }} />

        {/* Content area */}
        <div style={{ position: "relative", zIndex: 10, display: "flex", flexDirection: "column", alignItems: "center", height: "100%", padding: "0 60px" }}>

          {/* Header banner */}
          <div style={{
            marginTop: "22px",
            background: "linear-gradient(135deg, #1B5E20 0%, #2E7D32 40%, #388E3C 100%)",
            borderRadius: "12px 12px 12px 12px",
            padding: "10px 32px",
            boxShadow: "0 4px 15px rgba(27,94,32,0.4), 0 0 0 2px rgba(200,168,0,0.5)",
            border: "1.5px solid #C8A800",
            minWidth: "380px",
            textAlign: "center",
          }}>
            <span style={{
              color: "#FFD700",
              fontSize: "22px",
              fontWeight: 900,
              letterSpacing: "2px",
              textTransform: "uppercase",
              textShadow: "0 2px 4px rgba(0,0,0,0.3)",
            }}>
              BIÊN NHẬN ĐĂNG KÝ THÀNH CÔNG
            </span>
          </div>

          {/* STT label */}
          <div style={{ marginTop: "18px", textAlign: "center" }}>
            <p style={{ color: "#2E7D32", fontSize: "14px", fontWeight: 600, margin: 0 }}>STT của bạn là</p>
          </div>

          {/* STT number */}
          <div style={{ marginTop: "4px", textAlign: "center" }}>
            <span style={{
              fontSize: "80px",
              fontWeight: 900,
              background: "linear-gradient(180deg, #2E7D32 0%, #1B5E20 100%)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              lineHeight: 1,
              display: "block",
            }}>
              {sttPadded}
            </span>
          </div>

          {/* Lotus divider */}
          <div style={{ display: "flex", alignItems: "center", gap: "8px", margin: "6px 0" }}>
            <div style={{ width: "40px", height: "1px", background: "linear-gradient(to right, transparent, #C8A800)" }} />
            <div style={{ width: "40px", height: "1px", background: "linear-gradient(to left, transparent, #C8A800)" }} />
          </div>
          {/* Confirmation text */}
          <p style={{ color: "#1B5E20", fontSize: "14px", textAlign: "center", margin: "0 0 4px", lineHeight: 1.5 }}>
            BTC xác nhận bạn đã đăng ký thành công<br />
            khóa tu <strong style={{ color: "#1B5E20", fontSize: "15px" }}>{retreatTitle}</strong>
          </p>
          <p className="italic text-center text-xs mb-4">* Sử dụng STT này để thành viên khác đăng ký đi cùng</p>

          {/* Info box */}
          <div style={{
            background: "rgba(255,255,255,0.7)",
            border: "1px solid rgba(200,168,0,0.4)",
            borderRadius: "12px",
            padding: "14px 28px",
            width: "100%",
            maxWidth: "520px",
            display: "flex",
            flexDirection: "column",
            gap: "10px",
            backdropFilter: "blur(8px)",
          }}>
            {/* Departure */}
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <div style={{ width: "28px", height: "28px", borderRadius: "50%", background: "linear-gradient(135deg, #C8E6C9, #A5D6A7)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#2E7D32" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" />
                </svg>
              </div>
              <span style={{ color: "#37474F", fontSize: "13px" }}>
                Tập trung di chuyển: <strong style={{ color: "#1B5E20" }}>{departureTime}</strong>
              </span>
            </div>
            {/* Duration */}
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <div style={{ width: "28px", height: "28px", borderRadius: "50%", background: "linear-gradient(135deg, #C8E6C9, #A5D6A7)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#2E7D32" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" />
                </svg>
              </div>
              <span style={{ color: "#37474F", fontSize: "13px" }}>
                Thời gian diễn ra: <strong style={{ color: "#1B5E20" }}>{formatDate(startDate)} - {formatDate(endDate)}</strong>
              </span>
            </div>
            {/* Location */}
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <div style={{ width: "28px", height: "28px", borderRadius: "50%", background: "linear-gradient(135deg, #C8E6C9, #A5D6A7)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#2E7D32" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" />
                </svg>
              </div>
              <span style={{ color: "#37474F", fontSize: "13px" }}>
                Địa điểm: <strong style={{ color: "#1B5E20" }}>{location}</strong>
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }
);

RetreatReceipt.displayName = "RetreatReceipt";
