import React, { useEffect, useState, useCallback } from "react";
import { api } from "@/services/api";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { 
  Send, 
  Clock, 
  MessageSquare, 
  Pin, 
  Users, 
  Image as ImageIcon, 
  X, 
  Loader2, 
  ChevronLeft, 
  ChevronRight,
  UploadCloud,
  ZoomIn,
  ZoomOut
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

  const handleZoomIn = () => setZoomScale(prev => Math.min(prev + 0.25, 3));
  const handleZoomOut = () => setZoomScale(prev => Math.max(prev - 0.25, 1));
  const handleResetZoom = () => setZoomScale(1);

  if (images.length === 0) {
    return (
      <div className="flex flex-col gap-4 p-6">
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
        <div 
          className="text-stone-850 text-base leading-relaxed whitespace-pre-wrap prose prose-stone max-w-none"
          dangerouslySetInnerHTML={{ __html: post.body }}
        />
        <div className="mt-4 pt-4 border-t border-stone-100 bg-stone-50 rounded-xl px-4 pb-4">
          <ContentReactionsAndComments contentId={post.id} />
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-0 h-[85vh] max-h-[750px] overflow-hidden">
      {/* Left Column: Zoomable Interactive Image View (7 cols) - Uses full uncropped proportions */}
      <div className="md:col-span-7 flex flex-col bg-black relative select-none h-[40vh] md:h-full border-b md:border-b-0 border-stone-800">
        <div className="flex-1 overflow-hidden relative flex items-center justify-center p-4">
          <div 
            className="w-full h-full flex items-center justify-center overflow-auto"
            style={{ cursor: zoomScale > 1 ? 'grab' : 'zoom-in' }}
          >
            <img 
              src={images[activeIndex]} 
              alt={`Post media ${activeIndex + 1}`} 
              className="max-w-full max-h-full w-auto h-auto object-contain transition-transform duration-200"
              style={{ transform: `scale(${zoomScale})` }}
              onClick={() => zoomScale === 1 ? setZoomScale(2) : setZoomScale(1)}
            />
          </div>

          {/* Zoom controls overlay */}
          <div className="absolute bottom-4 right-4 flex items-center gap-1 bg-black/60 backdrop-blur-sm rounded-lg p-1.5 border border-white/10 z-10">
            <button onClick={handleZoomOut} className="p-1 hover:bg-white/10 rounded text-white" title="Thu nhỏ">
              <ZoomOut className="h-4 w-4" />
            </button>
            <span className="text-[10px] text-stone-300 px-1 font-mono">{zoomScale * 100}%</span>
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
      <div className="md:col-span-5 flex flex-col h-[45vh] md:h-full bg-white">
        <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-4">
          <div className="flex items-center gap-3 shrink-0">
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

          <div 
            className="text-stone-850 text-sm sm:text-base leading-relaxed whitespace-pre-wrap prose prose-stone max-w-none"
            dangerouslySetInnerHTML={{ __html: post.body }}
          />

          <div className="mt-4 border-t border-stone-100 pt-4 bg-stone-50 -mx-5 px-5 pb-5">
            <ContentReactionsAndComments contentId={post.id} />
          </div>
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
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedPost, setSelectedPost] = useState<any | null>(null);
  
  // Drag & drop state
  const [isDragging, setIsDragging] = useState(false);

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
      const data = await api.contents.getAll("CommunityPost", undefined, 6, 0);
      setPosts(data);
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
      setPosts(prev => [...prev, ...data]);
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

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploading(true);
    try {
      const urls: string[] = [];
      for (const file of files) {
        const res = await api.media.upload(file);
        urls.push(res.url);
      }
      setImageUrls(prev => [...prev, ...urls]);
    } catch (err) {
      console.error("Error uploading images", err);
      alert("Lỗi tải hình ảnh lên, vui lòng thử lại!");
    } finally {
      setUploading(false);
    }
  };

  const removeImage = (indexToRemove: number) => {
    setImageUrls(prev => prev.filter((_, idx) => idx !== indexToRemove));
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const files = Array.from(e.dataTransfer.files);
    const imageFiles = files.filter(file => file.type.startsWith("image/"));
    if (imageFiles.length === 0) return;

    setUploading(true);
    try {
      const urls: string[] = [];
      for (const file of imageFiles) {
        const res = await api.media.upload(file);
        urls.push(res.url);
      }
      setImageUrls(prev => [...prev, ...urls]);
    } catch (err) {
      console.error("Error uploading dragged images", err);
      alert("Lỗi tải hình ảnh lên!");
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() && imageUrls.length === 0) return;
    setIsSubmitting(true);
    try {
      await api.contents.create({
        type: "CommunityPost",
        title: user?.fullName ? `Bài viết của ${user.fullName}` : "Bài viết mới",
        body: content,
        imageUrl: imageUrls.length > 0 ? JSON.stringify(imageUrls) : null,
        status: "Published",
        authorId: user?.id,
        authorName: user?.fullName || "Thành viên ẩn danh"
      });
      setContent("");
      setImageUrls([]);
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
    <section className="container mx-auto px-4 py-8 flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-heading text-2xl sm:text-3xl font-bold text-neutral-900">Góc tu học - tư vấn</h2>
          <p className="text-xs sm:text-sm text-stone-500 mt-1">
            Chia sẻ Phật pháp, kinh nghiệm tu học và ứng dụng vào cuộc sống.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {posts.length > 0 && (
            <div className="flex items-center gap-1.5">
              <Button
                variant="outline"
                size="sm"
                onClick={scrollPrev}
                className="h-8 w-8 p-0 rounded-full border-stone-200 hover:bg-stone-50"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={scrollNext}
                className="h-8 w-8 p-0 rounded-full border-stone-200 hover:bg-stone-50"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          )}
          <Link to="/community">
            <Button variant="outline" className="rounded-full gap-2 text-primary border-primary hover:bg-primary/5 h-9">
              <Users className="h-4 w-4" /> Vào trang cộng đồng
            </Button>
          </Link>
        </div>
      </div>

      {/* Post Form */}
      {isAuthenticated ? (
        <div 
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`bg-white rounded-2xl p-4 border transition-all relative max-w-2xl w-full mx-auto shadow-sm ${
            isDragging ? "border-primary bg-primary/5 ring-4 ring-primary/10" : "border-stone-200"
          }`}
        >
          {isDragging && (
            <div className="absolute inset-0 bg-primary/5 backdrop-blur-[2px] rounded-2xl flex flex-col items-center justify-center z-20 border-2 border-dashed border-primary pointer-events-none">
              <UploadCloud className="h-10 w-10 text-primary animate-bounce" />
              <p className="text-sm font-semibold text-primary mt-2">Thả hình ảnh vào đây để tải lên</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-3">
            <div className="flex gap-3">
              <div className="mt-1 shrink-0">
                {user?.avatarUrl ? (
                  <img src={user.avatarUrl} alt={user.fullName} className="h-10 w-10 rounded-full object-cover border border-stone-100" />
                ) : (
                  <div className="h-10 w-10 bg-primary/10 rounded-full flex items-center justify-center text-primary font-bold">
                    {user?.fullName ? user.fullName.charAt(0).toUpperCase() : "U"}
                  </div>
                )}
              </div>
              <div className="flex-1 flex flex-col gap-3">
                <textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder={`${user?.fullName || "Bạn"} ơi, bạn đang nghĩ gì? (Có thể kéo thả hình ảnh vào đây)`}
                  className="w-full bg-stone-50 border-none rounded-xl p-3 text-sm focus:ring-1 focus:ring-primary/50 resize-none min-h-[80px]"
                />

                {/* Multiple Images Upload Preview */}
                {imageUrls.length > 0 && (
                  <div className="grid grid-cols-3 gap-2 border border-stone-150 p-2 rounded-xl bg-stone-50">
                    {imageUrls.map((url, idx) => (
                      <div key={idx} className="relative aspect-square rounded-lg overflow-hidden border border-stone-200 group bg-white">
                        <img src={url} alt={`Preview ${idx + 1}`} className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => removeImage(idx)}
                          className="absolute top-1 right-1 bg-black/60 hover:bg-black/80 text-white p-1 rounded-full transition-colors opacity-90 group-hover:opacity-100"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {uploading && (
                  <div className="flex items-center justify-center p-4 border border-dashed border-stone-200 rounded-xl bg-stone-50/50">
                    <Loader2 className="h-4 w-4 animate-spin text-primary" />
                    <span className="text-xs text-stone-500 ml-2">Đang tải hình ảnh...</span>
                  </div>
                )}
              </div>
            </div>
            
            <div className="flex justify-between items-center pt-2 border-t border-stone-100">
              <div className="flex items-center">
                <input
                  type="file"
                  id="feed-image-input"
                  accept="image/*"
                  multiple
                  onChange={handleImageUpload}
                  className="hidden"
                />
                <label
                  htmlFor="feed-image-input"
                  className="flex items-center gap-1.5 text-xs text-stone-600 hover:text-primary hover:bg-stone-50 px-3 py-1.5 rounded-full cursor-pointer transition-colors font-medium"
                >
                  <ImageIcon className="h-4 w-4 text-emerald-500" />
                  Thêm ảnh (Chọn nhiều)
                </label>
              </div>
              <Button type="submit" disabled={isSubmitting || (!content.trim() && imageUrls.length === 0)} className="rounded-full gap-2 px-6 h-9">
                <Send className="h-4 w-4" /> Đăng bài
              </Button>
            </div>
          </form>
        </div>
      ) : (
        <div className="bg-stone-50 rounded-xl p-6 text-center border border-stone-200 flex flex-col items-center gap-3 max-w-2xl w-full mx-auto">
          <p className="text-stone-600 text-sm">Vui lòng đăng nhập để tham gia thảo luận và chia sẻ bài viết.</p>
          <Button variant="outline" className="rounded-full px-6" onClick={openAuthModal}>Đăng nhập</Button>
        </div>
      )}

      {/* Feed Cards Carousel */}
      <div className="w-full">
        {posts.length === 0 ? (
          <div className="text-center py-12 text-stone-400 text-sm border border-dashed rounded-2xl bg-white">
            Chưa có bài chia sẻ nào.
          </div>
        ) : (
          <div className="overflow-hidden" ref={emblaRef}>
            <div className="flex gap-4 py-2 touch-pan-y">
              {posts.map((post) => {
                const parsedImgs = parseImages(post.imageUrl);
                return (
                  <div key={post.id} className="flex-[0_0_100%] sm:flex-[0_0_50%] lg:flex-[0_0_33.333%] min-w-0">
                    <Dialog open={selectedPost?.id === post.id} onOpenChange={(open) => !open && setSelectedPost(null)}>
                      <DialogTrigger
                        render={
                          <div 
                            onClick={() => setSelectedPost(post)}
                            className="bg-white rounded-2xl border border-stone-200 shadow-sm flex flex-col overflow-hidden group hover:shadow-md hover:border-primary/30 transition-all duration-300 cursor-pointer h-full"
                          />
                        }
                      >
                        {/* Multi-Image Grid First */}
                        {parsedImgs.length > 0 && (
                          <div className="w-full relative shrink-0">
                            <PostImageGrid images={parsedImgs} />
                          </div>
                        )}

                        <div className="p-5 flex flex-col flex-grow gap-4">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              {post.author?.avatarUrl ? (
                                <img src={post.author.avatarUrl} alt={post.authorName} className="h-10 w-10 rounded-full object-cover border border-stone-100" />
                              ) : (
                                <div className="h-10 w-10 bg-primary/10 rounded-full flex items-center justify-center text-primary font-bold">
                                  {post.authorName ? post.authorName.charAt(0).toUpperCase() : "U"}
                                </div>
                              )}
                              <div>
                                <p className="font-semibold text-sm text-zinc-900 group-hover:text-primary transition-colors">{post.authorName || "Thành viên ẩn danh"}</p>
                                <div className="flex items-center gap-1.5 text-[11px] text-stone-500 mt-0.5">
                                  <Clock className="h-3 w-3" />
                                  {new Date(post.createdAt || new Date()).toLocaleDateString("vi-VN")}
                                </div>
                              </div>
                            </div>
                            {post.displayOrder === 1 && (
                              <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-accent bg-accent/10 px-2 py-1 rounded-full">
                                <Pin className="h-3 w-3" /> Ghim
                              </div>
                            )}
                          </div>
                          <div 
                            className="text-stone-700 text-sm leading-relaxed whitespace-pre-wrap line-clamp-4 flex-grow prose prose-stone max-w-none prose-sm"
                            dangerouslySetInnerHTML={{ __html: post.body }}
                          />
                          <div className="pt-3 border-t border-stone-100 flex items-center justify-between text-stone-500">
                             <span className="flex items-center gap-1.5 text-xs font-semibold group-hover:text-primary transition-colors">
                               <MessageSquare className="h-4 w-4" /> Tương tác
                             </span>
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

              {/* Loader Card inside Carousel */}
              {loadingMore && (
                <div className="flex-[0_0_100%] sm:flex-[0_0_50%] lg:flex-[0_0_33.333%] min-w-0 flex items-center justify-center p-8 bg-white border border-stone-200 rounded-2xl h-full shadow-sm">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
