import React, { useEffect, useState } from "react";
import ReactDOM from "react-dom";
import { AlertTriangle, Trash2, X, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title?: string;
  description?: string;
  itemName?: string;
  confirmText?: string;
  cancelText?: string;
  loading?: boolean;
  variant?: "destructive" | "warning" | "info";
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title = "Xác nhận xóa dữ liệu",
  description = "Hành động này không thể hoàn tác. Bạn có chắc chắn muốn tiếp tục?",
  itemName,
  confirmText = "Xác Nhận Xóa",
  cancelText = "Hủy Bỏ",
  loading = false,
  variant = "destructive",
}) => {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !loading) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, loading, onClose]);

  if (!mounted || !isOpen) return null;

  const isDestructive = variant === "destructive";

  return ReactDOM.createPortal(
    <div
      className="fixed inset-0 !mt-0 z-[99999] bg-stone-950/70 backdrop-blur-xs flex justify-center items-start pt-14 sm:pt-20 p-4 overflow-y-auto animate-in fade-in duration-150 font-sans"
      onClick={() => {
        if (!loading) onClose();
      }}
    >
      <div
        className="bg-white rounded-lg max-w-md w-full p-6 shadow-2xl border border-stone-200 space-y-5 animate-in slide-in-from-top-6 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                isDestructive
                  ? "bg-rose-100 text-rose-600"
                  : variant === "warning"
                  ? "bg-amber-100 text-amber-600"
                  : "bg-emerald-100 text-emerald-600"
              }`}
            >
              {isDestructive ? (
                <Trash2 className="h-5 w-5" />
              ) : (
                <AlertTriangle className="h-5 w-5" />
              )}
            </div>
            <div>
              <h3 className="font-bold text-base text-stone-900 leading-snug">{title}</h3>
              <p className="text-stone-500 text-xs mt-0.5">{description}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="text-stone-400 hover:text-stone-600 p-1 rounded-lg hover:bg-stone-100 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Item badge if provided */}
        {itemName && (
          <div className="bg-stone-50 p-3 rounded-lg border border-stone-200 text-xs">
            <span className="text-stone-500 block text-[11px] mb-0.5">Đối tượng thao tác:</span>
            <span className="font-bold text-stone-850 break-words">{itemName}</span>
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-2 pt-2 border-t border-stone-100">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={loading}
            className="h-9 px-4 text-xs font-bold border-stone-300 text-stone-700 hover:bg-stone-100 rounded-lg"
          >
            {cancelText}
          </Button>

          <Button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`h-9 px-4 text-xs font-bold text-white rounded-lg flex items-center gap-1.5 shadow-sm ${
              isDestructive
                ? "bg-rose-600 hover:bg-rose-700"
                : variant === "warning"
                ? "bg-amber-600 hover:bg-amber-700"
                : "bg-emerald-600 hover:bg-emerald-700"
            }`}
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : isDestructive ? <Trash2 className="h-4 w-4" /> : null}
            <span>{confirmText}</span>
          </Button>
        </div>
      </div>
    </div>,
    document.body
  );
};
