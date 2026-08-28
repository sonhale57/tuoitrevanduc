import React, { useEffect, useState } from "react";
import ReactDOM from "react-dom";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type ToastMessage = {
  id?: string;
  message: string;
  type: "success" | "error" | "info";
  duration?: number;
};

interface ToastProps {
  toast: ToastMessage | null;
  onClose?: () => void;
}

export const Toast: React.FC<ToastProps> = ({ toast, onClose }) => {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted || !toast) return null;

  return ReactDOM.createPortal(
    <div className="fixed top-5 right-5 z-[9999] flex flex-col gap-2 max-w-md w-full px-4 sm:px-0 pointer-events-none transition-all duration-300">
      <div
        className={cn(
          "pointer-events-auto flex items-center justify-between gap-3 px-4 py-3.5 rounded-xl shadow-2xl border backdrop-blur-md animate-in slide-in-from-top-5 fade-in duration-300",
          toast.type === "success" && "bg-emerald-900/95 text-white border-emerald-700 shadow-emerald-900/20",
          toast.type === "error" && "bg-rose-900/95 text-white border-rose-700 shadow-rose-900/20",
          toast.type === "info" && "bg-sky-900/95 text-white border-sky-700 shadow-sky-900/20"
        )}
      >
        <div className="flex items-center gap-3 min-w-0 flex-1">
          {toast.type === "success" && <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />}
          {toast.type === "error" && <AlertCircle className="h-5 w-5 text-rose-400 shrink-0" />}
          {toast.type === "info" && <Info className="h-5 w-5 text-sky-400 shrink-0" />}
          <span className="text-xs sm:text-sm font-semibold leading-snug break-words">{toast.message}</span>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="p-1 hover:bg-white/20 rounded-lg transition-colors shrink-0 text-white/80 hover:text-white"
            aria-label="Đóng"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>,
    document.body
  );
};
