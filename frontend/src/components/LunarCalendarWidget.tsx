import React, { useState, useEffect } from "react";
import { Moon, CalendarDays, Sparkles } from "lucide-react";

// ─── Hardcoded Buddhist Quotes (~30) ──────────────────────────────────────────
const BUDDHIST_QUOTES = [
  { text: "Làm việc hễ thuận duyên thì làm, không thuận thì phải khéo léo nhẫn nhịn để vượt qua.", source: "Đại lão Hòa thượng Thích Trí Tịnh" },
  { text: "Bồ tát còn nguyện vãng sanh huống chi mình là phàm phu.", source: "Đại lão Hòa thượng Thích Trí Tịnh" },
  { text: "Thời khoá ví như thân thể. Thân thể chúng ta cần phải nuôi dưỡng mỗi ngày. Thời khoá cũng cần như vậy, cần phải đều đặn, không thể gián đoạn.", source: "Hoà Thượng Thích Hoằng Tri" },
  { text: "Mót thời gian để tu, đừng bỏ qua. Gặp việc thì làm việc, rảnh việc thì nhiếp tâm niệm Phật, niệm Pháp, niệm Tăng.", source: "Đại lão Hòa thượng Thích Trí Tịnh" },
  { text: "Nếu làm việc gì, dù có cái lợi lớn trước mắt nhưng khi làm lại có cái hại xen vô trong hiện tại hoặc tương lai thì quyết không làm, không tham dự.", source: "Đại lão Hòa thượng Thích Trí Tịnh" },
  { text: "Trì danh niệm Phật phải chuyên cần, phải nhiều thời gian, phải đều đặn, phải tinh tấn lắm thì mới đắc lực. Khi niệm đã đắc lực thì tự nhiên trong tâm mình nổi lên tiếng niệm Phật mà mình không cần đề khởi, không cần nghĩ đến, nó vẫn tự niệm.", source: "Đại lão Hòa thượng Thích Trí Tịnh" },
  { text: "Nếu thân thể suy nhược thì phải giảm công phu lại một chút. Ngày nào rảnh thì tu nhiều, ngày nào mệt thì tu ít lại chút, nhưng quyết không bỏ. Đừng vì bệnh mà lơi lỏng, cũng đừng vì việc đời mà lơ là thời khoá.", source: "Đức Phật" },
  { text: "Vì Pháp môn tịnh độ với chúng sanh có lợi ích rộng lớn như thế, nên muôn kinh vạn luận luôn luôn nhắc đến chư Thánh, chư Hiền đều nguyện cùng về.", source: "Đại lão Hòa thượng Thích Trí Tịnh" },
  { text: "Thật vì sanh tử mà phát bồ đề tâm, dùng tin sâu và nguyện thiết chuyên trì hồng danh A Mi Đà Phật.", source: "Đại lão Hòa thượng Thích Trí Tịnh" },
  { text: "Nếu trong đời này mà chưa được giải thoát, đời sau quyết khó bảo đảm và có thể vẫn loanh quanh mãi trong vòng luân hồi như những đời quá khứ thôi.", source: "Đại lão Hòa thượng Thích Trí Tịnh" },
  { text: "Ăn chay vì tình thương không nỡ ăn thịt loài vật. Tình thương phát sanh thì mong muốn mọi loài đều được an vui, do đó làm các việc lành. Như thế, tâm từ đã sanh ra. Tâm từ bi có được, cội gốc do ăn chay mà thành.", source: "Đại lão Hòa thượng Thích Trí Tịnh" },
  { text: "Nhiếp tâm không dễ dàng, phải chuyên cần tinh tấn, nắm cho thật vững chắc. Nếu tu hành lơ là để phí thời gian thì thật vô ích. Mình tu đúng thì chính mình được thành tựu, do đó phải cố gắng.", source: "Đại lão Hòa thượng Thích Trí Tịnh" },
  { text: "Hãy sống với hiện tại, hãy chuyên tâm tu hành, đừng chạy đua với bóng hình in thẳm trong dòng nước.", source: "Đại lão Hòa thượng Thích Trí Tịnh" },
  { text: "Hàng ngày việc lành tốt phải cố gắng làm, lớn cũng làm, nhỏ cũng không bỏ. Tuy ít nhỏ mà tích lũy nhiều ngày, nhiều tháng cũng thành rộng lớn. Tu hết lòng, làm hết mình, đừng chấp lỗi người.", source: "Đại lão Hòa thượng Thích Trí Tịnh" },
  { text: "CỐ GẮNG HẾT SỨC MÌNH, CẦU ĐÀI SEN THƯỢNG PHẨM.", source: "Đại lão Hòa thượng Thích Trí Tịnh" },
  { text: "Chí nguyện càng dõng mãnh thì nghị lực mới phi thường.", source: "Đại lão Hòa thượng Thích Trí Tịnh" },
  { text: "Thông minh, hiểu biết nhiều coi chừng không bằng ông già bà lão ăn chay, niệm Phật.", source: "Đại lão Hòa thượng Thích Trí Tịnh" },
  { text: "Thời gian qua thật mau đừng để luống uổng, phải thường nghĩ vô thường.", source: "Đại lão Hòa thượng Thích Trí Tịnh" },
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
                <Sparkles className="w-3 h-3" /> Pháp ngữ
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
