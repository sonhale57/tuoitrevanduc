import React, { useState, useEffect } from "react";
import { Moon, CalendarDays, Sparkles } from "lucide-react";

// ─── Hardcoded Buddhist Quotes (~30) ──────────────────────────────────────────
const BUDDHIST_QUOTES = [
  { text: "Hận thù không thể chấm dứt bằng hận thù, chỉ có tình thương mới xóa tan hận thù.", source: "Kinh Pháp Cú" },
  { text: "Hãy tự mình là ngọn đèn cho chính mình, hãy tự mình nương tựa chính mình.", source: "Kinh Đại Bát Niết Bàn" },
  { text: "Chiến thắng vạn quân không bằng tự thắng mình. Tự thắng mình mới là chiến công oanh liệt nhất.", source: "Kinh Pháp Cú" },
  { text: "Không có con đường nào dẫn đến hạnh phúc, hạnh phúc chính là con đường.", source: "Thiền sư Thích Nhất Hạnh" },
  { text: "Giọt nước muốn không bị khô cạn, hãy hòa vào biển cả.", source: "Đức Phật" },
  { text: "Đừng tiếc nuối quá khứ, đừng lo lắng tương lai, hãy sống trọn vẹn hiện tại.", source: "Đức Phật" },
  { text: "An nhiên tự tại giữa dòng đời, tâm không vướng bận tự an vui.", source: "Thiền ngữ" },
  { text: "Nhất thiết duy tâm tạo. Mọi sự đều do tâm mà ra.", source: "Kinh Hoa Nghiêm" },
  { text: "Mỗi buổi sáng thức dậy, ta được tặng 24 giờ. Đó là món quà quý giá nhất.", source: "Thiền sư Thích Nhất Hạnh" },
  { text: "Nước nào cũng không thể rửa sạch lòng sân hận, chỉ có nước từ bi mới rửa được.", source: "Đức Phật" },
  { text: "Người trí dù ở giữa chốn ồn ào vẫn giữ lòng thanh tịnh.", source: "Kinh Pháp Cú" },
  { text: "Buông xả không có nghĩa là mất, mà là được tự do.", source: "Thiền ngữ" },
  { text: "Ai cũng có Phật tính, nhưng không phải ai cũng nhận ra.", source: "Kinh Pháp Hoa" },
  { text: "Tâm an thì cảnh an, tâm bất an thì cảnh cũng bất an.", source: "Thiền ngữ" },
  { text: "Hãy đối xử với mọi người bằng lòng từ bi, vì ai cũng đang chiến đấu với cuộc sống.", source: "Đức Phật" },
  { text: "Đời người như giấc mộng, sống sao cho xứng đáng mới là điều quan trọng.", source: "Thiền ngữ" },
  { text: "Khi tâm tĩnh lặng, trí tuệ sẽ phát sinh.", source: "Kinh Lăng Nghiêm" },
  { text: "Bố thí không chỉ là cho vật chất, mà còn là cho nụ cười, lời động viên.", source: "Đức Phật" },
  { text: "Người biết đủ luôn luôn giàu có.", source: "Kinh Pháp Cú" },
  { text: "Hoa sen nở giữa bùn mà không nhiễm mùi bùn.", source: "Thiền ngữ" },
  { text: "Ngàn năm mây trắng vẫn bay, lòng người thanh thản tháng ngày an nhiên.", source: "Thiền ngữ" },
  { text: "Chánh niệm là nền tảng của mọi hạnh phúc.", source: "Thiền sư Thích Nhất Hạnh" },
  { text: "Tu hành không phải là tránh xa cuộc đời mà là sống giữa đời mà không bị cuốn theo.", source: "Thiền ngữ" },
  { text: "Mọi khổ đau đều bắt nguồn từ chấp trước.", source: "Đức Phật" },
  { text: "Từ bi là vũ khí mạnh nhất mà ta có thể dùng.", source: "Đức Đạt Lai Lạt Ma" },
  { text: "Hãy sống như nước, mềm mại mà mạnh mẽ, nhu hòa mà kiên định.", source: "Thiền ngữ" },
  { text: "Một ngày không tu tập là một ngày lãng phí.", source: "Thiền ngữ" },
  { text: "Lấy oán báo oán, oán ấy chồng chất. Lấy ân báo oán, oán ấy tiêu tan.", source: "Kinh Pháp Cú" },
  { text: "Người sáng suốt không sợ cô đơn, vì trong tĩnh lặng có bình an.", source: "Thiền ngữ" },
  { text: "Phật ở trong tâm, không ở ngoài tìm.", source: "Thiền ngữ" },
];

// ─── Can Chi Calculation ──────────────────────────────────────────────────────
const THIEN_CAN = ["Canh", "Tân", "Nhâm", "Quý", "Giáp", "Ất", "Bính", "Đinh", "Mậu", "Kỷ"];
const DIA_CHI = ["Thân", "Dậu", "Tuất", "Hợi", "Tý", "Sửu", "Dần", "Mão", "Thìn", "Tỵ", "Ngọ", "Mùi"];

function getCanChi(year: number): string {
  return `${THIEN_CAN[year % 10]} ${DIA_CHI[year % 12]}`;
}

function getDayOfYear(date: Date): number {
  const start = new Date(date.getFullYear(), 0, 0);
  const diff = date.getTime() - start.getTime();
  return Math.floor(diff / (1000 * 60 * 60 * 24));
}

export const LunarCalendarWidget: React.FC = () => {
  const [lunarDateStr, setLunarDateStr] = useState("");
  const [solarDateStr, setSolarDateStr] = useState("");
  const [dailyQuote, setDailyQuote] = useState<{ text: string; source: string } | null>(null);

  useEffect(() => {
    try {
      const now = new Date();
      // Format Solar Date
      const solarOptions: Intl.DateTimeFormatOptions = {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      };
      setSolarDateStr(now.toLocaleDateString("vi-VN", solarOptions));

      // Calculate Lunar Date using Intl (Chinese calendar aligns closely with Vietnamese lunar calendar)
      const formatter = new Intl.DateTimeFormat('vi-VN-u-ca-chinese', {
        day: 'numeric',
        month: 'numeric',
        year: 'numeric'
      });
      const parts = formatter.formatToParts(now);

      let lDay = "", lMonth = "";
      parts.forEach(part => {
        if (part.type === 'day') lDay = part.value;
        if (part.type === 'month') lMonth = part.value;
      });

      // Use solar year to compute Can Chi (more reliable than Intl year output)
      const solarYear = now.getFullYear();
      const canChi = getCanChi(solarYear);

      if (lDay && lMonth) {
        setLunarDateStr(`Ngày ${lDay} tháng ${lMonth}, năm ${canChi} (${solarYear})`);
      } else {
        setLunarDateStr(formatter.format(now)); // Fallback
      }

      // Daily quote based on day of year
      const dayOfYear = getDayOfYear(now);
      setDailyQuote(BUDDHIST_QUOTES[dayOfYear % BUDDHIST_QUOTES.length]);
    } catch (err) {
      console.error("Error formatting lunar calendar", err);
      setLunarDateStr("Đang cập nhật...");
    }
  }, []);

  return (
    <div className="bg-white rounded-2xl p-5 border border-stone-200 shadow-sm flex flex-col gap-4 relative overflow-hidden group">
      {/* Background decoration */}

      <div className="flex items-center gap-2 relative z-10">
        <div className="bg-primary/10 p-2 rounded-lg text-primary">
          <CalendarDays className="w-5 h-5" />
        </div>
        <h3 className="font-heading font-bold text-lg text-zinc-900">Lịch Âm Hôm Nay</h3>
      </div>

      <div className="relative z-10 flex flex-col gap-3">
        <div className="flex flex-col">
          <span className="text-[10px] uppercase font-bold tracking-wider text-stone-400 mb-0.5">Dương lịch</span>
          <p className="text-sm font-semibold text-zinc-800">{solarDateStr}</p>
        </div>

        <div className="h-px w-full bg-stone-100" />

        <div className="flex flex-col">
          <span className="text-[10px] uppercase font-bold tracking-wider text-primary mb-0.5 flex items-center gap-1">
            <Moon className="w-3 h-3" /> Âm lịch
          </span>
          <p className="text-base font-heading font-bold text-primary leading-snug">{lunarDateStr}</p>
        </div>

        {/* Daily Buddhist Quote */}
        {dailyQuote && (
          <>
            <div className="h-px w-full bg-stone-100" />
            <div className="flex flex-col gap-1.5">
              <span className="text-[10px] uppercase font-bold tracking-wider text-accent mb-0.5 flex items-center gap-1">
                <Sparkles className="w-3 h-3" /> Lời Phật dạy
              </span>
              <blockquote className="text-[13px] text-stone-600 leading-relaxed italic border-l-2 border-primary/30 pl-3">
                &ldquo;{dailyQuote.text}&rdquo;
              </blockquote>
              <p className="text-[10px] text-stone-400 font-medium pl-3">— {dailyQuote.source}</p>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
