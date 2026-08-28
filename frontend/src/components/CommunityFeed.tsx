import React, { useEffect, useState, useCallback, useRef } from "react";
import { api } from "@/services/api";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { 
  Send, 
  Clock, 
  MessageSquare, 
  Pin, 
  Users,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Loader2,
  ImagePlus,
  X
} from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ContentReactionsAndComments } from "@/components/ContentReactionsAndComments";
import { Link } from "react-router-dom";
import useEmblaCarousel from "embla-carousel-react";

// Helper to parse images from DB column (which can store string or JSON string of array)
export const parseImages = (imageUrlString: string | null | undefined): string[] => {
  if (!imageUrlString) return [];
  const trimmed = imageUrlString.trim();
  if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
    try {
      return JSON.parse(trimmed);
    } catch (e) {
      return [imageUrlString];
    }
  }
  return [imageUrlString];
};

interface PostImageGridProps {
  images: string[];
  onImageClick?: (index: number) => void;
}

export const PostImageGrid: React.FC<PostImageGridProps> = ({ images, onImageClick }) => {
  const count = images.length;
  if (count === 0) return null;

  const handleClick = (e: React.MouseEvent, index: number) => {
    e.stopPropagation();
    if (onImageClick) onImageClick(index);
  };

  if (count === 1) {
    return (
      <div className="w-full overflow-hidden bg-stone-100 relative cursor-pointer" onClick={(e) => handleClick(e, 0)}>
        <img src={images[0]} alt="Post media" className="w-full h-auto max-h-[500px] object-cover mx-auto" />
      </div>
    );
  }

  if (count === 2) {
    return (
      <div className="grid grid-cols-2 gap-1 w-full aspect-[3/2] overflow-hidden bg-stone-100 relative">
        {images.slice(0, 2).map((img, idx) => (
          <div key={idx} className="w-full h-full relative cursor-pointer" onClick={(e) => handleClick(e, idx)}>
            <img src={img} alt="Post media" className="w-full h-full object-cover" />
          </div>
        ))}
      </div>
    );
  }

  if (count === 3) {
    return (
      <div className="grid grid-cols-3 gap-1 w-full aspect-[3/2] overflow-hidden bg-stone-100 relative">
        <div className="col-span-2 w-full h-full relative cursor-pointer" onClick={(e) => handleClick(e, 0)}>
          <img src={images[0]} alt="Post media" className="w-full h-full object-cover" />
        </div>
        <div className="flex flex-col gap-1 w-full h-full col-span-1">
          {images.slice(1, 3).map((img, idx) => (
            <div key={idx} className="w-full h-[calc(50%-2px)] relative cursor-pointer" onClick={(e) => handleClick(e, idx + 1)}>
              <img src={img} alt="Post media" className="w-full h-full object-cover" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (count === 4) {
    return (
      <div className="grid grid-cols-2 gap-1 w-full aspect-square overflow-hidden bg-stone-100 relative">
        {images.slice(0, 4).map((img, idx) => (
          <div key={idx} className="w-full h-full relative cursor-pointer" onClick={(e) => handleClick(e, idx)}>
            <img src={img} alt="Post media" className="w-full h-full object-cover" />
          </div>
        ))}
      </div>
    );
  }

  // count >= 5 (Facebook style: 2 large columns/rows, 3 small columns)
  return (
    <div className="flex flex-col gap-1 w-full aspect-[4/3] overflow-hidden bg-stone-100 relative">
      <div className="grid grid-cols-2 gap-1 h-3/5 w-full">
        {images.slice(0, 2).map((img, idx) => (
          <div key={idx} className="w-full h-full relative cursor-pointer" onClick={(e) => handleClick(e, idx)}>
            <img src={img} alt="Post media" className="w-full h-full object-cover" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-3 gap-1 h-2/5 w-full">
        {images.slice(2, 4).map((img, idx) => (
          <div key={idx} className="w-full h-full relative cursor-pointer" onClick={(e) => handleClick(e, idx + 2)}>
            <img src={img} alt="Post media" className="w-full h-full object-cover" />
          </div>
        ))}
        <div className="w-full h-full relative cursor-pointer" onClick={(e) => handleClick(e, 4)}>
          <img src={images[4]} alt="Post media" className="w-full h-full object-cover" />
          {count > 5 && (
            <div className="absolute inset-0 bg-black/60 flex items-center justify-center text-white font-bold text-2xl">
              +{count - 5}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// Reusable 2-column detailed dialog layout component (Full Uncropped Image Proportions)
export const DetailPostDialogContent: React.FC<{ post: any }> = ({ post }) => {
  const images = parseImages(post.imageUrl);
  const [activeIndex, setActiveIndex] = useState(0);
  const [zoomScale, setZoomScale] = useState(1);
  const [isExpanded, setIsExpanded] = useState(false);

  const handleZoomIn = () => setZoomScale(prev => Math.min(prev + 0.25, 3));
  const handleZoomOut = () => setZoomScale(prev => Math.max(prev - 0.25, 1));
  const handleResetZoom = () => setZoomScale(1);

  const isLongText = post.body ? post.body.replace(/<[^>]*>/g, '').length > 150 : false;

  if (images.length === 0) {
    return (
      <div className="flex flex-col h-[85vh] max-h-[750px] bg-white overflow-hidden">
        {/* Fixed Header */}
        <div className="p-6 pb-4 border-b border-stone-100 flex-shrink-0">
          <div className="flex items-center gap-3">
            {post.author?.avatarUrl ? (
              <img src={post.author.avatarUrl} alt={post.authorName} className="h-12 w-12 rounded-full object-cover border border-stone-100" />
            ) : (
              <div className="h-12 w-12 bg-primary/10 rounded-full flex items-center justify-center text-primary font-bold text-lg">
                {post.authorName ? post.authorName.charAt(0).toUpperCase() : "U"}
              </div>
            )}
            <div>
              <p className="font-semibold text-base text-zinc-900">{post.authorName || "Thành viên ẩn danh"}</p>
              <div className="flex items-center gap-1.5 text-xs text-stone-500 mt-0.5">
                <Clock className="h-3.5 w-3.5" />
                {new Date(post.createdAt || new Date()).toLocaleString("vi-VN")}
              </div>
            </div>
          </div>
        </div>
        {/* Scrollable Body & Comments */}
        <div className="flex-1 overflow-y-auto p-6 bg-white flex flex-col gap-6">
          <div className="prose prose-stone max-w-none flex-shrink-0">
            <div 
              className={`text-stone-850 text-base leading-relaxed whitespace-pre-wrap ${!isExpanded && isLongText ? 'line-clamp-3 overflow-hidden' : ''}`}
              dangerouslySetInnerHTML={{ __html: post.body }}
            />
            {isLongText && (
              <button 
                onClick={() => setIsExpanded(!isExpanded)}
                className="text-primary font-semibold hover:underline mt-2 text-sm block"
              >
                {isExpanded ? "Thu gọn" : "Xem thêm"}
              </button>
            )}
          </div>
          <ContentReactionsAndComments contentId={post.id} noBorder />
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-0 h-[85vh] max-h-[750px] overflow-hidden">
      {/* Left Column: Zoomable Interactive Image View (7 cols) - Uses full uncropped proportions */}
      <div className="md:col-span-7 flex flex-col bg-black relative select-none h-[40vh] md:h-full border-b md:border-b-0 border-stone-800">
        <div className="flex-1 relative bg-black">
          <div 
            className={`absolute inset-0 flex items-center justify-center p-4 ${zoomScale > 1 ? 'overflow-auto' : 'overflow-hidden'}`}
            style={{ cursor: zoomScale > 1 ? 'grab' : 'zoom-in' }}
          >
            <img 
              src={images[activeIndex]} 
              alt={`Post media ${activeIndex + 1}`} 
              className="max-w-full max-h-full object-contain transition-transform duration-200"
              style={{ transform: `scale(${zoomScale})` }}
              onClick={() => zoomScale === 1 ? setZoomScale(2) : setZoomScale(1)}
            />
          </div>

          {/* Zoom controls overlay */}
          <div className="absolute bottom-4 right-4 flex items-center gap-1 bg-black/60 backdrop-blur-sm rounded-lg p-1.5 border border-white/10 z-10">
            <button onClick={handleZoomOut} className="p-1 hover:bg-white/10 rounded text-white" title="Thu nhỏ">
              <ZoomOut className="h-4 w-4" />
            </button>
            <span className="text-[10px] text-stone-300 px-1 font-semibold">{zoomScale * 100}%</span>
            <button onClick={handleZoomIn} className="p-1 hover:bg-white/10 rounded text-white" title="Phóng to">
              <ZoomIn className="h-4 w-4" />
            </button>
            {zoomScale !== 1 && (
              <button onClick={handleResetZoom} className="text-[9px] hover:bg-white/10 rounded px-1.5 py-0.5 text-white border border-white/20 font-semibold ml-1">
                Đặt lại
              </button>
            )}
          </div>

          {/* Prev/Next buttons */}
          {images.length > 1 && (
            <>
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveIndex(prev => (prev - 1 + images.length) % images.length);
                  setZoomScale(1);
                }}
                className="absolute left-2 top-1/2 -translate-y-1/2 bg-black/40 hover:bg-black/60 text-white p-1.5 rounded-full z-10 transition-colors"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveIndex(prev => (prev + 1) % images.length);
                  setZoomScale(1);
                }}
                className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/40 hover:bg-black/60 text-white p-1.5 rounded-full z-10 transition-colors"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </>
          )}
        </div>

        {/* Thumbnails bar */}
        {images.length > 1 && (
          <div className="h-16 bg-zinc-950 flex items-center gap-2 px-4 overflow-x-auto border-t border-zinc-900 shrink-0" style={{ scrollbarWidth: 'none' }}>
            {images.map((img, idx) => (
              <button
                key={idx}
                onClick={() => {
                  setActiveIndex(idx);
                  setZoomScale(1);
                }}
                className={`h-11 w-11 rounded overflow-hidden border-2 shrink-0 transition-all ${
                  idx === activeIndex ? "border-primary scale-105" : "border-transparent opacity-60 hover:opacity-100"
                }`}
              >
                <img src={img} alt={`Thumb ${idx}`} className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Right Column: Post content, Reactions & Comments (5 cols) */}
      <div className="md:col-span-5 flex flex-col h-[45vh] md:h-full bg-white overflow-hidden">
        {/* Fixed Header */}
        <div className="p-5 pb-3 border-b border-stone-100 flex-shrink-0">
          <div className="flex items-center gap-3">
            {post.author?.avatarUrl ? (
              <img src={post.author.avatarUrl} alt={post.authorName} className="h-10 w-10 rounded-full object-cover border border-stone-100" />
            ) : (
              <div className="h-10 w-10 bg-primary/10 rounded-full flex items-center justify-center text-primary font-bold">
                {post.authorName ? post.authorName.charAt(0).toUpperCase() : "U"}
              </div>
            )}
            <div>
              <p className="font-semibold text-sm text-zinc-900">{post.authorName || "Thành viên ẩn danh"}</p>
              <div className="flex items-center gap-1.5 text-[11px] text-stone-500 mt-0.5">
                <Clock className="h-3 w-3" />
                {new Date(post.createdAt || new Date()).toLocaleString("vi-VN")}
              </div>
            </div>
          </div>
        </div>

        {/* Scrollable Content & Comments */}
        <div className="flex-1 overflow-y-auto bg-white p-5 flex flex-col gap-6">
          <div className="prose prose-stone max-w-none flex-shrink-0">
            <div 
              className={`text-stone-850 text-sm sm:text-base leading-relaxed whitespace-pre-wrap ${!isExpanded && isLongText ? 'line-clamp-3 overflow-hidden' : ''}`}
              dangerouslySetInnerHTML={{ __html: post.body }}
            />
            {isLongText && (
              <button 
                onClick={() => setIsExpanded(!isExpanded)}
                className="text-primary font-semibold hover:underline mt-2 text-xs sm:text-sm block"
              >
                {isExpanded ? "Thu gọn" : "Xem thêm"}
              </button>
            )}
          </div>
          <ContentReactionsAndComments contentId={post.id} noBorder />
        </div>
      </div>
    </div>
  );
};

export const CommunityFeed: React.FC = () => {
  const { isAuthenticated, user, openAuthModal } = useAuth();
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [content, setContent] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedPost, setSelectedPost] = useState<any | null>(null);

  // Image upload state
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const addFiles = useCallback((files: FileList | File[]) => {
    const validFiles = Array.from(files).filter(f => f.type.startsWith('image/'));
    if (validFiles.length === 0) return;
    setSelectedFiles(prev => [...prev, ...validFiles]);
    validFiles.forEach(file => {
      const url = URL.createObjectURL(file);
      setPreviewUrls(prev => [...prev, url]);
    });
  }, []);

  const removeFile = useCallback((index: number) => {
    setPreviewUrls(prev => {
      URL.revokeObjectURL(prev[index]);
      return prev.filter((_, i) => i !== index);
    });
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  }, []);

  const clearFiles = useCallback(() => {
    previewUrls.forEach(url => URL.revokeObjectURL(url));
    setSelectedFiles([]);
    setPreviewUrls([]);
  }, [previewUrls]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files.length > 0) {
      addFiles(e.dataTransfer.files);
    }
  }, [addFiles]);

  // Pagination states for carousel
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const [emblaRef, emblaApi] = useEmblaCarousel({
    loop: false,
    align: "start",
    dragFree: true
  });

  const scrollPrev = useCallback(() => {
    if (emblaApi) emblaApi.scrollPrev();
  }, [emblaApi]);

  const scrollNext = useCallback(() => {
    if (emblaApi) emblaApi.scrollNext();
  }, [emblaApi]);

  const fetchPosts = async () => {
    try {
      setLoading(true);
      // Fetch only "CommunityPost" sorted newest first (handled by backend or sorted on client)
      const data = await api.contents.getAll("CommunityPost", undefined, 6, 0);
      const sorted = data.sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setPosts(sorted);
      setHasMore(data.length === 6);
    } catch (err) {
      console.error("Error fetching community posts", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchMorePosts = useCallback(async () => {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    try {
      const data = await api.contents.getAll("CommunityPost", undefined, 6, posts.length);
      if (data.length < 6) {
        setHasMore(false);
      }
      const combined = [...posts, ...data];
      const sorted = combined.sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setPosts(sorted);
    } catch (err) {
      console.error("Error fetching more community posts", err);
    } finally {
      setLoadingMore(false);
    }
  }, [posts.length, hasMore, loadingMore]);

  useEffect(() => {
    fetchPosts();
  }, []);

  // Listen to Embla carousel scroll to trigger infinite load
  useEffect(() => {
    if (!emblaApi) return;
    const onScroll = () => {
      const progress = emblaApi.scrollProgress();
      if (progress > 0.8 && hasMore && !loadingMore) {
        fetchMorePosts();
      }
    };
    emblaApi.on("scroll", onScroll);
    return () => {
      emblaApi.off("scroll", onScroll);
    };
  }, [emblaApi, hasMore, loadingMore, fetchMorePosts]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() && selectedFiles.length === 0) return;
    setIsSubmitting(true);
    try {
      // Upload images first if any
      let imageUrl: string | undefined;
      if (selectedFiles.length > 0) {
        const uploadedUrls: string[] = [];
        for (const file of selectedFiles) {
          const result = await api.media.upload(file, "community");
          uploadedUrls.push(result.url);
        }
        imageUrl = JSON.stringify(uploadedUrls);
      }

      await api.contents.create({
        type: "CommunityPost",
        title: user?.fullName ? `Bài viết của ${user.fullName}` : "Bài viết mới",
        body: content,
        status: "Published",
        authorId: user?.id,
        authorName: user?.fullName || "Thành viên ẩn danh",
        ...(imageUrl && { imageUrl })
      });
      setContent("");
      clearFiles();
      fetchPosts();
    } catch (err) {
      console.error("Error creating post", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="h-8 w-48 bg-stone-100 animate-pulse rounded mb-6"></div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="h-48 bg-stone-100 animate-pulse rounded-xl"></div>
          <div className="h-48 bg-stone-100 animate-pulse rounded-xl"></div>
        </div>
      </div>
    );
  }

  return (
    <section className="container mx-auto px-4 py-10 sm:py-14 flex flex-col gap-8">
      {/* ── Section Header with decorative accent ── */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5">
        <div className="flex items-start gap-4">
          {/* Decorative accent bar */}
          <div className="hidden sm:flex flex-col items-center gap-1 pt-1.5">
            <div className="w-1 h-6 rounded-full bg-gradient-to-b from-primary to-primary/40" />
            <div className="w-1 h-2 rounded-full bg-accent/60" />
          </div>
          <div>
            <h2 className="font-heading text-2xl sm:text-3xl font-bold text-neutral-900 tracking-tight">
              Góc tu học – tư vấn
            </h2>
            <p className="text-xs sm:text-sm text-stone-500 mt-1.5 max-w-md leading-relaxed">
              Chia sẻ Phật pháp, kinh nghiệm tu học và ứng dụng vào cuộc sống hằng ngày.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {posts.length > 0 && (
            <div className="flex items-center gap-1.5">
              <Button
                variant="outline"
                size="sm"
                onClick={scrollPrev}
                className="h-9 w-9 p-0 rounded-full border-stone-200/80 hover:bg-primary/5 hover:border-primary/30 hover:text-primary transition-all duration-200 shadow-sm"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={scrollNext}
                className="h-9 w-9 p-0 rounded-full border-stone-200/80 hover:bg-primary/5 hover:border-primary/30 hover:text-primary transition-all duration-200 shadow-sm"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          )}
          <Link to="/community">
            <Button variant="outline" className="rounded-full gap-2 text-primary border-primary/60 hover:bg-primary/5 hover:border-primary h-9 font-medium shadow-sm transition-all duration-200">
              <Users className="h-4 w-4" /> Vào trang cộng đồng
            </Button>
          </Link>
        </div>
      </div>

      {/* ── Post Form ── */}
      {isAuthenticated ? (
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-stone-200/80 shadow-sm max-w-2xl w-full mx-auto backdrop-blur-sm">
          <form onSubmit={handleSubmit} className="flex flex-col gap-3">
            <div
              className={`flex gap-3 rounded-xl transition-all duration-200 ${isDragging ? 'ring-2 ring-primary/40 bg-primary/5' : ''}`}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
            >
              <div className="mt-1 shrink-0">
                {user?.avatarUrl ? (
                  <img src={user.avatarUrl} alt={user.fullName} className="h-10 w-10 rounded-full object-cover ring-2 ring-primary/15 ring-offset-1" />
                ) : (
                  <div className="h-10 w-10 bg-gradient-to-br from-primary/15 to-primary/5 rounded-full flex items-center justify-center text-primary font-bold ring-2 ring-primary/10 ring-offset-1">
                    {user?.fullName ? user.fullName.charAt(0).toUpperCase() : "U"}
                  </div>
                )}
              </div>
              <div className="flex-1 flex flex-col gap-2">
                <textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder={isDragging ? "Thả ảnh vào đây..." : `${user?.fullName || "Bạn"} ơi, bạn đang nghĩ gì?`}
                  className="w-full bg-stone-50/80 border border-stone-100 rounded-xl p-3 text-sm focus:ring-2 focus:ring-primary/30 focus:border-primary/30 resize-none min-h-[80px] transition-all duration-200 placeholder:text-stone-400"
                />

                {/* Image Preview Grid */}
                {previewUrls.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {previewUrls.map((url, idx) => (
                      <div key={idx} className="relative w-16 h-16 rounded-lg overflow-hidden border border-stone-200 group/img">
                        <img src={url} alt={`Preview ${idx + 1}`} className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => removeFile(idx)}
                          className="absolute top-0.5 right-0.5 bg-black/60 hover:bg-red-500 text-white rounded-full p-0.5 opacity-0 group-hover/img:opacity-100 transition-opacity duration-150"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Hidden file input */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => {
                if (e.target.files) addFiles(e.target.files);
                e.target.value = '';
              }}
            />

            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-1.5 text-xs font-medium text-stone-500 hover:text-primary px-3 py-1.5 rounded-full hover:bg-primary/5 transition-all duration-200"
              >
                <ImagePlus className="h-4 w-4" /> Thêm ảnh
              </button>
              <Button type="submit" disabled={isSubmitting || (!content.trim() && selectedFiles.length === 0)} className="rounded-full gap-2 px-6 shadow-sm hover:shadow-md transition-shadow duration-200">
                {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                {isSubmitting ? 'Đang đăng...' : 'Đăng bài'}
              </Button>
            </div>
          </form>
        </div>
      ) : (
        <div className="bg-gradient-to-br from-stone-50 to-stone-100/50 rounded-2xl p-6 text-center border border-stone-200/60 flex flex-col items-center gap-3 max-w-2xl w-full mx-auto backdrop-blur-sm">
          <p className="text-stone-600 text-sm">Vui lòng đăng nhập để tham gia thảo luận và chia sẻ bài viết.</p>
          <Button variant="outline" className="rounded-full px-6 hover:bg-primary/5 hover:border-primary/40 hover:text-primary transition-all duration-200" onClick={openAuthModal}>Đăng nhập</Button>
        </div>
      )}

      {/* ── Feed Cards Carousel ── */}
      <div className="w-full">
        {posts.length === 0 ? (
          <div className="text-center py-16 text-stone-400 text-sm border border-dashed border-stone-200 rounded-2xl bg-white/60 backdrop-blur-sm">
            <MessageSquare className="h-8 w-8 mx-auto mb-3 text-stone-300" />
            Chưa có bài chia sẻ nào.
          </div>
        ) : (
          <div className="overflow-hidden" ref={emblaRef}>
            <div className="flex gap-4 py-3 touch-pan-y">
              {posts.map((post) => {
                const parsedImgs = parseImages(post.imageUrl);
                return (
                  <div key={post.id} className="flex-[0_0_85%] sm:flex-[0_0_46%] md:flex-[0_0_30%] lg:flex-[0_0_24%] min-w-0">
                    <Dialog open={selectedPost?.id === post.id} onOpenChange={(open) => !open && setSelectedPost(null)}>
                      <DialogTrigger
                        nativeButton={false}
                        render={
                          <div
                            onClick={() => setSelectedPost(post)}
                            className="bg-white rounded-2xl border border-stone-200/70 shadow-sm flex flex-col group hover:shadow-lg hover:-translate-y-1 hover:border-primary/25 transition-all duration-300 ease-out cursor-pointer overflow-hidden"
                            style={{ willChange: 'transform, box-shadow', height: '400px' }}
                          />
                        }
                      >
                        {/* ── Image Preview Area (fixed 180px, grid for multi-image) ── */}
                        {parsedImgs.length > 0 ? (
                          <div className="w-full relative shrink-0 overflow-hidden bg-stone-100" style={{ height: '200px' }}>
                            {parsedImgs.length === 1 ? (
                              /* Single image — full cover */
                              <img src={parsedImgs[0]} alt="Post preview" className="w-full h-full object-cover" />
                            ) : parsedImgs.length === 2 ? (
                              /* 2 images — side by side, equal ratio */
                              <div className="grid grid-cols-2 gap-0.5 h-full">
                                {parsedImgs.slice(0, 2).map((img, i) => (
                                  <div key={i} className="w-full h-full overflow-hidden">
                                    <img src={img} alt={`Preview ${i + 1}`} className="w-full h-full object-cover" />
                                  </div>
                                ))}
                              </div>
                            ) : parsedImgs.length === 3 ? (
                              /* 3 images — equal 3-column grid */
                              <div className="grid grid-cols-3 gap-0.5 h-full">
                                {parsedImgs.slice(0, 3).map((img, i) => (
                                  <div key={i} className="w-full h-full overflow-hidden">
                                    <img src={img} alt={`Preview ${i + 1}`} className="w-full h-full object-cover" />
                                  </div>
                                ))}
                              </div>
                            ) : (
                              /* 4+ images — 2x2 equal grid with +N overlay */
                              <div className="grid grid-cols-2 grid-rows-2 gap-0.5 h-full">
                                {parsedImgs.slice(0, 3).map((img, i) => (
                                  <div key={i} className="w-full h-full overflow-hidden">
                                    <img src={img} alt={`Preview ${i + 1}`} className="w-full h-full object-cover" />
                                  </div>
                                ))}
                                <div className="relative w-full h-full overflow-hidden">
                                  <img src={parsedImgs[3]} alt="Preview 4" className="w-full h-full object-cover" />
                                  {parsedImgs.length > 4 && (
                                    <div className="absolute inset-0 bg-black/50 backdrop-blur-[1px] flex items-center justify-center text-white font-bold text-lg">
                                      +{parsedImgs.length - 4}
                                    </div>
                                  )}
                                </div>
                              </div>
                            )}
                            {/* Gradient overlay at bottom */}
                            <div className="absolute bottom-0 left-0 right-0 h-8 bg-gradient-to-t from-black/15 to-transparent pointer-events-none" />
                          </div>
                        ) : null}

                        {/* ── Card Content (fills remaining height) ── */}
                        <div className="p-4 flex flex-col gap-2.5 flex-1 min-h-0">
                          {/* Author Row */}
                          <div className="flex items-center justify-between shrink-0">
                            <div className="flex items-center gap-2.5">
                              {post.author?.avatarUrl ? (
                                <img src={post.author.avatarUrl} alt={post.authorName} className="h-8 w-8 rounded-full object-cover ring-2 ring-primary/10 ring-offset-1 group-hover:ring-primary/25 transition-all duration-300" />
                              ) : (
                                <div className="h-8 w-8 bg-gradient-to-br from-primary/20 to-primary/5 rounded-full flex items-center justify-center text-primary font-bold text-xs ring-2 ring-primary/10 ring-offset-1 group-hover:ring-primary/25 transition-all duration-300">
                                  {post.authorName ? post.authorName.charAt(0).toUpperCase() : "U"}
                                </div>
                              )}
                              <div>
                                <p className="font-semibold text-[13px] text-zinc-900 group-hover:text-primary transition-colors duration-200 leading-tight">{post.authorName || "Thành viên ẩn danh"}</p>
                                <div className="flex items-center gap-1 text-[10px] text-stone-400 mt-0.5">
                                  <Clock className="h-2.5 w-2.5" />
                                  {new Date(post.createdAt || new Date()).toLocaleDateString("vi-VN")}
                                </div>
                              </div>
                            </div>
                            {/* Pinned badge */}
                            {post.displayOrder === 1 && (
                              <div className="flex items-center gap-1 text-[9px] font-semibold uppercase tracking-wider text-accent bg-gradient-to-r from-accent/15 to-accent/5 px-2 py-0.5 rounded-full border border-accent/15">
                                <Pin className="h-2.5 w-2.5" /> Ghim
                              </div>
                            )}
                          </div>

                          {/* Body Text — fills remaining space, truncated */}
                          <div
                            className={`text-stone-600 text-[13px] leading-relaxed whitespace-pre-wrap flex-1 min-h-0 overflow-hidden prose prose-stone max-w-none prose-sm ${parsedImgs.length > 0 ? 'line-clamp-4' : 'line-clamp-6'}`}
                            dangerouslySetInnerHTML={{ __html: post.body }}
                          />

                          {/* ── Footer ── */}
                          <div className="pt-2.5 border-t border-stone-100/80 flex items-center justify-between shrink-0">
                            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-stone-400 bg-stone-50 px-3 py-1 rounded-full group-hover:bg-primary/5 group-hover:text-primary transition-all duration-200">
                              <MessageSquare className="h-3.5 w-3.5" /> Tương tác
                            </span>
                            <div className="h-5 w-5 rounded-full bg-stone-100 flex items-center justify-center group-hover:bg-primary/10 transition-all duration-200">
                              <ChevronRight className="h-3 w-3 text-stone-400 group-hover:text-primary transition-colors duration-200" />
                            </div>
                          </div>
                        </div>
                      </DialogTrigger>

                      <DialogContent className="max-w-[95vw] sm:max-w-[85vw] md:max-w-[950px] lg:max-w-[1100px] w-full max-h-[90vh] overflow-y-auto md:overflow-hidden rounded-2xl p-0">
                        <DialogHeader className="sr-only">
                          <DialogTitle>Chi tiết bài viết</DialogTitle>
                        </DialogHeader>
                        {selectedPost && selectedPost.id === post.id && (
                          <DetailPostDialogContent post={selectedPost} />
                        )}
                      </DialogContent>
                    </Dialog>
                  </div>
                );
              })}

              {/* Loader Card */}
              {loadingMore && (
                <div className="flex-[0_0_85%] sm:flex-[0_0_46%] md:flex-[0_0_30%] lg:flex-[0_0_24%] min-w-0 flex items-center justify-center p-10 bg-white/80 backdrop-blur-sm border border-stone-200/60 rounded-2xl shadow-sm" style={{ height: '400px' }}>
                  <div className="flex flex-col items-center gap-3">
                    <Loader2 className="h-7 w-7 animate-spin text-primary" />
                    <span className="text-xs text-stone-400">Đang tải thêm...</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
