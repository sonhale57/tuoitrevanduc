import React from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ShieldAlert, ArrowLeft } from "lucide-react";

export const PermissionDenied: React.FC = () => {
  return (
    <div className="min-h-[75vh] flex items-center justify-center p-6 bg-stone-50/50 font-sans">
      <div className="max-w-md w-full bg-white rounded-2xl p-8 border border-stone-200 shadow-xl text-center flex flex-col items-center gap-5">
        <div className="p-4 bg-rose-100/70 text-rose-600 rounded-full shadow-inner">
          <ShieldAlert className="h-16 w-16" />
        </div>

        <div className="space-y-2">
          <h1 className="font-heading text-2xl font-bold text-stone-900">
            Từ Chối Truy Cập (403)
          </h1>
          <p className="text-stone-500 text-xs sm:text-sm leading-relaxed">
            Rất tiếc! Tài khoản của bạn không có đủ quyền hạn để thực hiện thao tác hoặc truy cập vào trang này.
          </p>
        </div>

        <div className="p-3 bg-amber-50 border border-amber-200/80 rounded-xl text-xs text-amber-800 text-left w-full">
          💡 <strong>Hướng dẫn:</strong> Nếu bạn tin rằng đây là sự nhầm lẫn, vui lòng liên hệ Ban Quản Trị Hệ Thống để kiểm tra và phân lại quyền hạn tài khoản.
        </div>

        <div className="flex items-center justify-center gap-3 w-full pt-2">
          <Link to="/admin" className="w-full">
            <Button className="bg-primary hover:bg-primary/90 text-white w-full rounded-xl text-xs font-bold h-10 flex items-center justify-center gap-2">
              <ArrowLeft className="h-4 w-4" />
              <span>Quay lại Trang Tổng Quan</span>
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
};
