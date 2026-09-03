import React, { useEffect, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { api } from "@/services/api";
import { 
  Search as SearchIcon, 
  BookOpen, 
  Calendar, 
  MapPin, 
  Heart, 
  Users, 
  ArrowLeft, 
  ChevronRight, 
  User, 
  AlertCircle,
  FileQuestion,
  MessageCircle,
  Clock
} from "lucide-react";
import { LunarCalendarWidget } from "@/components/LunarCalendarWidget";
import { AdvertisementWidget } from "@/components/AdvertisementWidget";
import { Button } from "@/components/ui/button";
import { DetailPostDialogContent, parseImages, extractPlainText } from "@/components/CommunityFeed";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export const Search: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get("q") || "";
  
  const [localQuery, setLocalQuery] = useState(query);
  const [posts, setPosts] = useState<any[]>([]);
  const [newsfeedPosts, setNewsfeedPosts] = useState<any[]>([]);
  const [selectedNewsfeedPost, setSelectedNewsfeedPost] = useState<any | null>(null);
  const [events, setEvents] = useState<any[]>([]);
  const [latestPosts, setLatestPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"posts" | "newsfeed" | "events">("posts");

  // Ad Settings
  const [adImage, setAdImage] = useState<string | null>(null);
  const [adLink, setAdLink] = useState<string | null>(null);
  const [additionalAds, setAdditionalAds] = useState<string | null>(null);

  useEffect(() => {
    setLocalQuery(query);
    
    const fetchResults = async () => {
      if (!query.trim()) {
        setPosts([]);
        setNewsfeedPosts([]);
        setEvents([]);
        return;
      }
      
      setLoading(true);
      setError(null);
      
      try {
        const [postsData, newsfeedData, eventsData, latestData, settingsData] = await Promise.all([
          api.contents.getAll("Post", undefined, 50, 0, query),
          api.contents.getAll("CommunityPost", undefined, 50, 0, query),
          api.events.getAll(query),
          api.contents.getAll("Post", undefined, 5, 0),
          api.systemSettings.getAll()
        ]);
        
        setPosts(postsData);
        setNewsfeedPosts(newsfeedData);
        setEvents(eventsData);
        setLatestPosts(latestData);
        
        const adImg = settingsData["HomepageAdImage"];
        const adLnk = settingsData["HomepageAdLink"];
        setAdImage(adImg || null);
        setAdLink(adLnk || null);
        setAdditionalAds(settingsData["HomepageAdImagesJson"] || null);

        // Auto-switch tab if current tab is empty and another has results
        if (postsData.length > 0) {
          setActiveTab("posts");
        } else if (newsfeedData.length > 0) {
          setActiveTab("newsfeed");
        } else if (eventsData.length > 0) {
          setActiveTab("events");
        } else {
          setActiveTab("posts");
        }
      } catch (err: any) {
        console.error("Error fetching search results", err);
        setError("Không thể thực hiện tìm kiếm. Vui lòng thử lại sau.");
      } finally {
        setLoading(false);
      }
    };

    fetchResults();
  }, [query]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (localQuery.trim()) {
      setSearchParams({ q: localQuery.trim() });
    }
  };

  const handleInteract = async (eventId: string, type: "Interested" | "Attending") => {
    try {
      const result = await api.events.interact(eventId, type);
      setEvents((prev) =>
        prev.map((e) => {
          if (e.id === eventId) {
            return {
              ...e,
              interestedCount: result.interestedCount,
              attendingCount: result.attendingCount,
            };
          }
          return e;
        })
      );
    } catch (err: any) {
      console.error("Failed to interact with event", err);
    }
  };

  return (
    <div className="container mx-auto px-4 py-10 font-sans">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* ── MAIN SEARCH RESULTS COLUMN ── */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          {/* Breadcrumbs */}
          <div className="flex items-center gap-1 text-xs text-stone-500 bg-stone-50 py-2 px-3 rounded-lg w-fit">
            <Link to="/" className="hover:text-primary transition-colors">Trang chủ</Link>
            <ChevronRight className="h-3 w-3" />
            <span className="text-stone-850 font-semibold">Tìm kiếm</span>
          </div>

          {/* Search bar inside the page */}
          <div className="bg-stone-50/50 border border-stone-200/80 rounded-2xl p-6 shadow-sm">
            <h1 className="text-xl md:text-2xl font-extrabold font-heading text-stone-900 mb-4 flex items-center gap-2">
              <SearchIcon className="h-6 w-6 text-primary" />
              Tìm kiếm nội dung trên trang web
            </h1>
            <form onSubmit={handleSearchSubmit} className="flex gap-2">
              <div className="relative flex-1">
                <input
                  type="text"
                  placeholder="Nhập từ khóa tìm kiếm..."
                  value={localQuery}
                  onChange={(e) => setLocalQuery(e.target.value)}
                  className="w-full h-11 pl-4 pr-10 rounded-xl border border-stone-200 bg-white text-sm focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-all"
                />
                {localQuery && (
                  <button 
                    type="button" 
                    onClick={() => setLocalQuery("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 text-xs font-semibold"
                  >
                    Xóa
                  </button>
                )}
              </div>
              <Button type="submit" className="h-11 bg-primary text-white hover:bg-primary/95 rounded-xl px-6">
                Tìm kiếm
              </Button>
            </form>
            {query && (
              <p className="text-xs text-stone-500 mt-3">
                Kết quả tìm kiếm cho từ khóa: <span className="font-bold text-stone-850">“{query}”</span>
              </p>
            )}
          </div>

          {/* Error View */}
          {error && (
            <div className="flex items-center gap-3 p-4 rounded-xl bg-rose-50 border border-rose-100 text-rose-800 text-sm">
              <AlertCircle className="h-5 w-5 shrink-0 text-rose-600" />
              <p>{error}</p>
            </div>
          )}

          {/* Loading Skeleton */}
          {loading ? (
            <div className="space-y-6 animate-pulse mt-4">
              <div className="flex gap-4 border-b border-stone-100 pb-2">
                <div className="h-8 bg-stone-200 rounded w-24"></div>
                <div className="h-8 bg-stone-200 rounded w-24"></div>
              </div>
              <div className="space-y-4">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="border border-stone-100 rounded-xl p-5 space-y-3">
                    <div className="h-6 bg-stone-200 rounded w-3/4"></div>
                    <div className="h-4 bg-stone-200 rounded w-full"></div>
                    <div className="h-3 bg-stone-200 rounded w-1/4"></div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <>
              {query.trim() && !error && (
                <div className="flex flex-col gap-6">
                  {/* Tabs */}
                  <div className="flex border-b border-stone-200 overflow-x-auto">
                    <button
                      onClick={() => setActiveTab("posts")}
                      className={`px-5 py-3 text-sm font-bold border-b-2 transition-all flex items-center gap-2 shrink-0 ${
                        activeTab === "posts"
                          ? "border-primary text-primary"
                          : "border-transparent text-stone-500 hover:text-stone-800"
                      }`}
                    >
                      <BookOpen className="h-4 w-4" />
                      Bài viết ({posts.length})
                    </button>
                    <button
                      onClick={() => setActiveTab("newsfeed")}
                      className={`px-5 py-3 text-sm font-bold border-b-2 transition-all flex items-center gap-2 shrink-0 ${
                        activeTab === "newsfeed"
                          ? "border-primary text-primary"
                          : "border-transparent text-stone-500 hover:text-stone-800"
                      }`}
                    >
                      <MessageCircle className="h-4 w-4" />
                      Góc tu học ({newsfeedPosts.length})
                    </button>
                    <button
                      onClick={() => setActiveTab("events")}
                      className={`px-5 py-3 text-sm font-bold border-b-2 transition-all flex items-center gap-2 shrink-0 ${
                        activeTab === "events"
                          ? "border-primary text-primary"
                          : "border-transparent text-stone-500 hover:text-stone-800"
                      }`}
                    >
                      <Calendar className="h-4 w-4" />
                      Sự kiện &amp; Khóa tu ({events.length})
                    </button>
                  </div>

                  {/* Tab Contents: Posts */}
                  {activeTab === "posts" && (
                    <div className="flex flex-col gap-5">
                      {posts.length === 0 ? (
                        <div className="text-center py-16 border-2 border-dashed border-stone-200 rounded-2xl bg-stone-50/50 flex flex-col items-center gap-3">
                          <FileQuestion className="h-10 w-10 text-stone-400" />
                          <p className="text-stone-500 text-sm font-medium">Không tìm thấy bài viết nào phù hợp.</p>
                          <p className="text-stone-400 text-xs max-w-sm">Mẹo: Thử sử dụng các từ khóa ngắn gọn hơn hoặc không dấu như "khoa tu", "chia se".</p>
                        </div>
                      ) : (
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
                      )}
                    </div>
                  )}

                  {/* Tab Contents: Newsfeed */}
                  {activeTab === "newsfeed" && (
                    <div className="flex flex-col gap-5">
                      {newsfeedPosts.length === 0 ? (
                        <div className="text-center py-16 border-2 border-dashed border-stone-200 rounded-2xl bg-stone-50/50 flex flex-col items-center gap-3">
                          <FileQuestion className="h-10 w-10 text-stone-400" />
                          <p className="text-stone-500 text-sm font-medium">Không tìm thấy bài viết chia sẻ nào trong Góc tu học phù hợp.</p>
                          <p className="text-stone-400 text-xs max-w-sm">Mẹo: Thử tìm kiếm theo chủ đề tu học hoặc từ khóa nội dung.</p>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          {newsfeedPosts.map((nPost) => {
                            const imgs = parseImages(nPost.imageUrl);
                            const plainSnippet = extractPlainText(nPost.body);
                            return (
                              <article
                                key={nPost.id}
                                onClick={() => setSelectedNewsfeedPost(nPost)}
                                className="group bg-white border border-stone-200 rounded-2xl overflow-hidden shadow-sm hover:shadow-lg hover:-translate-y-1 hover:border-primary/30 transition-all duration-300 flex flex-col h-full cursor-pointer"
                              >
                                {imgs.length > 0 && (
                                  <div className="aspect-[16/9] w-full overflow-hidden bg-stone-100 relative">
                                    <img
                                      src={imgs[0]}
                                      alt="Newsfeed preview"
                                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                    />
                                    {imgs.length > 1 && (
                                      <span className="absolute bottom-2 right-2 bg-black/60 backdrop-blur-xs text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                                        +{imgs.length - 1} ảnh
                                      </span>
                                    )}
                                  </div>
                                )}
                                <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                                  <div className="space-y-2">
                                    <div className="flex items-center gap-2.5">
                                      {nPost.author?.avatarUrl ? (
                                        <img src={nPost.author.avatarUrl} alt={nPost.authorName} className="h-7 w-7 rounded-full object-cover border border-stone-100" />
                                      ) : (
                                        <div className="h-7 w-7 bg-primary/10 text-primary font-bold text-xs rounded-full flex items-center justify-center">
                                          {nPost.authorName ? nPost.authorName.charAt(0).toUpperCase() : "U"}
                                        </div>
                                      )}
                                      <div>
                                        <p className="font-semibold text-xs text-zinc-900 leading-tight">{nPost.authorName || "Thành viên ẩn danh"}</p>
                                        <div className="flex items-center gap-1 text-[10px] text-stone-400 mt-0.5">
                                          <Clock className="h-2.5 w-2.5" />
                                          <span>{new Date(nPost.createdAt).toLocaleDateString("vi-VN")}</span>
                                        </div>
                                      </div>
                                    </div>
                                    <p className="text-stone-700 text-xs leading-relaxed line-clamp-3">
                                      {plainSnippet}
                                    </p>
                                  </div>
                                  <div className="pt-2.5 border-t border-stone-100 flex items-center justify-between text-xs">
                                    <span className="text-stone-400 text-[11px] group-hover:text-primary font-medium transition-colors">
                                      Xem bài viết & bình luận →
                                    </span>
                                  </div>
                                </div>
                              </article>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Tab Contents: Events */}
                  {activeTab === "events" && (
                    <div className="flex flex-col gap-5">
                      {events.length === 0 ? (
                        <div className="text-center py-16 border-2 border-dashed border-stone-200 rounded-2xl bg-stone-50/50 flex flex-col items-center gap-3">
                          <FileQuestion className="h-10 w-10 text-stone-400" />
                          <p className="text-stone-500 text-sm font-medium">Không tìm thấy sự kiện nào phù hợp.</p>
                          <p className="text-stone-400 text-xs max-w-sm">Mẹo: Thử nhập tên sự kiện hoặc địa điểm tổ chức để tìm kiếm.</p>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          {events.map((event) => {
                            const targetUrl = event.url?.trim() || `/retreat/${event.id}/register`;
                            const isExternal = /^https?:\/\//i.test(targetUrl);
                            const LinkComponent = ({ children, className }: { children: React.ReactNode; className?: string }) =>
                              isExternal ? (
                                <a href={targetUrl} target="_blank" rel="noopener noreferrer" className={className}>
                                  {children}
                                </a>
                              ) : (
                                <Link to={targetUrl} className={className}>
                                  {children}
                                </Link>
                              );

                            return (
                              <div key={event.id} className="bg-white rounded-2xl border border-stone-200/60 shadow-sm overflow-hidden flex flex-col justify-between h-full group hover:shadow-md transition-all duration-300">
                                <div>
                                  <LinkComponent className="block aspect-[16/9] w-full bg-stone-100 overflow-hidden relative cursor-pointer">
                                    {event.thumbnail || event.posterUrl ? (
                                      <img 
                                        src={event.thumbnail || event.posterUrl} 
                                        alt={event.title} 
                                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                      />
                                    ) : (
                                      <div className="w-full h-full flex items-center justify-center text-stone-300 font-bold text-lg bg-stone-50">
                                        Tuổi Trẻ Vạn Đức
                                      </div>
                                    )}
                                  </LinkComponent>
                                  <div className="p-5 flex flex-col gap-2">
                                    <LinkComponent className="inline-block">
                                      <h3 className="font-heading text-base font-bold text-neutral-850 line-clamp-1 leading-tight group-hover:text-primary transition-colors" title={event.title}>
                                        {event.title}
                                      </h3>
                                    </LinkComponent>
                                  <div className="flex flex-col gap-1 text-[11px] text-stone-500 font-medium mt-1">
                                    <span className="flex items-center gap-1.5 text-xs text-stone-400 font-semibold mb-1">
                                      <Calendar className="h-3.5 w-3.5 text-primary" />
                                      {new Date(event.date).toLocaleDateString("vi-VN", {
                                        weekday: "long",
                                        year: "numeric",
                                        month: "long",
                                        day: "numeric",
                                      })}
                                    </span>
                                    <span className="flex items-center gap-1 truncate max-w-[280px] text-stone-400" title={event.location}>
                                      <MapPin className="h-3.5 w-3.5 text-primary shrink-0" />
                                      {event.location}
                                    </span>
                                  </div>
                                </div>
                              </div>
                              <div className="p-5 pt-0 flex flex-col gap-2">
                                <div className="flex items-center justify-between border-t border-stone-100 pt-3 text-xs">
                                  <div className="flex gap-3">
                                    <span className="flex items-center gap-0.5 text-stone-500 font-semibold">
                                      <Heart className="h-3.5 w-3.5 text-rose-500 shrink-0" /> {event.interestedCount}
                                    </span>
                                    <span className="flex items-center gap-0.5 text-stone-500 font-semibold">
                                      <Users className="h-3.5 w-3.5 text-primary shrink-0" /> {event.attendingCount}
                                    </span>
                                  </div>
                                  <div className="flex gap-1.5 shrink-0">
                                    <Button size="sm" variant="outline" onClick={() => handleInteract(event.id, "Interested")} className="h-7 px-2.5 text-xs font-semibold border-sky-600 text-sky-800 hover:bg-sky-900 hover:text-white shrink-0">Quan tâm</Button>
                                    <Button size="sm" onClick={() => handleInteract(event.id, "Attending")} className="h-7 px-2.5 text-xs font-semibold bg-primary hover:bg-primary/90 text-white shrink-0">Tham gia</Button>
                                  </div>
                                </div>
                              </div>
                            </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* No query provided state */}
              {!query.trim() && (
                <div className="text-center py-20 border-2 border-dashed border-stone-200 rounded-2xl bg-stone-50/50 flex flex-col items-center gap-3">
                  <SearchIcon className="h-12 w-12 text-stone-300" />
                  <p className="text-stone-500 text-sm font-medium">Nhập từ khóa ở khung phía trên để bắt đầu tìm kiếm.</p>
                </div>
              )}
            </>
          )}

          {/* Footer Back action */}
          <footer className="border-t border-stone-200 pt-6 mt-4 flex justify-start items-center">
            <Link to="/" className="inline-flex items-center gap-1.5 text-xs font-bold text-stone-600 hover:text-primary transition-colors">
              <ArrowLeft className="h-4 w-4" />
              Về Trang chủ
            </Link>
          </footer>
        </div>

        {/* ── SIDEBAR COLUMN ── */}
        <div className="w-full flex flex-col gap-8 lg:sticky lg:top-24 lg:self-start">
          {/* LATEST POSTS */}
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

      {/* Newsfeed Detail Dialog */}
      <Dialog open={!!selectedNewsfeedPost} onOpenChange={(open) => !open && setSelectedNewsfeedPost(null)}>
        <DialogContent className="max-w-[95vw] sm:max-w-[90vw] md:max-w-[950px] lg:max-w-[1100px] w-full max-h-[92vh] md:max-h-[85vh] h-[90vh] md:h-[82vh] overflow-hidden rounded-2xl p-0 border border-stone-200/80 shadow-2xl bg-white">
          <DialogHeader className="sr-only">
            <DialogTitle>Chi tiết bài viết</DialogTitle>
          </DialogHeader>
          {selectedNewsfeedPost && (
            <DetailPostDialogContent
              post={selectedNewsfeedPost}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};
