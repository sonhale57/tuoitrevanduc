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
  Bookmark
} from "lucide-react";
import { ContentReactionsAndComments } from "@/components/ContentReactionsAndComments";
import { LunarCalendarWidget } from "@/components/LunarCalendarWidget";
import { AdvertisementWidget } from "@/components/AdvertisementWidget";

export const SinglePost: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const [post, setPost] = useState<any>(null);
  const [latestPosts, setLatestPosts] = useState<any[]>([]);
  const [relatedPosts, setRelatedPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Ad Settings
  const [adImage, setAdImage] = useState<string | null>(null);
  const [adLink, setAdLink] = useState<string | null>(null);
  const [additionalAds, setAdditionalAds] = useState<string | null>(null);

  // Share message state
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const fetchPostAndRelated = async () => {
      if (!slug) return;
      setLoading(true);
      setError(null);
      try {
        const postData = await api.contents.getBySlug(slug);
        setPost(postData);

        // Fetch other posts for Sidebar and Related sections
        const allPosts = await api.contents.getAll();

        // Filter strictly for standard 'Post' type (not CommunityPost, etc.) and exclude current post
        const standardPosts = allPosts.filter((p: any) => p.id !== postData.id && p.type === "Post");

        // Bài viết mới nhất (5 posts)
        setLatestPosts(standardPosts.slice(0, 5));

        // Related posts (same category, only type === "Post")
        let related: any[] = [];
        if (postData.categoryId) {
          related = standardPosts.filter((p: any) => p.categoryId === postData.categoryId);
        }
        setRelatedPosts(related.slice(0, 4));

        // Load Ad config
        const settingsData = await api.systemSettings.getAll();
        const adImg = settingsData["HomepageAdImage"];
        const adLnk = settingsData["HomepageAdLink"];
        setAdImage(adImg || null);
        setAdLink(adLnk || null);
        setAdditionalAds(settingsData["HomepageAdImagesJson"] || null);
      } catch (err: any) {
        console.error("Error fetching single post details", err);
        setError("Không thể tải bài viết này. Bài viết có thể không tồn tại hoặc đã bị gỡ bỏ.");
      } finally {
        setLoading(false);
      }
    };

    fetchPostAndRelated();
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
    window.open(`https://twitter.com/intent/tweet?url=${encodeURIComponent(window.location.href)}&text=${encodeURIComponent(post?.title || '')}`, '_blank');
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-16">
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

  if (error || !post) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <h2 className="text-xl font-bold text-stone-850">Đã xảy ra lỗi</h2>
        <p className="text-stone-500 mt-2">{error || "Không tìm thấy bài viết yêu cầu."}</p>
        <Link to="/" className="inline-block mt-6 px-4 py-2 bg-primary text-white rounded-lg text-sm font-semibold hover:bg-primary/95">
          Quay lại Trang chủ
        </Link>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-10 font-sans">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">

        {/* ── MAIN ARTICLE COLUMN ── */}
        <div className="lg:col-span-2 min-w-0 flex flex-col gap-6">

          {/* Breadcrumbs */}
          <div className="flex items-center gap-1 text-xs text-stone-500 py-2 w-fit">
            <Link to="/" className="hover:text-primary transition-colors">Trang chủ</Link>
            <ChevronRight className="h-3 w-3" />
            {post.category ? (
              <>
                <Link to={`/category/${post.category.slug}`} className="hover:text-primary transition-colors">
                  {post.category.name}
                </Link>
                <ChevronRight className="h-3 w-3" />
              </>
            ) : (
              <>
                <span className="text-stone-400">Chưa phân loại</span>
                <ChevronRight className="h-3 w-3" />
              </>
            )}
            <span className="text-stone-800 font-semibold truncate max-w-[200px]">{post.title}</span>
          </div>

          {/* Article Header */}
          <header className="space-y-4">
            <h1 className="text-2xl md:text-3.5xl font-extrabold font-heading text-stone-900 leading-tight md:leading-snug">
              {post.title}
            </h1>

            {/* Metadata */}
            <div className="flex flex-wrap items-center gap-4 text-xs text-stone-500 border-y border-stone-150 py-3">
              <span className="flex items-center gap-1 font-semibold text-stone-700">
                <User className="h-3.5 w-3.5 text-primary" />
                {post.authorName || "Ban Biên Tập"}
              </span>
              {post.source && (
                <span className="flex items-center gap-1 text-stone-500 italic">
                  <Tag className="h-3.5 w-3.5" />
                  Nguồn: {post.source}
                </span>
              )}
              <span className="flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                {new Date(post.createdAt).toLocaleDateString("vi-VN", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </span>
            </div>
          </header>

          {/* Sapo Summary */}
          {post.sapo && (
            <div className="bg-stone-50 border-l-4 border-primary p-4 rounded-r-lg">
              <p className="text-sm font-semibold text-stone-700 leading-relaxed italic text-justify">
                {post.sapo}
              </p>
            </div>
          )}

          {/* Main Image */}
          {post.imageUrl && (
            <div className="rounded-xl overflow-hidden border border-stone-200 bg-stone-50 aspect-video max-h-[480px]">
              <img
                src={post.imageUrl}
                alt={post.title}
                className="w-full h-full object-cover"
              />
            </div>
          )}

          {/* Body Content */}
          <div
            className="prose prose-stone max-w-none text-sm leading-relaxed text-stone-850 space-y-4 text-justify break-words overflow-hidden [&_img]:max-w-full [&_img]:h-auto [&_iframe]:max-w-full [&_table]:max-w-full [&_table]:overflow-x-auto"
            dangerouslySetInnerHTML={{ __html: post.body }}
          />

          {/* Unified Share & Reaction Block */}
          <div className="mt-4">
            <ContentReactionsAndComments
              contentId={post.id}
              renderShare={
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-stone-600">Chia sẻ:</span>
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
                    title="Copy link"
                  >
                    <Link2 className="w-3.5 h-3.5" />
                    <span className="text-[10px] font-bold px-0.5">{copied ? "Đã copy!" : "Sao chép"}</span>
                  </button>
                </div>
              }
            />
          </div>

          {/* Related Posts: BÀI VIẾT LIÊN QUAN style */}
          {relatedPosts.length > 0 && (
            <div className="mt-8 border-t border-stone-150 pt-8">
              <div className="flex items-center gap-2 mb-6 border-b border-primary/20 pb-2">
                <Bookmark className="w-5 h-5 text-primary" />
                <h3 className="font-heading font-bold text-lg text-primary uppercase tracking-wide">Bài viết liên quan</h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                {relatedPosts.map((rPost) => (
                  <Link
                    key={rPost.id}
                    to={`/post/${rPost.slug}`}
                    className="flex flex-col gap-2 group cursor-pointer"
                  >
                    <div className="aspect-video w-full rounded-lg overflow-hidden bg-stone-100 border border-stone-200/50">
                      {rPost.imageUrl ? (
                        <img
                          src={rPost.imageUrl}
                          alt={rPost.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full bg-stone-50 flex items-center justify-center text-stone-300 text-xs">
                          Tin tức
                        </div>
                      )}
                    </div>
                    <h4 className="text-xs font-bold text-stone-800 line-clamp-2 group-hover:text-primary transition-colors leading-tight">
                      {rPost.title}
                    </h4>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Back Actions */}
          <footer className="border-t border-stone-200 pt-6 mt-4 flex justify-between items-center">
            <Link to="/" className="inline-flex items-center gap-1.5 text-xs font-bold text-stone-600 hover:text-primary transition-colors">
              <ArrowLeft className="h-4 w-4" />
              Về Trang chủ
            </Link>
            {post.category && (
              <Link to={`/category/${post.category.slug}`} className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline">
                Xem thêm trong {post.category.name}
                <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </footer>
        </div>

        {/* ── SIDEBAR COLUMN ── */}
        <div className="lg:col-span-1 min-w-0 w-full flex flex-col gap-8 lg:sticky lg:top-24 self-start">
          {/* BÀI VIẾT MỚI NHẤT (5 posts) */}
          {latestPosts.length > 0 && (
            <div className="bg-stone-50/50 rounded-2xl p-5 border border-stone-200 shadow-sm flex flex-col gap-4">
              <div className="border-b-2 border-primary pb-2.5">
                <h3 className="font-heading font-extrabold text-base text-primary uppercase tracking-wider">Bài viết mới nhất</h3>
              </div>
              <div className="flex flex-col gap-4">
                {latestPosts.map((lPost, index) => {
                  // Strips HTML helper inline to prevent overflow, limiting characters to fit cleanly beside the 80px thumbnail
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

