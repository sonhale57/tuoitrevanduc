import React, { useEffect, useState, useRef, useCallback } from "react";
import { Link } from "react-router-dom";
import { api } from "@/services/api";
import { Button } from "@/components/ui/button";
import {
  Calendar,
  MapPin,
  Users,
  Heart,
  CheckCircle2,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  PlayCircle,
  Play,
  Pause,
  Volume2,
  VolumeX
} from "lucide-react";
import ReactPlayer from "react-player";
import useEmblaCarousel from "embla-carousel-react";
import Autoplay from "embla-carousel-autoplay";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { CategoryGrid, CategoryCard, CategoryCarousel } from "@/components/CategoryDisplayTemplates";
import { CommunityFeed } from "@/components/CommunityFeed";
import { LunarCalendarWidget } from "@/components/LunarCalendarWidget";
import { AdvertisementWidget } from "@/components/AdvertisementWidget";

// ─── Utility ──────────────────────────────────────────────────────────────────
function extractYoutubeId(url: string): string | null {
  if (!url) return null;
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/v\/([a-zA-Z0-9_-]{11})/,
  ];
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return match[1];
  }
  return null;
}

// ─── Hero Slider ──────────────────────────────────────────────────────────────
const HeroSlider: React.FC<{ slides: any[] }> = ({ slides }) => {
  const [current, setCurrent] = useState(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const goTo = useCallback((idx: number) => {
    setCurrent((idx + slides.length) % slides.length);
  }, [slides.length]);

  // Auto-advance every 5s when multiple slides
  useEffect(() => {
    if (slides.length <= 1) return;
    timerRef.current = setInterval(() => {
      setCurrent((prev) => (prev + 1) % slides.length);
    }, 5000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [slides.length]);

  const slide = slides[current];

  return (
    <section className="relative overflow-hidden">
      {/* Background image */}
      <div className="relative min-h-[calc(100dvh-4rem)] w-full flex flex-col">
        {slide.imageUrl ? (
          <img
            key={slide.id}
            src={slide.imageUrl}
            alt={slide.title}
            className="absolute inset-0 w-full h-full object-cover transition-opacity duration-700"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-accent/10 to-stone-100" />
        )}
        {/* Overlay */}
        <div className="absolute inset-0 bg-gradient-to-r from-cyan-950/80 via-cyan-950/10 to-transparent" />

        {/* Content */}
        <div className="container mx-auto relative z-10 flex flex-col items-start justify-center text-left flex-1 px-4 py-16 gap-5">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white/20 text-white backdrop-blur-sm border border-white/30 animate-pulse">
            🌱 Chào mừng đến với Đạo tràng Tuổi trẻ Vạn Đức
          </span>
          <h1 className="font-heading text-3xl sm:text-5xl font-bold tracking-tight text-white drop-shadow-md max-w-3xl">
            {slide.title}
          </h1>
          {slide.subtitle && (
            <p className="max-w-2xl text-white/80 text-sm sm:text-base leading-relaxed">
              {slide.subtitle}
            </p>
          )}
          {slide.buttonText && slide.buttonLink && (
            <div className="flex flex-wrap gap-4 justify-start mt-2">
              <Link to={slide.buttonLink}>
                <Button size="lg" className="bg-accent hover:bg-accent/90 rounded-full px-8 text-white shadow-lg">
                  {slide.buttonText}
                </Button>
              </Link>
            </div>
          )}
        </div>

        {/* Prev / Next buttons (only when multiple slides) */}
        {slides.length > 1 && (
          <>
            {/* Dots */}
            <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-20 flex gap-2">
              {slides.map((_, i) => (
                <button
                  key={i}
                  onClick={() => goTo(i)}
                  className={cn(
                    "rounded-full transition-all duration-300",
                    i === current
                      ? "w-6 h-2.5 bg-white"
                      : "w-2.5 h-2.5 bg-white/40 hover:bg-white/70"
                  )}
                  aria-label={`Slide ${i + 1}`}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
};

// ─── Default Hero (fallback when no heroSettings) ─────────────────────────────
const DefaultHero: React.FC = () => (
  <section className="relative overflow-hidden bg-gradient-to-br from-primary/5 via-accent/5 to-white min-h-[calc(100dvh-4rem)] py-20 px-4 flex items-center justify-center">
    <div className="container mx-auto text-center flex flex-col items-center justify-center gap-6">
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-primary/10 text-primary animate-pulse">
        🌱 Chào mừng bạn đến với Đạo tràng Tuổi trẻ Vạn Đức
      </span>
      <h1 className="font-heading text-4xl sm:text-6xl font-bold tracking-tight text-neutral-900">
        Nơi Nuôi Dưỡng Tâm Hồn <br />
        <span className="text-primary">Tìm Lại Sự An Yên</span>
      </h1>
      <p className="max-w-2xl text-stone-600 text-sm sm:text-base leading-relaxed">
        Kết nối những tâm hồn trẻ tuổi trên con đường học hỏi Phật pháp, rèn luyện chánh niệm thông qua các buổi sinh hoạt định kỳ, khóa tu thiền và hoạt động phụng sự xã hội đầy ý nghĩa.
      </p>
      <div className="flex flex-wrap gap-4 justify-center mt-4">
        <Link to="/register-retreat">
          <Button size="lg" className="bg-accent hover:bg-accent/90 rounded-full px-8 text-white">
            Đăng ký Khóa tu
          </Button>
        </Link>
        <Link to="/tra-cuu-dang-ky">
          <Button size="lg" variant="outline" className="rounded-full px-8">
            Tra cứu Đăng ký
          </Button>
        </Link>
      </div>
    </div>
  </section>
);

// ─── Minimal Custom Player ────────────────────────────────────────────────────
const MinimalYouTubePlayer: React.FC<{ videoId: string }> = ({ videoId }) => {
  const [playing, setPlaying] = useState(false);
  const [played, setPlayed] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.8);
  const [muted, setMuted] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);
  const playerRef = useRef<any>(null);

  const handlePlayPause = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (!hasInteracted) setHasInteracted(true);
    setPlaying(!playing);
  };

  const handleProgress = (state: any) => {
    setPlayed(state.played);
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newPlayed = parseFloat(e.target.value);
    setPlayed(newPlayed);
    playerRef.current?.seekTo(newPlayed);
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setVolume(parseFloat(e.target.value));
    if (muted) setMuted(false);
  };

  const toggleMute = () => setMuted(!muted);

  const formatTime = (seconds: number) => {
    const date = new Date(seconds * 1000);
    const hh = date.getUTCHours();
    const mm = date.getUTCMinutes();
    const ss = date.getUTCSeconds().toString().padStart(2, "0");
    if (hh) return `${hh}:${mm.toString().padStart(2, "0")}:${ss}`;
    return `${mm}:${ss}`;
  };

  const Player: any = ReactPlayer;

  return (
    <div className="relative w-full h-full bg-black group overflow-hidden">
      {/* 
        Let the iframe receive clicks for native interaction if needed, 
        or we handle it via our overlay.
      */}
      <div className="absolute inset-0 scale-[1.02]">
        {hasInteracted ? (
          <Player
            ref={playerRef}
            url={`https://www.youtube.com/watch?v=${videoId}`}
            width="100%"
            height="100%"
            playing={playing}
            volume={volume}
            muted={muted}
            onProgress={handleProgress}
            onDuration={setDuration}
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            controls={false}
            config={{
              youtube: {
                playerVars: {
                  controls: 0,
                  showinfo: 0,
                  rel: 0,
                  modestbranding: 1,
                  iv_load_policy: 3,
                  disablekb: 1,
                  fs: 0,
                }
              } as any
            }}
          />
        ) : (
          <img 
            src={`https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`} 
            alt="Video Thumbnail" 
            className="w-full h-full object-cover" 
          />
        )}
      </div>

      {/* Click overlay to play/pause */}
      {!playing && (
        <div
          className="absolute inset-0 cursor-pointer flex items-center justify-center z-10"
          onClick={handlePlayPause}
        >
          <div className="bg-primary/90 p-4 rounded-full text-white shadow-lg transition-transform hover:scale-110">
            <Play className="h-8 w-8 fill-white ml-1" />
          </div>
        </div>
      )}

      {/* Custom Bottom Controls */}
      <div 
        className={cn(
          "absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent pt-12 pb-4 px-4 transition-opacity duration-300 z-20 flex flex-col gap-3",
          playing ? "opacity-0 group-hover:opacity-100" : "opacity-100"
        )} 
        onClick={e => e.stopPropagation()}
      >
        {/* Progress Bar */}
        <div className="relative w-full h-1.5 bg-white/30 rounded-full group/slider cursor-pointer flex items-center">
          <div className="absolute h-full bg-primary rounded-full pointer-events-none" style={{ width: `${played * 100}%` }} />
          <input
            type="range" min={0} max={1} step="any"
            value={played}
            onChange={handleSeek}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          />
        </div>

        {/* Control Buttons */}
        <div className="flex items-center justify-between text-white text-xs font-medium">
          <div className="flex items-center gap-4">
            <button onClick={handlePlayPause} className="hover:text-primary transition-colors focus:outline-none">
              {playing ? <Pause className="h-5 w-5 fill-current" /> : <Play className="h-5 w-5 fill-current" />}
            </button>
            <div className="flex items-center gap-2 group/vol">
              <button onClick={toggleMute} className="hover:text-primary transition-colors focus:outline-none">
                {muted || volume === 0 ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
              </button>
              <input
                type="range" min={0} max={1} step="any"
                value={muted ? 0 : volume}
                onChange={handleVolumeChange}
                className="w-0 opacity-0 group-hover/vol:w-16 group-hover/vol:opacity-100 transition-all duration-300 cursor-pointer h-1 rounded-full appearance-none"
                style={{ background: `linear-gradient(to right, white ${volume * 100}%, rgba(255,255,255,0.3) ${volume * 100}%)` }}
              />
            </div>
            <span className="text-stone-300">
              <span className="text-white">{formatTime(played * duration)}</span> / {formatTime(duration)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

// ─── YouTube Playlist ─────────────────────────────────────────────────────────
const YouTubePlaylist: React.FC<{ videos: any[] }> = ({ videos }) => {
  const [activeIdx, setActiveIdx] = useState(0);
  const activeVideo = videos[activeIdx];
  const videoId = extractYoutubeId(activeVideo?.youtubeUrl || "");

  return (
    <section className="container mx-auto px-4 flex flex-col gap-6">
      <div>
        <h2 className="font-heading text-2xl sm:text-3xl font-bold">Video &amp; Pháp Thoại</h2>
        <p className="text-xs sm:text-sm text-stone-500 mt-1">Những bài giảng và ghi lại hoạt động của đạo tràng</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-6">
        {/* Main Player */}
        <div className="lg:col-span-2 flex flex-col gap-3">
          <div className="rounded-2xl overflow-hidden bg-black aspect-video shadow-lg">
            {videoId ? (
              <MinimalYouTubePlayer videoId={videoId} />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-stone-400">
                <PlayCircle className="h-12 w-12" />
              </div>
            )}
          </div>
          {activeVideo && (
            <div className="px-1">
              <h3 className="font-heading font-bold text-base text-stone-800 line-clamp-2">
                {activeVideo.title || "Chưa có tiêu đề"}
              </h3>
              {activeVideo.description && (
                <p className="text-xs text-stone-500 mt-1 line-clamp-2">{activeVideo.description}</p>
              )}
            </div>
          )}
        </div>

        {/* Playlist Sidebar — constrained to match video player height */}
        <div className="flex flex-col gap-2 overflow-y-auto pr-1 max-h-[50vh] lg:max-h-[420px]"
          style={{ scrollbarWidth: "thin" }}>
          <p className="text-xs font-bold text-stone-400 uppercase tracking-wider px-1">
            Danh sách ({videos.length} video)
          </p>
          {videos.map((video, idx) => {
            const vid = extractYoutubeId(video.youtubeUrl);
            const isActive = idx === activeIdx;
            return (
              <button
                key={video.id}
                onClick={() => setActiveIdx(idx)}
                className={cn(
                  "flex gap-3 items-center p-2.5 rounded-xl text-left transition-all w-full group",
                  isActive
                    ? "bg-primary/10 border border-primary/20"
                    : "hover:bg-stone-100 border border-transparent"
                )}
              >
                {/* Thumbnail */}
                <div className="relative w-20 h-12 rounded-lg overflow-hidden flex-shrink-0 bg-stone-100">
                  {vid ? (
                    <img
                      src={`https://img.youtube.com/vi/${vid}/mqdefault.jpg`}
                      alt={video.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Play className="h-4 w-4 text-stone-300" />
                    </div>
                  )}
                  {/* Play overlay */}
                  <div className={cn(
                    "absolute inset-0 flex items-center justify-center transition-all",
                    isActive ? "bg-primary/30" : "bg-black/0 group-hover:bg-black/20"
                  )}>
                    <div className={cn(
                      "rounded-full p-1 transition-all",
                      isActive ? "bg-primary/80" : "bg-black/40 opacity-0 group-hover:opacity-100"
                    )}>
                      <Play className="h-3 w-3 text-white fill-white" />
                    </div>
                  </div>
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <p className={cn(
                    "text-xs font-semibold line-clamp-2 leading-tight",
                    isActive ? "text-primary" : "text-stone-700"
                  )}>
                    {video.title || "Chưa có tiêu đề"}
                  </p>
                  <p className="text-[10px] text-stone-400 mt-0.5">#{idx + 1}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};

// ─── Gallery Carousel ─────────────────────────────────────────────────────────
const GalleryCarousel: React.FC<{ images: any[] }> = ({ images }) => {
  const [selectedImage, setSelectedImage] = useState<any>(null);
  
  if (!images || images.length === 0) return null;

  // Duplicate images to create a seamless infinite marquee effect
  const marqueeImages = [...images, ...images];

  return (
    <section className="flex flex-col gap-6 py-8">
      <div className="container mx-auto px-4">
        <h2 className="font-heading text-2xl sm:text-3xl font-bold">Thư viện ảnh</h2>
        <p className="text-xs sm:text-sm text-stone-500 mt-1">Những khoảnh khắc đáng nhớ của đạo tràng</p>
      </div>

      <div className="container mx-auto px-4 relative w-full flex items-center py-2 overflow-hidden" style={{ maskImage: "linear-gradient(to right, transparent, black 5%, black 95%, transparent)", WebkitMaskImage: "linear-gradient(to right, transparent, black 5%, black 95%, transparent)" }}>
        {/* Marquee Container */}
        <div className="animate-marquee hover:[animation-play-state:paused] flex gap-4 w-max">
          {marqueeImages.map((img, idx) => (
            <div
              key={`${img.id}-${idx}`}
              onClick={() => setSelectedImage(img)}
              className="relative w-64 md:w-72 flex-shrink-0 h-48 md:h-52 rounded-2xl overflow-hidden bg-stone-100 group border border-stone-200 shadow-sm hover:shadow-md transition-all cursor-pointer"
            >
              <img
                src={img.imageUrl}
                alt={img.title || "Gallery"}
                loading="lazy"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-in-out"
              />
              {img.title && (
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-3">
                  <p className="text-white text-xs font-semibold line-clamp-2">{img.title}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
      
      <Dialog open={!!selectedImage} onOpenChange={(open) => !open && setSelectedImage(null)}>
        <DialogContent className="max-w-5xl p-0 bg-transparent border-none shadow-none flex justify-center items-center">
          {selectedImage && (
            <img 
              src={selectedImage.imageUrl} 
              alt={selectedImage.title || "Gallery Image"} 
              className="max-w-full max-h-[90vh] object-contain rounded-lg shadow-2xl"
            />
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
};

// ─── Dynamic Category Section ──────────────────────────────────────────────────
const DynamicCategorySection: React.FC<{ block: any }> = ({ block }) => {
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPosts = async () => {
      try {
        const data = await api.contents.getAll("Post", block.categoryId, 10);
        setPosts(data); // Fetch up to 10 latest posts for the block
      } catch (err) {
        console.error("Failed to fetch posts for category", block.categoryId);
      } finally {
        setLoading(false);
      }
    };
    fetchPosts();
  }, [block.categoryId]);

  if (loading) {
    return (
      <div className="container mx-auto px-4 flex flex-col gap-8 py-4">
        <div className="h-8 w-48 bg-stone-100 animate-pulse rounded"></div>
        <div className="grid md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-48 rounded-xl bg-stone-100 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (posts.length === 0) return null;

  if (block.template === "carousel") {
    return <CategoryCarousel categoryName={block.categoryName} categoryId={block.categoryId} posts={posts} />;
  }
  if (block.template === "card") {
    return <CategoryCard categoryName={block.categoryName} categoryId={block.categoryId} posts={posts} />;
  }
  return <CategoryGrid categoryName={block.categoryName} categoryId={block.categoryId} posts={posts} />;
};

// ─── Main Component ───────────────────────────────────────────────────────────
export const Home: React.FC = () => {
  const [carouselEvents, setCarouselEvents] = useState<any[]>([]);
  const [heroSlides, setHeroSlides] = useState<any[]>([]);
  const [videos, setVideos] = useState<any[]>([]);
  const [gallery, setGallery] = useState<any[]>([]);
  const [categoryBlocks, setCategoryBlocks] = useState<any[]>([]);
  const [adImage, setAdImage] = useState<string | null>(null);
  const [adLink, setAdLink] = useState<string | null>(null);
  const [additionalAds, setAdditionalAds] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  const [emblaRef, emblaApi] = useEmblaCarousel(
    { loop: true, align: 'start', dragFree: true }, 
    [Autoplay({ delay: 4000, stopOnInteraction: true })]
  );

  const handlePrev = useCallback(() => {
    if (emblaApi) emblaApi.scrollPrev();
  }, [emblaApi]);

  const handleNext = useCallback(() => {
    if (emblaApi) emblaApi.scrollNext();
  }, [emblaApi]);

  const showToast = (message: string, type: "success" | "error" = "success") => {
    setToast({ message, type });
  };

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const fetchData = async () => {
    try {
      const [eventsData, heroData, videoData, galleryData, settingsData] = await Promise.all([
        api.events.getAll(),
        api.heroSettings.getAll(),
        api.videoPlaylists.getAll(),
        api.galleryImages.getAll(),
        api.systemSettings.getAll(),
      ]);

      const sortedForCarousel = [...eventsData]
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
        .slice(0, 10);
      setCarouselEvents(sortedForCarousel);

      // Only show active hero slides, sorted by displayOrder
      const activeHero = heroData
        .filter((h: any) => h.isActive)
        .sort((a: any, b: any) => a.displayOrder - b.displayOrder);
      setHeroSlides(activeHero);

      // Only active videos
      const activeVideos = videoData
        .filter((v: any) => v.isActive)
        .sort((a: any, b: any) => a.displayOrder - b.displayOrder);
      setVideos(activeVideos);

      // Only active gallery images
      const activeGallery = galleryData
        .filter((g: any) => g.isActive)
        .sort((a: any, b: any) => a.displayOrder - b.displayOrder);
      setGallery(activeGallery);

      // Parse Category Blocks
      if (settingsData["HomepageCategoryBlocks"]) {
        const blocks = JSON.parse(settingsData["HomepageCategoryBlocks"]);
        const activeBlocks = blocks
          .filter((b: any) => b.isActive)
          .sort((a: any, b: any) => a.displayOrder - b.displayOrder);
        setCategoryBlocks(activeBlocks);
      }
      
      // Parse Advertisement settings
      const adImg = settingsData["HomepageAdImage"];
      if (adImg) {
        setAdImage(adImg);
      }
      const adLnk = settingsData["HomepageAdLink"];
      if (adLnk) {
        setAdLink(adLnk);
      }
      setAdditionalAds(settingsData["HomepageAdImagesJson"] || null);
    } catch (err) {
      console.error("Error loading home data", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleInteract = async (eventId: string, type: "Interested" | "Attending") => {
    try {
      const result = await api.events.interact(eventId, type);
      const updateFn = (prev: any[]) =>
        prev.map((e) => {
          if (e.id === eventId) {
            return {
              ...e,
              interestedCount: result.interestedCount,
              attendingCount: result.attendingCount,
            };
          }
          return e;
        });
      setCarouselEvents(updateFn);
      showToast(
        type === "Interested"
          ? "Đăng ký quan tâm sự kiện thành công!"
          : "Đăng ký tham gia sự kiện thành công!",
        "success"
      );
    } catch (err: any) {
      setToast({ message: "Không thể thực hiện tương tác sự kiện", type: "error" });
    }
  };

  return (
    <div className="font-sans pb-16 bg-stone-50/30">
      {/* Toast popup */}
      {toast && (
        <div className={cn(
          "fixed top-20 right-4 z-50 flex items-center gap-2 rounded-lg px-4 py-3 text-sm font-semibold shadow-lg animate-in slide-in-from-top-5 duration-300",
          toast.type === "success" ? "bg-emerald-50 text-emerald-800 border border-emerald-100" : "bg-rose-50 text-rose-800 border border-rose-100"
        )}>
          {toast.type === "success" ? <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" /> : <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />}
          {toast.message}
          <button onClick={() => setToast(null)} className="ml-2 hover:opacity-70 text-xs font-bold font-sans">✕</button>
        </div>
      )}

      {/* ── Hero Slider ──────────────────────────────────────────────────────── */}
      {loading ? (
        <div className="w-full aspect-[21/9] bg-stone-100 animate-pulse" />
      ) : heroSlides.length > 0 ? (
        <HeroSlider slides={heroSlides} />
      ) : (
        <DefaultHero />
      )}

      {/* ── Khóa tu nổi bật & Sự kiện (Carousel) ──────────────────────────────── */}
      {!loading && carouselEvents.length > 0 && (
        <section className="container mx-auto px-4 py-12">
          <div className="flex flex-col gap-6">
            <div className="flex items-center justify-between border-b border-stone-200 pb-2">
              <h2 className="font-heading text-2xl sm:text-3xl font-extrabold text-stone-900 tracking-tight flex items-center gap-2">
                <span className="w-1.5 h-6 bg-primary rounded-full"></span>
                Sự kiện & Khóa tu sắp diễn ra
              </h2>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handlePrev}
                  className="h-8 w-8 p-0 rounded-full border-stone-200 hover:bg-stone-50"
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleNext}
                  className="h-8 w-8 p-0 rounded-full border-stone-200 hover:bg-stone-50"
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="overflow-hidden" ref={emblaRef}>
              <div className="flex gap-6">
                {carouselEvents.map((event) => (
                  <div key={event.id} className="flex-[0_0_100%] sm:flex-[0_0_50%] lg:flex-[0_0_33.33%] min-w-0">
                    <div className="bg-white rounded-2xl border border-stone-200/60 shadow-sm overflow-hidden flex flex-col justify-between h-full group hover:shadow-md transition-all duration-300">
                      <div>
                        <div className="aspect-[16/9] w-full bg-stone-100 overflow-hidden relative">
                          {event.posterUrl ? (
                            <img 
                              src={event.posterUrl} 
                              alt={event.title} 
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-stone-300 font-bold text-lg bg-stone-50">
                              Tuổi Trẻ Vạn Đức
                            </div>
                          )}
                          <div className="absolute top-3 left-3 bg-white/90 backdrop-blur-sm px-2.5 py-1 rounded text-[10px] font-bold uppercase tracking-wider text-primary shadow-sm border border-stone-100">
                            {event.status === "Happening" ? "Đang diễn ra" : "Sắp diễn ra"}
                          </div>
                        </div>
                        <div className="p-5 flex flex-col gap-2">
                          <Link 
                            to={`/retreat/${event.id}/register`}
                            className="inline-block"
                          >
                            <h3 className="font-heading text-base font-bold text-neutral-850 line-clamp-1 leading-tight group-hover:text-primary transition-colors" title={event.title}>
                              {event.title}
                            </h3>
                          </Link>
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
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ── Community Feed ───────────────────────────────────────────────────── */}
      {!loading && <CommunityFeed />}

      {/* ── Dynamic Category Blocks & Sidebar ────────────────────────────────── */}
      {!loading && categoryBlocks.length > 0 && (
        <section className="container mx-auto px-4 flex flex-col lg:flex-row gap-8">
          <div className="flex-1 lg:w-2/3 flex flex-col gap-12">
            {categoryBlocks.map((block) => (
              <DynamicCategorySection key={block.id} block={block} />
            ))}
          </div>
          <div className="w-full lg:w-1/3 flex flex-col gap-8 shrink-0 lg:sticky lg:top-24 lg:self-start">
            <LunarCalendarWidget />
            <AdvertisementWidget imageUrl={adImage} linkUrl={adLink} additionalAds={additionalAds} />
          </div>
        </section>
      )}

      {/* ── YouTube Playlist (only when active videos exist) ─────────────────── */}
      {!loading && videos.length > 0 && <YouTubePlaylist videos={videos} />}

      {/* ── Gallery Carousel (only when active images exist) ─────────────────── */}
      {!loading && gallery.length > 0 && <GalleryCarousel images={gallery} />}
    </div>
  );
};
