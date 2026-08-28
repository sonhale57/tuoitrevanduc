import React, { useEffect, useState, useRef } from "react";
import { useParams, Link } from "react-router-dom";
import { api } from "@/services/api";
import { ChevronRight, Calendar, User, BookOpen, ArrowLeft } from "lucide-react";
import { LunarCalendarWidget } from "@/components/LunarCalendarWidget";
import { AdvertisementWidget } from "@/components/AdvertisementWidget";

export const CategoryArchive: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const [category, setCategory] = useState<any>(null);
  const [posts, setPosts] = useState<any[]>([]);
  const [latestPosts, setLatestPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Ad Settings
  const [adImage, setAdImage] = useState<string | null>(null);
  const [adLink, setAdLink] = useState<string | null>(null);
  const [additionalAds, setAdditionalAds] = useState<string | null>(null);

  // Sentinel ref for Intersection Observer
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const initFetch = async () => {
      if (!slug) return;
      setLoading(true);
      setError(null);
      setHasMore(true);
      try {
        // Fetch Category by slug
        const categoryData = await api.categories.getBySlug(slug);
        setCategory(categoryData);

        // Fetch first 12 Posts by Category ID
        const postsData = await api.contents.getAll("Post", categoryData.id, 12, 0);
        setPosts(postsData);
        if (postsData.length < 12) {
          setHasMore(false);
        }

        // Fetch latest posts for Sidebar
        const latestData = await api.contents.getAll("Post", undefined, 5, 0);
        setLatestPosts(latestData);

        // Load Ad config
        const settingsData = await api.systemSettings.getAll();
        const adImg = settingsData["HomepageAdImage"];
        const adLnk = settingsData["HomepageAdLink"];
        setAdImage(adImg || null);
        setAdLink(adLnk || null);
        setAdditionalAds(settingsData["HomepageAdImagesJson"] || null);
      } catch (err: any) {
        console.error("Error fetching category archive", err);
        setError("Không thể tải chuyên mục hoặc bài viết.");
      } finally {
        setLoading(false);
      }
    };

    initFetch();
  }, [slug]);

  useEffect(() => {
    if (loading || !hasMore || !category) return;

    const observer = new IntersectionObserver(
      async (entries) => {
        const first = entries[0];
        if (first.isIntersecting && !loadingMore) {
          setLoadingMore(true);
          try {
            const nextOffset = posts.length;
            const morePosts = await api.contents.getAll("Post", category.id, 12, nextOffset);
            if (morePosts.length > 0) {
              setPosts((prev) => [...prev, ...morePosts]);
            }
            if (morePosts.length < 12) {
              setHasMore(false);
            }
          } catch (err) {
            console.error("Error loading more posts", err);
          } finally {
            setLoadingMore(false);
          }
        }
      },
      { threshold: 0.1 }
    );

    const currentSentinel = sentinelRef.current;
    if (currentSentinel) {
      observer.observe(currentSentinel);
    }

    return () => {
      if (currentSentinel) {
        observer.unobserve(currentSentinel);
      }
    };
  }, [loading, hasMore, category, posts.length, loadingMore]);

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6 animate-pulse">
            <div className="h-6 bg-stone-200 rounded w-1/4"></div>
            <div className="h-10 bg-stone-200 rounded w-1/2"></div>
            <div className="grid md:grid-cols-2 gap-6 pt-6">
              {[1, 2, 4].map((n) => (
                <div key={n} className="border border-stone-100 rounded-xl p-4 space-y-3">
                  <div className="aspect-video bg-stone-200 rounded-lg"></div>
                  <div className="h-6 bg-stone-200 rounded w-3/4"></div>
                  <div className="h-4 bg-stone-200 rounded w-full"></div>
                </div>
              ))}
            </div>
          </div>
          <div className="space-y-6">
            <div className="h-48 bg-stone-200 rounded-xl animate-pulse"></div>
            <div className="h-64 bg-stone-200 rounded-xl animate-pulse"></div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !category) {
    return (
      <div className="container mx-auto px-4 py-20 text-center">
        <h2 className="text-xl font-bold text-stone-850">Đã xảy ra lỗi</h2>
        <p className="text-stone-500 mt-2">{error || "Không tìm thấy chuyên mục yêu cầu."}</p>
        <Link to="/" className="inline-block mt-6 px-4 py-2 bg-primary text-white rounded-lg text-sm font-semibold hover:bg-primary/95">
          Quay lại Trang chủ
        </Link>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-10 font-sans">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* ── MAIN CONTENTS COLUMN ── */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          {/* Breadcrumbs */}
          <div className="flex items-center gap-1 text-xs text-stone-500 bg-stone-50 py-2 px-3 rounded-lg w-fit">
            <Link to="/" className="hover:text-primary transition-colors">Trang chủ</Link>
            <ChevronRight className="h-3 w-3" />
            <span className="text-stone-800 font-semibold">{category.name}</span>
          </div>

          {/* Category Banner */}
          <div className="border-b border-stone-200 pb-6">
            <h1 className="text-2xl md:text-3xl font-extrabold font-heading text-stone-900 flex items-center gap-2">
              <BookOpen className="h-7 w-7 text-primary" />
              Chuyên mục: {category.name}
            </h1>
            {category.description ? (
              <p className="text-stone-600 mt-2 text-sm leading-relaxed max-w-3xl">{category.description}</p>
            ) : (
              <p className="text-stone-400 mt-2 text-xs italic">Không có mô tả cho chuyên mục này.</p>
            )}
          </div>

          {/* Posts List */}
          {posts.length === 0 ? (
            <div className="text-center py-20 border-2 border-dashed border-stone-200 rounded-2xl bg-stone-50">
              <p className="text-stone-500 text-sm">Chưa có bài viết nào được đăng tải trong chuyên mục này.</p>
              <Link to="/" className="inline-block mt-4 text-xs font-bold text-primary hover:underline">
                Quay lại trang chủ
              </Link>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {posts.map((post) => (
                  <article key={post.id} className="group bg-white border border-stone-200 rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all duration-300 flex flex-col h-full">
                    {post.imageUrl && (
                      <Link to={`/post/${post.slug}`} className="block overflow-hidden aspect-video relative">
                        <img
                          src={post.imageUrl}
                          alt={post.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      </Link>
                    )}
                    <div className="p-5 flex-1 flex flex-col justify-between">
                      <div className="space-y-2.5">
                        <div className="flex items-center gap-3 text-[10px] text-stone-500">
                          <span className="flex items-center gap-1 font-semibold">
                            <User className="h-3 w-3" />
                            {post.authorName || "Ban Biên Tập"}
                          </span>
                          <span>•</span>
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {new Date(post.createdAt).toLocaleDateString("vi-VN", {
                              day: "numeric",
                              month: "long",
                              year: "numeric",
                            })}
                          </span>
                        </div>
                        <h3 className="font-heading font-bold text-stone-900 group-hover:text-primary transition-colors text-sm md:text-base line-clamp-2 leading-snug">
                          <Link to={`/post/${post.slug}`}>{post.title}</Link>
                        </h3>
                        {post.sapo && (
                          <p className="text-stone-600 text-xs line-clamp-3 leading-relaxed">
                            {post.sapo}
                          </p>
                        )}
                      </div>
                      <div className="pt-3 mt-3 border-t border-stone-100 flex items-center justify-between">
                        <Link to={`/post/${post.slug}`} className="text-xs font-bold text-primary hover:underline inline-flex items-center gap-1">
                          Đọc tiếp
                          <ChevronRight className="h-3 w-3" />
                        </Link>
                      </div>
                    </div>
                  </article>
                ))}
              </div>

              {/* Sentinel Element for Infinite Scroll */}
              {hasMore && (
                <div ref={sentinelRef} className="py-8 flex justify-center items-center">
                  {loadingMore ? (
                    <div className="flex items-center gap-2 text-stone-500 text-xs font-semibold">
                      <div className="h-4 w-4 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                      Đang tải thêm bài viết...
                    </div>
                  ) : (
                    <div className="h-4"></div>
                  )}
                </div>
              )}
            </>
          )}

          {/* Back Action */}
          <footer className="border-t border-stone-200 pt-6 mt-4 flex justify-start items-center">
            <Link to="/" className="inline-flex items-center gap-1.5 text-xs font-bold text-stone-600 hover:text-primary transition-colors">
              <ArrowLeft className="h-4 w-4" />
              Về Trang chủ
            </Link>
          </footer>
        </div>

        {/* ── SIDEBAR COLUMN ── */}
        <div className="w-full flex flex-col gap-8 lg:sticky lg:top-24 lg:self-start">
          {/* BÀI VIẾT MỚI NHẤT (5 posts) */}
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
                      
                      {/* Title & Excerpt */}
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
