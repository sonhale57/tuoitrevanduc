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
  X
} from "lucide-react";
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
      </div>
    </div>
  </section>
);

// ─── YouTube Player Component ────────────────────────────────────────────────
const YouTubePlayer: React.FC<{ videoId: string; title?: string; autoPlay?: boolean }> = ({ videoId, title, autoPlay = false }) => {
  const [isPlaying, setIsPlaying] = useState(autoPlay);
  const [thumbError, setThumbError] = useState(false);

  useEffect(() => {
    setIsPlaying(autoPlay);
    setThumbError(false);
  }, [videoId, autoPlay]);

  if (isPlaying) {
    return (
      <div className="relative w-full h-full bg-black">
        <iframe
          src={`https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0`}
          title={title || "YouTube video player"}
          className="w-full h-full border-0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
        />
      </div>
    );
  }

  const thumbUrl = thumbError
    ? `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`
    : `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`;

  return (
    <div
      className="relative w-full h-full bg-stone-900 group cursor-pointer overflow-hidden select-none"
      onClick={() => setIsPlaying(true)}
    >
      <img
        src={thumbUrl}
        alt={title || "Video Thumbnail"}
        onError={() => setThumbError(true)}
        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
      />
      {/* Dark gradient overlay */}
      <div className="absolute inset-0 bg-black/25 group-hover:bg-black/45 transition-colors duration-300 flex items-center justify-center">
        <div className="relative flex items-center justify-center">
          {/* Subtle pulsating glow */}
          <div className="absolute -inset-2.5 rounded-full bg-primary/30 animate-ping pointer-events-none" />
          <div className="relative bg-primary hover:bg-primary/90 text-white p-4 sm:p-5 rounded-full shadow-2xl transition-all duration-300 group-hover:scale-110 flex items-center justify-center">
            <Play className="h-7 w-7 sm:h-8 sm:w-8 fill-white ml-1" />
          </div>
        </div>
      </div>
      {/* Badge tag */}
      <div className="absolute bottom-3 left-3 bg-black/75 backdrop-blur-xs text-white text-xs font-medium px-2.5 py-1 rounded-md flex items-center gap-1.5 opacity-90">
        <PlayCircle className="h-3.5 w-3.5 text-primary" />
        <span>Bấm để phát video</span>
      </div>
    </div>
  );
};

// ─── YouTube Playlist ─────────────────────────────────────────────────────────
const YouTubePlaylist: React.FC<{ videos: any[] }> = ({ videos }) => {
  const [activeIdx, setActiveIdx] = useState(0);
  const [hasStartedPlaying, setHasStartedPlaying] = useState(false);
  const activeVideo = videos[activeIdx];
  const videoId = extractYoutubeId(activeVideo?.youtubeUrl || "");

  const handleSelectVideo = (idx: number) => {
    setActiveIdx(idx);
    setHasStartedPlaying(true);
  };

  return (
    <section className="container mx-auto px-4 py-12 flex flex-col gap-6">
      <div>
        <h2 className="font-heading text-2xl sm:text-3xl font-bold">Kho video</h2>
        <p className="text-xs sm:text-sm text-stone-500 mt-1">Tổng hợp và Lưu giữ những thước phim ý nghĩa về hành trình tu học và phụng sự.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-6">
        {/* Main Player */}
        <div className="lg:col-span-2 flex flex-col gap-3">
          <div className="rounded-2xl overflow-hidden bg-black aspect-video shadow-lg">
            {videoId ? (
              <YouTubePlayer
                videoId={videoId}
                title={activeVideo?.title}
                autoPlay={hasStartedPlaying}
              />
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
                onClick={() => handleSelectVideo(idx)}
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
                      isActive ? "bg-primary/90 text-white" : "bg-black/40 text-white opacity-0 group-hover:opacity-100"
                    )}>
                      <Play className="h-3 w-3 fill-white ml-0.5" />
                    </div>
                  </div>
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <p className={cn(
                    "text-xs font-semibold line-clamp-2 leading-tight transition-colors",
                    isActive ? "text-primary font-bold" : "text-stone-700 group-hover:text-stone-900"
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
const NUM_GALLERY_COPIES = 6;

const GalleryCarousel: React.FC<{ images: any[] }> = ({ images }) => {
  const [selectedImage, setSelectedImage] = useState<any>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const isPausedRef = useRef(false);
  const pauseTimerRef = useRef<any>(null);
  const isDraggingRef = useRef(false);
  const startXRef = useRef(0);
  const startScrollLeftRef = useRef(0);
  const hasMovedRef = useRef(false);

  // Duplicate images 6 times for truly seamless infinite loop in both directions
  const marqueeImages = React.useMemo(() => {
    if (!images || images.length === 0) return [];
    const res: any[] = [];
    for (let i = 0; i < NUM_GALLERY_COPIES; i++) {
      res.push(...images);
    }
    return res;
  }, [images]);

  // Normalize scroll position so it stays in the middle sets without jumping
  const normalizeScroll = useCallback((container: HTMLDivElement) => {
    const oneSetWidth = container.scrollWidth / NUM_GALLERY_COPIES;
    if (oneSetWidth <= 0) return;

    // When scrolled too far right (past 4 sets), wrap back by 2 sets
    if (container.scrollLeft >= oneSetWidth * 4) {
      container.scrollLeft -= oneSetWidth * 2;
    }
    // When scrolled too close to left (before 1 set), advance by 2 sets
    else if (container.scrollLeft <= oneSetWidth * 1) {
      container.scrollLeft += oneSetWidth * 2;
    }
  }, []);

  // Center initial scroll position to the middle sets
  useEffect(() => {
    const container = scrollRef.current;
    if (!container || images.length === 0) return;

    const oneSetWidth = container.scrollWidth / NUM_GALLERY_COPIES;
    if (container.scrollLeft === 0 && oneSetWidth > 0) {
      container.scrollLeft = oneSetWidth * 2;
    }

    let animId: number;
    let lastTime = performance.now();

    const tick = (time: number) => {
      const dt = Math.min(time - lastTime, 50);
      lastTime = time;

      if (container && !isPausedRef.current && !isDraggingRef.current) {
        // Speed: ~1.4px per 16ms (~85px/sec) - smooth continuous motion
        const step = (1.4 * dt) / 16;
        container.scrollLeft += step;
        normalizeScroll(container);
      }
      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(animId);
      if (pauseTimerRef.current) clearTimeout(pauseTimerRef.current);
    };
  }, [images, normalizeScroll]);

  const pauseTemporarily = (duration = 3500) => {
    isPausedRef.current = true;
    if (pauseTimerRef.current) clearTimeout(pauseTimerRef.current);
    pauseTimerRef.current = setTimeout(() => {
      isPausedRef.current = false;
    }, duration);
  };

  const handleNext = () => {
    if (!scrollRef.current) return;
    pauseTemporarily(3500);
    const container = scrollRef.current;
    normalizeScroll(container);
    // Smoothly swipe to next image (card width ~ 288px + 16px gap = ~304px)
    container.scrollBy({ left: 320, behavior: "smooth" });
  };

  const handlePrev = () => {
    if (!scrollRef.current) return;
    pauseTemporarily(3500);
    const container = scrollRef.current;
    normalizeScroll(container);
    container.scrollBy({ left: -320, behavior: "smooth" });
  };

  // Lightbox keyboard navigation
  useEffect(() => {
    if (!selectedImage) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") {
        const currentIdx = images.findIndex((img) => img.id === selectedImage.id || img.imageUrl === selectedImage.imageUrl);
        const nextIdx = (currentIdx + 1) % images.length;
        setSelectedImage(images[nextIdx]);
      } else if (e.key === "ArrowLeft") {
        const currentIdx = images.findIndex((img) => img.id === selectedImage.id || img.imageUrl === selectedImage.imageUrl);
        const prevIdx = (currentIdx - 1 + images.length) % images.length;
        setSelectedImage(images[prevIdx]);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedImage, images]);

  // Mouse drag & swipe support for desktop
  const handleMouseDown = (e: React.MouseEvent) => {
    if (!scrollRef.current) return;
    isDraggingRef.current = true;
    hasMovedRef.current = false;
    startXRef.current = e.pageX - scrollRef.current.offsetLeft;
    startScrollLeftRef.current = scrollRef.current.scrollLeft;
    pauseTemporarily(4000);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDraggingRef.current || !scrollRef.current) return;
    e.preventDefault();
    const x = e.pageX - scrollRef.current.offsetLeft;
    const walk = (x - startXRef.current) * 1.5;
    if (Math.abs(walk) > 5) {
      hasMovedRef.current = true;
    }
    scrollRef.current.scrollLeft = startScrollLeftRef.current - walk;
    normalizeScroll(scrollRef.current);
  };

  const handleMouseUp = () => {
    isDraggingRef.current = false;
  };

  if (!images || images.length === 0) return null;

  return (
    <section className="flex flex-col gap-6 py-8">
      <div className="container mx-auto px-4 flex items-center justify-between">
        <div>
          <h2 className="font-heading text-2xl sm:text-3xl font-bold">Thư viện ảnh</h2>
          <p className="text-xs sm:text-sm text-stone-500 mt-1">Những hình ảnh ghi lại các hoạt động, sự kiện và khoảnh khắc đáng nhớ.</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handlePrev}
            className="w-9 h-9 rounded-full border border-stone-200 bg-white hover:bg-stone-50 flex items-center justify-center text-stone-700 hover:text-stone-950 shadow-xs transition-all active:scale-90 cursor-pointer"
            title="Ảnh trước"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleNext}
            className="w-9 h-9 rounded-full border border-stone-200 bg-white hover:bg-stone-50 flex items-center justify-center text-stone-700 hover:text-stone-950 shadow-xs transition-all active:scale-90 cursor-pointer"
            title="Ảnh kế tiếp (không giới hạn)"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="container mx-auto px-4 relative w-full py-2">
        {/* Scroll Track */}
        <div
          ref={scrollRef}
          onScroll={() => {
            if (scrollRef.current) normalizeScroll(scrollRef.current);
          }}
          onMouseEnter={() => { isPausedRef.current = true; }}
          onMouseLeave={() => {
            isDraggingRef.current = false;
            isPausedRef.current = false;
          }}
          onTouchStart={() => { pauseTemporarily(3000); }}
          onTouchEnd={() => { pauseTemporarily(1500); }}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          className="flex gap-4 overflow-x-auto select-none py-1 scroll-smooth cursor-grab active:cursor-grabbing [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
          style={{
            maskImage: "linear-gradient(to right, transparent, black 4%, black 96%, transparent)",
            WebkitMaskImage: "linear-gradient(to right, transparent, black 4%, black 96%, transparent)",
          }}
        >
          {marqueeImages.map((img, idx) => (
            <div
              key={`${img.id}-${idx}`}
              onClick={() => {
                if (!hasMovedRef.current) {
                  setSelectedImage(img);
                }
              }}
              className="relative w-64 md:w-72 flex-shrink-0 h-48 md:h-52 rounded-2xl overflow-hidden bg-stone-100 group/card border border-stone-200 shadow-sm hover:shadow-md transition-all cursor-pointer"
            >
              <img
                src={img.imageUrl}
                alt={img.title || "Gallery"}
                loading="lazy"
                draggable={false}
                className="w-full h-full object-cover group-hover/card:scale-105 transition-transform duration-700 ease-in-out pointer-events-none"
              />
              {img.title && (
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover/card:opacity-100 transition-opacity flex items-end p-3 pointer-events-none">
                  <p className="text-white text-xs font-semibold line-clamp-2">{img.title}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Large HD Image Lightbox Dialog */}
      <Dialog open={!!selectedImage} onOpenChange={(open) => !open && setSelectedImage(null)}>
        <DialogContent
          showCloseButton={false}
          className="!max-w-[96vw] !w-[96vw] sm:!max-w-[95vw] md:!max-w-[92vw] lg:!max-w-[1500px] p-0 bg-transparent border-none shadow-none flex flex-col justify-center items-center outline-none ring-0"
        >
          {selectedImage && (
            <div
              className="relative flex flex-col items-center justify-center w-full max-h-[95vh] p-2 animate-in zoom-in-95 duration-200"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Close Button */}
              <button
                type="button"
                onClick={() => setSelectedImage(null)}
                className="absolute top-1 right-1 sm:-top-2 sm:-right-2 z-50 p-2.5 rounded-full bg-black/70 hover:bg-black text-white/90 hover:text-white transition-all shadow-xl backdrop-blur-md cursor-pointer border border-white/20"
                title="Đóng (Esc)"
              >
                <X className="w-5 h-5" />
              </button>

              {/* Prev / Next buttons on lightbox */}
              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      const currentIdx = images.findIndex((img) => img.id === selectedImage.id || img.imageUrl === selectedImage.imageUrl);
                      const prevIdx = (currentIdx - 1 + images.length) % images.length;
                      setSelectedImage(images[prevIdx]);
                    }}
                    className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 z-50 p-3 rounded-full bg-black/60 hover:bg-black/85 text-white transition-all shadow-2xl backdrop-blur-md cursor-pointer border border-white/20 hover:scale-110 active:scale-95"
                    title="Ảnh trước (Mũi tên trái)"
                  >
                    <ChevronLeft className="w-6 h-6" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      const currentIdx = images.findIndex((img) => img.id === selectedImage.id || img.imageUrl === selectedImage.imageUrl);
                      const nextIdx = (currentIdx + 1) % images.length;
                      setSelectedImage(images[nextIdx]);
                    }}
                    className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 z-50 p-3 rounded-full bg-black/60 hover:bg-black/85 text-white transition-all shadow-2xl backdrop-blur-md cursor-pointer border border-white/20 hover:scale-110 active:scale-95"
                    title="Ảnh tiếp theo (Mũi tên phải)"
                  >
                    <ChevronRight className="w-6 h-6" />
                  </button>
                </>
              )}

              {/* Fullscreen Large Image */}
              <img
                src={selectedImage.imageUrl}
                alt={selectedImage.title || "Gallery Image"}
                className="max-w-full max-h-[85vh] w-auto h-auto object-contain rounded-2xl shadow-2xl ring-1 ring-white/20 select-none bg-black/20"
              />

              {/* Caption Title */}
              {selectedImage.title && (
                <div className="mt-3 bg-black/75 backdrop-blur-md px-5 py-2 rounded-full text-white text-xs sm:text-sm font-medium max-w-2xl text-center shadow-2xl border border-white/10">
                  {selectedImage.title}
                </div>
              )}
            </div>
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
                {carouselEvents.map((event) => {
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
                    <div key={event.id} className="flex-[0_0_100%] sm:flex-[0_0_50%] lg:flex-[0_0_33.33%] min-w-0">
                      <div className="bg-white rounded-2xl border border-stone-200/60 shadow-sm overflow-hidden flex flex-col justify-between h-full group hover:shadow-md transition-all duration-300">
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
                            <div className="absolute top-3 left-3 bg-white/90 backdrop-blur-sm px-2.5 py-1 rounded text-[10px] font-bold uppercase tracking-wider text-primary shadow-sm border border-stone-100">
                              {event.status === "Happening" ? "Đang diễn ra" : "Sắp diễn ra"}
                            </div>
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
                  </div>
                );
              })}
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
