import React, { useState, useRef, useEffect } from "react";
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, X } from "lucide-react";

interface DatePickerProps {
  id?: string;
  value: string; // YYYY-MM-DD or YYYY-MM-DDTHH:mm
  onChange: (value: string) => void;
  includeTime?: boolean;
  required?: boolean;
  className?: string;
  placeholder?: string;
  disabled?: boolean;
}

const WEEKDAYS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function parseValue(val: string, includeTime: boolean): { year: number; month: number; day: number; hour: number; minute: number } | null {
  if (!val) return null;
  const [datePart, timePart] = val.split("T");
  const m = datePart.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const year = parseInt(m[1], 10);
  const month = parseInt(m[2], 10);
  const day = parseInt(m[3], 10);
  let hour = 0;
  let minute = 0;
  if (includeTime && timePart) {
    const tm = timePart.match(/^(\d{2}):(\d{2})/);
    if (tm) {
      hour = parseInt(tm[1], 10);
      minute = parseInt(tm[2], 10);
    }
  }
  return { year, month, day, hour, minute };
}

function formatDisplay(val: string, includeTime: boolean): string {
  const parsed = parseValue(val, includeTime);
  if (!parsed) return "";
  const dateStr = `${pad2(parsed.day)}/${pad2(parsed.month)}/${parsed.year}`;
  return includeTime ? `${dateStr} ${pad2(parsed.hour)}:${pad2(parsed.minute)}` : dateStr;
}

function buildValue(year: number, month: number, day: number, hour: number, minute: number, includeTime: boolean): string {
  const dateStr = `${year}-${pad2(month)}-${pad2(day)}`;
  return includeTime ? `${dateStr}T${pad2(hour)}:${pad2(minute)}` : dateStr;
}

export const DatePicker: React.FC<DatePickerProps> = ({
  id,
  value,
  onChange,
  includeTime = false,
  required = false,
  className = "",
  placeholder,
  disabled = false,
}) => {
  const [open, setOpen] = useState(false);
  const [textInput, setTextInput] = useState(() => formatDisplay(value, includeTime));
  const containerRef = useRef<HTMLDivElement>(null);

  const parsed = parseValue(value, includeTime);
  const now = new Date();
  const [viewYear, setViewYear] = useState(parsed?.year ?? now.getFullYear());
  const [viewMonth, setViewMonth] = useState(parsed?.month ?? now.getMonth() + 1);
  const [hour, setHour] = useState(parsed?.hour ?? 8);
  const [minute, setMinute] = useState(parsed?.minute ?? 0);

  useEffect(() => {
    setTextInput(formatDisplay(value, includeTime));
    const p = parseValue(value, includeTime);
    if (p) {
      setViewYear(p.year);
      setViewMonth(p.month);
      setHour(p.hour);
      setMinute(p.minute);
    }
  }, [value, includeTime]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleTextChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    setTextInput(raw);

    if (!raw.trim()) {
      onChange("");
      return;
    }

    if (includeTime) {
      const m = raw.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})\s+(\d{1,2}):(\d{2})$/);
      if (m) {
        const d = parseInt(m[1], 10);
        const mo = parseInt(m[2], 10);
        const y = parseInt(m[3], 10);
        const h = Math.min(23, Math.max(0, parseInt(m[4], 10)));
        const mi = Math.min(59, Math.max(0, parseInt(m[5], 10)));
        if (mo >= 1 && mo <= 12 && d >= 1 && d <= 31) {
          onChange(buildValue(y, mo, d, h, mi, true));
        }
      }
    } else {
      const m = raw.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
      if (m) {
        const d = parseInt(m[1], 10);
        const mo = parseInt(m[2], 10);
        const y = parseInt(m[3], 10);
        if (mo >= 1 && mo <= 12 && d >= 1 && d <= 31) {
          onChange(buildValue(y, mo, d, 0, 0, false));
        }
      }
    }
  };

  const handleBlur = () => {
    // Snap back to canonical format if valid
    setTextInput(formatDisplay(value, includeTime));
  };

  const daysInMonth = new Date(viewYear, viewMonth, 0).getDate();
  // Convert JS getDay() (0=Sun..6=Sat) to Monday-first (0=Mon..6=Sun)
  const firstDayOffset = (new Date(viewYear, viewMonth - 1, 1).getDay() + 6) % 7;

  const prevMonth = () => {
    if (viewMonth === 1) {
      setViewMonth(12);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 12) {
      setViewMonth(1);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const selectDay = (d: number) => {
    onChange(buildValue(viewYear, viewMonth, d, hour, minute, includeTime));
    if (!includeTime) {
      setOpen(false);
    }
  };

  const handleTimeChange = (newH: number, newM: number) => {
    const h = Math.min(23, Math.max(0, isNaN(newH) ? 0 : newH));
    const mi = Math.min(59, Math.max(0, isNaN(newM) ? 0 : newM));
    setHour(h);
    setMinute(mi);
    if (parsed) {
      onChange(buildValue(parsed.year, parsed.month, parsed.day, h, mi, true));
    } else {
      onChange(buildValue(viewYear, viewMonth, now.getDate(), h, mi, true));
    }
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <div className="relative flex items-center">
        <input
          id={id}
          type="text"
          value={textInput}
          onChange={handleTextChange}
          onBlur={handleBlur}
          onFocus={() => !disabled && setOpen(true)}
          required={required}
          disabled={disabled}
          placeholder={placeholder || (includeTime ? "dd/mm/yyyy HH:mm" : "dd/mm/yyyy")}
          className={`w-full h-9 pl-3 pr-14 text-xs border border-stone-300 rounded-lg bg-white text-stone-800 focus:outline-none focus:ring-1 focus:ring-emerald-500 ${className}`}
        />
        <div className="absolute right-2 flex items-center gap-1">
          {value && !disabled && (
            <button
              type="button"
              onClick={() => {
                onChange("");
                setTextInput("");
              }}
              className="p-0.5 text-stone-400 hover:text-stone-600 rounded"
              title="Xóa ngày"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            disabled={disabled}
            onClick={() => setOpen((o) => !o)}
            className="p-0.5 text-stone-500 hover:text-emerald-700 rounded"
            title="Chọn ngày"
          >
            <CalendarIcon className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {open && !disabled && (
        <div className="absolute z-50 mt-1 w-64 bg-white border border-stone-200 rounded-lg shadow-lg p-3 select-none">
          {/* Header Month/Year */}
          <div className="flex items-center justify-between mb-2">
            <button
              type="button"
              onClick={prevMonth}
              className="p-1 hover:bg-stone-100 rounded-lg text-stone-600"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="text-xs font-bold text-stone-800">
              Tháng {pad2(viewMonth)} / {viewYear}
            </span>
            <button
              type="button"
              onClick={nextMonth}
              className="p-1 hover:bg-stone-100 rounded-lg text-stone-600"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* Weekday Headers */}
          <div className="grid grid-cols-7 gap-1 text-center mb-1">
            {WEEKDAYS.map((w) => (
              <div key={w} className="text-[10px] font-bold text-stone-400 py-0.5">
                {w}
              </div>
            ))}
          </div>

          {/* Days Grid */}
          <div className="grid grid-cols-7 gap-1 text-center">
            {Array.from({ length: firstDayOffset }).map((_, i) => (
              <div key={`empty-${i}`} />
            ))}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const d = i + 1;
              const isSelected =
                parsed?.year === viewYear && parsed?.month === viewMonth && parsed?.day === d;
              const isToday =
                now.getFullYear() === viewYear &&
                now.getMonth() + 1 === viewMonth &&
                now.getDate() === d;
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => selectDay(d)}
                  className={`h-7 w-7 mx-auto rounded-lg text-xs flex items-center justify-center transition-colors ${
                    isSelected
                      ? "bg-emerald-600 text-white font-bold"
                      : isToday
                      ? "bg-emerald-50 text-emerald-700 font-bold border border-emerald-200"
                      : "text-stone-700 hover:bg-stone-100"
                  }`}
                >
                  {d}
                </button>
              );
            })}
          </div>

          {/* Time Picker if includeTime */}
          {includeTime && (
            <div className="mt-2.5 pt-2.5 border-t border-stone-100 flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-stone-600">Giờ:</span>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  min={0}
                  max={23}
                  value={pad2(hour)}
                  onChange={(e) => handleTimeChange(parseInt(e.target.value, 10), minute)}
                  className="w-12 h-7 text-center border border-stone-300 rounded-lg text-xs"
                />
                <span>:</span>
                <input
                  type="number"
                  min={0}
                  max={59}
                  value={pad2(minute)}
                  onChange={(e) => handleTimeChange(hour, parseInt(e.target.value, 10))}
                  className="w-12 h-7 text-center border border-stone-300 rounded-lg text-xs"
                />
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="px-2.5 h-7 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold"
              >
                Xong
              </button>
            </div>
          )}

          {/* Footer Quick Today */}
          {!includeTime && (
            <div className="mt-2 pt-2 border-t border-stone-100 flex justify-between text-[11px]">
              <button
                type="button"
                onClick={() => {
                  const t = new Date();
                  onChange(buildValue(t.getFullYear(), t.getMonth() + 1, t.getDate(), 0, 0, false));
                  setOpen(false);
                }}
                className="text-emerald-700 font-semibold hover:underline"
              >
                Hôm nay
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="text-stone-500 hover:text-stone-800"
              >
                Đóng
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
