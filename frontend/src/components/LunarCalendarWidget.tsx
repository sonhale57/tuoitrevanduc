import React, { useState, useEffect } from "react";
import { Moon, CalendarDays } from "lucide-react";

export const LunarCalendarWidget: React.FC = () => {
  const [lunarDateStr, setLunarDateStr] = useState("");
  const [solarDateStr, setSolarDateStr] = useState("");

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

      // Calculate Lunar Date using Intl (fallback to Chinese calendar which aligns closely with Vietnamese lunar calendar)
      const formatter = new Intl.DateTimeFormat('vi-VN-u-ca-chinese', {
        day: 'numeric',
        month: 'numeric',
        year: 'numeric'
      });
      const parts = formatter.formatToParts(now);
      
      let lDay = "", lMonth = "", lYear = "";
      parts.forEach(part => {
        if (part.type === 'day') lDay = part.value;
        if (part.type === 'month') lMonth = part.value;
        if (part.type === 'year') lYear = part.value;
      });

      if (lDay && lMonth) {
        setLunarDateStr(`Ngày ${lDay} tháng ${lMonth} năm ${lYear}`);
      } else {
        setLunarDateStr(formatter.format(now)); // Fallback
      }
    } catch (err) {
      console.error("Error formatting lunar calendar", err);
      setLunarDateStr("Đang cập nhật...");
    }
  }, []);

  return (
    <div className="bg-white rounded-2xl p-5 border border-stone-200 shadow-sm flex flex-col gap-4 relative overflow-hidden group">
      {/* Background decoration */}
      <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none group-hover:opacity-10 transition-opacity duration-700">
        <Moon className="w-32 h-32" />
      </div>

      <div className="flex items-center gap-2 relative z-10">
        <div className="bg-primary/10 p-2 rounded-lg text-primary">
          <CalendarDays className="w-5 h-5" />
        </div>
        <h3 className="font-heading font-bold text-lg text-zinc-900">Lịch Hôm Nay</h3>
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
          <p className="text-lg font-heading font-bold text-primary">{lunarDateStr}</p>
        </div>
      </div>
    </div>
  );
};
