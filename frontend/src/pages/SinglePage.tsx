import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { api } from "@/services/api";
import {
  ChevronRight,
  Calendar,
  User,
  Tag,
  ArrowLeft,
  Link2,
  Share2
} from "lucide-react";
import { LunarCalendarWidget } from "@/components/LunarCalendarWidget";
import { AdvertisementWidget } from "@/components/AdvertisementWidget";

export const SinglePage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const [page, setPage] = useState<any>(null);
  const [latestPosts, setLatestPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Ad Settings
  const [adImage, setAdImage] = useState<string | null>(null);
  const [adLink, setAdLink] = useState<string | null>(null);
  const [additionalAds, setAdditionalAds] = useState<string | null>(null);

  // Share message state
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const fetchPageData = async () => {
      if (!slug) return;
      setLoading(true);
      setError(null);
      try {
        const data = await api.contents.getBySlug(slug);
        setPage(data);

        // Fetch latest posts for the sidebar
        const allPosts = await api.contents.getAll();
        const standardPosts = allPosts.filter((p: any) => p.id !== data.id && p.type === "Post");
        setLatestPosts(standardPosts.slice(0, 5));

        // Load Ad config
        const settingsData = await api.systemSettings.getAll();
        setAdImage(settingsData["HomepageAdImage"] || null);
        setAdLink(settingsData["HomepageAdLink"] || null);
        setAdditionalAds(settingsData["HomepageAdImagesJson"] || null);
      } catch (err: any) {
        console.error("Error fetching single page details", err);
        setError("Không thể tải trang này. Trang có thể không tồn tại hoặc đã bị gỡ bỏ.");
      } finally {
        setLoading(false);
      }
    };

    fetchPageData();
  }, [slug]);

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShareFacebook = () => {
    window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(window.location.href)}`, '_blank');
  };

  const handleShareTwitter = () => {
    window.open(`https://twitter.com/intent/tweet?url=${encodeURIComponent(window.location.href)}&text=${encodeURIComponent(page?.title || '')}`, '_blank');
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-16 font-sans">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6 animate-pulse">
            <div className="h-4 bg-stone-200 rounded w-1/4"></div>
            <div className="h-10 bg-stone-200 rounded w-3/4"></div>
            <div className="h-6 bg-stone-200 rounded w-1/2"></div>
            <div className="aspect-video bg-stone-200 rounded-xl"></div>
          </div>
          <div className="space-y-6">
            <div className="h-48 bg-stone-200 rounded-xl animate-pulse"></div>
            <div className="h-64 bg-stone-200 rounded-xl animate-pulse"></div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !page) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center font-sans">
        <h2 className="text-xl font-bold text-stone-850">Đã xảy ra lỗi</h2>
        <p className="text-stone-500 mt-2 text-sm">{error || "Không tìm thấy trang yêu cầu."}</p>
        <Link to="/" className="inline-block mt-6 px-5 py-2.5 bg-primary text-white rounded-xl text-xs font-semibold hover:bg-primary/95 shadow-sm">
          Quay lại Trang chủ
        </Link>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-10 font-sans">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">

        {/* ── MAIN SINGLE PAGE COLUMN (NO RELATED POSTS, NO REACTIONS, NO COMMENTS) ── */}
        <div className="lg:col-span-2 min-w-0 flex flex-col gap-6">

          {/* Breadcrumbs */}
          <div className="flex items-center gap-1.5 text-xs text-stone-500 py-1.5 w-fit">
            <Link to="/" className="hover:text-primary transition-colors">Trang chủ</Link>
            <ChevronRight className="h-3 w-3 text-stone-400" />
            <span className="text-stone-800 font-semibold truncate max-w-[280px]">{page.title}</span>
          </div>

          {/* Page Header */}
          <header className="space-y-3 pb-2 border-b border-stone-200">
            <h1 className="text-2xl md:text-3.5xl font-extrabold font-heading text-stone-900 leading-tight md:leading-snug break-words">
              {page.title}
            </h1>

            {/* Subtle Metadata bar */}
            <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-stone-500 pt-1">
              <div className="flex items-center gap-4">
                {page.authorName && (
                  <span className="flex items-center gap-1 font-semibold text-stone-700">
                    <User className="h-3.5 w-3.5 text-primary" />
                    {page.authorName}
                  </span>
                )}
                {page.source && (
                  <span className="flex items-center gap-1 text-stone-500 italic">
                    <Tag className="h-3.5 w-3.5" />
                    Nguồn: {page.source}
                  </span>
                )}
                <span className="flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5 text-stone-400" />
                  Cập nhật: {new Date(page.createdAt).toLocaleDateString("vi-VN", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
                </span>
              </div>

              {/* Share buttons */}
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-semibold text-stone-500 mr-1 flex items-center gap-1">
                  <Share2 className="h-3 w-3" />
                  Chia sẻ:
                </span>
                <button
                  onClick={handleShareFacebook}
                  className="p-1.5 rounded-full bg-blue-50 hover:bg-blue-100 text-blue-600 transition-colors"
                  title="Chia sẻ Facebook"
                >
                  <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                  </svg>
                </button>
                <button
                  onClick={handleShareTwitter}
                  className="p-1.5 rounded-full bg-sky-50 hover:bg-sky-100 text-sky-500 transition-colors"
                  title="Chia sẻ Twitter"
                >
                  <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                    <path d="M23.953 4.57a10 10 0 01-2.825.775 4.958 4.958 0 002.163-2.723c-.951.555-2.005.959-3.127 1.184a4.92 4.92 0 00-8.384 4.482C7.69 8.095 4.067 6.13 1.64 3.162a4.822 4.822 0 00-.666 2.475c0 1.71.87 3.213 2.188 4.096a4.904 4.904 0 01-2.228-.616v.06a4.923 4.923 0 003.946 4.827 4.996 4.996 0 01-2.212.085 4.936 4.936 0 004.604 3.417 9.867 9.867 0 01-6.102 2.105c-.39 0-.779-.023-1.17-.067a13.995 13.995 0 007.557 2.209c9.053 0 13.998-7.496 13.998-13.985 0-.21 0-.42-.015-.63A9.935 9.935 0 0024 4.59z" />
                  </svg>
                </button>
                <button
                  onClick={handleCopyLink}
                  className="p-1.5 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-600 transition-colors flex items-center gap-1"
                  title="Sao chép liên kết"
                >
                  <Link2 className="w-3.5 h-3.5" />
                  <span className="text-[10px] font-bold px-0.5">{copied ? "Đã chép!" : "Sao chép"}</span>
                </button>
              </div>
            </div>
          </header>

          {/* Sapo / Lead Intro if available */}
          {page.sapo && (
            <div className="bg-emerald-50/50 border-l-4 border-emerald-600 p-4 rounded-r-xl">
              <p className="text-sm font-semibold text-stone-700 leading-relaxed italic text-justify">
                {page.sapo}
              </p>
            </div>
          )}

          {/* Featured Image if present */}
          {page.imageUrl && (
            <div className="rounded-2xl overflow-hidden border border-stone-200 bg-stone-50 max-h-[460px]">
              <img
                src={page.imageUrl}
                alt={page.title}
                className="w-full h-full object-cover"
              />
            </div>
          )}

          {/* Main Body Content */}
          <div
            className="prose prose-stone max-w-none text-sm leading-relaxed text-stone-850 space-y-4 pt-2 text-justify break-words overflow-hidden [&_img]:max-w-full [&_img]:h-auto [&_iframe]:max-w-full [&_table]:max-w-full [&_table]:overflow-x-auto"
            dangerouslySetInnerHTML={{ __html: page.body }}
          />

          {/* Back to Home Action */}
          <footer className="border-t border-stone-200 pt-6 mt-4 flex justify-between items-center">
            <Link to="/" className="inline-flex items-center gap-1.5 text-xs font-bold text-stone-600 hover:text-primary transition-colors">
              <ArrowLeft className="h-4 w-4" />
              Quay về Trang chủ
            </Link>
          </footer>
        </div>

        {/* ── SIDEBAR COLUMN (BÀI VIẾT MỚI NHẤT, LỊCH ÂM, QUẢNG CÁO) ── */}
        <div className="lg:col-span-1 min-w-0 w-full flex flex-col gap-8 lg:sticky lg:top-24 self-start">
          {/* BÀI VIẾT MỚI NHẤT */}
          {latestPosts.length > 0 && (
            <div className="bg-stone-50/50 rounded-2xl p-5 border border-stone-200 shadow-sm flex flex-col gap-4">
              <div className="border-b-2 border-primary pb-2.5">
                <h3 className="font-heading font-extrabold text-base text-primary uppercase tracking-wider">Bài viết mới nhất</h3>
              </div>
              <div className="flex flex-col gap-4">
                {latestPosts.map((lPost, index) => {
                  const plainTextBody = lPost.sapo || lPost.body?.replace(/<[^>]*>/g, '') || "";
                  return (
                    <Link
                      key={lPost.id}
                      to={`/post/${lPost.slug}`}
                      className="flex gap-3 group items-start relative pb-4 border-b border-stone-100 last:border-0 last:pb-0"
                    >
                      {/* Index Overlay */}
                      <div className="absolute right-0 bottom-0 select-none pointer-events-none text-neutral-100 text-6xl font-extrabold leading-none opacity-50 group-hover:opacity-85 transition-opacity -z-10 font-heading">
                        {index + 1}
                      </div>

                      {/* Thumbnail */}
                      <div className="w-20 h-16 rounded-lg overflow-hidden bg-stone-100 border border-stone-200/40 flex-shrink-0">
                        {lPost.imageUrl ? (
                          <img
                            src={lPost.imageUrl}
                            alt={lPost.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        ) : (
                          <div className="w-full h-full bg-stone-50 flex items-center justify-center text-stone-300 text-xs">
                            Tin
                          </div>
                        )}
                      </div>

                      {/* Title & Short Excerpt */}
                      <div className="flex-1 min-w-0 pr-6 flex flex-col gap-0.5">
                        <h4 className="text-xs font-bold text-stone-850 line-clamp-1 leading-snug group-hover:text-primary transition-colors">
                          {lPost.title}
                        </h4>
                        {plainTextBody && (
                          <p className="text-[10px] text-stone-400 line-clamp-2 leading-relaxed">
                            {plainTextBody}
                          </p>
                        )}
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}

          <LunarCalendarWidget />
          <AdvertisementWidget imageUrl={adImage} linkUrl={adLink} additionalAds={additionalAds} />
        </div>

      </div>
    </div>
  );
};
