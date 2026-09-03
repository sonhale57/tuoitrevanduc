import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Home, Calendar, Users, Search as SearchIcon, ArrowLeft } from "lucide-react";

export const NotFound: React.FC = () => {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      navigate(`/search?q=${encodeURIComponent(query.trim())}`);
    }
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center py-12 px-4 sm:px-6 font-sans">
      <div className="max-w-2xl w-full text-center space-y-8 animate-in fade-in zoom-in-95 duration-300">
        {/* Visual Illustration */}
        <div className="relative inline-block mx-auto">
          <div className="absolute -inset-4 bg-gradient-to-r from-emerald-200/40 via-amber-200/40 to-teal-200/40 rounded-full blur-2xl -z-10" />
          <img
            src="/images/404.png"
            alt="Trang không tìm thấy - 404"
            className="w-64 sm:w-80 h-auto mx-auto object-contain drop-shadow-sm select-none"
          />
        </div>

        {/* Headline & Zen Quote */}
        <div className="space-y-3">
          <p className="text-stone-600 text-sm sm:text-base max-w-lg mx-auto leading-relaxed">
            Nẻo đường bạn đang tìm kiếm có thể đã được thay đổi, di dời hoặc không còn hiển thị.
            Hãy giữ tâm an lạc và cùng trở về.
          </p>
        </div>

        {/* Embedded Search Form */}
        <form
          onSubmit={handleSearch}
          className="max-w-md mx-auto relative flex items-center shadow-xs rounded-full bg-white border border-stone-200 focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-200 transition-all"
        >
          <input
            type="text"
            placeholder="Tìm kiếm bài viết, khóa tu, tin tức..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full h-11 pl-4 pr-12 rounded-full text-xs sm:text-sm bg-transparent outline-none text-stone-800 placeholder:text-stone-400"
          />
          <button
            type="submit"
            className="absolute right-1.5 h-8 w-8 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center transition-colors shadow-xs"
            aria-label="Tìm kiếm"
          >
            <SearchIcon className="h-4 w-4" />
          </button>
        </form>

        {/* Quick Navigation Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-xl mx-auto pt-2">
          <Link
            to="/"
            className="group flex flex-col items-center p-4 rounded-2xl bg-stone-50 hover:bg-emerald-50/80 border border-stone-200 hover:border-emerald-300 transition-all text-center"
          >
            <div className="h-10 w-10 rounded-xl bg-white group-hover:bg-emerald-600 text-stone-700 group-hover:text-white flex items-center justify-center shadow-xs transition-colors mb-2">
              <Home className="h-5 w-5" />
            </div>
            <span className="font-bold text-xs text-stone-800 group-hover:text-emerald-800">Trang Chủ</span>
            <span className="text-[11px] text-stone-500 mt-0.5">Trở về trang chính</span>
          </Link>

          <Link
            to="/register-retreat"
            className="group flex flex-col items-center p-4 rounded-2xl bg-stone-50 hover:bg-emerald-50/80 border border-stone-200 hover:border-emerald-300 transition-all text-center"
          >
            <div className="h-10 w-10 rounded-xl bg-white group-hover:bg-emerald-600 text-stone-700 group-hover:text-white flex items-center justify-center shadow-xs transition-colors mb-2">
              <Calendar className="h-5 w-5" />
            </div>
            <span className="font-bold text-xs text-stone-800 group-hover:text-emerald-800">Đăng Ký Khóa Tu</span>
            <span className="text-[11px] text-stone-500 mt-0.5">Khóa tu đang diễn ra</span>
          </Link>

          <Link
            to="/community"
            className="group flex flex-col items-center p-4 rounded-2xl bg-stone-50 hover:bg-emerald-50/80 border border-stone-200 hover:border-emerald-300 transition-all text-center"
          >
            <div className="h-10 w-10 rounded-xl bg-white group-hover:bg-emerald-600 text-stone-700 group-hover:text-white flex items-center justify-center shadow-xs transition-colors mb-2">
              <Users className="h-5 w-5" />
            </div>
            <span className="font-bold text-xs text-stone-800 group-hover:text-emerald-800">Cộng Đồng Tu Học</span>
            <span className="text-[11px] text-stone-500 mt-0.5">Giao lưu & chia sẻ</span>
          </Link>
        </div>

        {/* Back Button */}
        <div className="pt-2">
          <Button
            type="button"
            variant="ghost"
            onClick={() => navigate(-1)}
            className="text-xs text-stone-500 hover:text-stone-800 inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Quay lại trang trước đó</span>
          </Button>
        </div>
      </div>
    </div>
  );
};
