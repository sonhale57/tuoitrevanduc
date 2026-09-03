import React, { useEffect, useState, useCallback, useRef } from "react";
import { api } from "@/services/api";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import {
  Send,
  Clock,
  MessageCircle,
  Heart,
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
import useEmblaCarousel from "embla-carousel-react";
import { PostActionMenu } from "@/components/PostActionMenu";
import { EditPostModal } from "@/components/EditPostModal";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { Toast, type ToastMessage } from "@/components/ui/Toast";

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

// Helper to extract clean plain text from HTML or string
export const extractPlainText = (content: string | null | undefined): string => {
  if (!content) return "";
  const stripped = content.replace(/<[^>]+>/g, " ");
  const decoded = stripped
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"');
  return decoded.replace(/\s+/g, " ").trim();
};

// Reusable 2-column detailed dialog layout component (Full Uncropped Image Proportions)
export const DetailPostDialogContent: React.FC<{
  post: any;
  isPinned?: boolean;
  onTogglePin?: (e: React.MouseEvent) => void;
  isAdmin?: boolean;
  onCountsChange?: (likes: number, comments: number) => void;
  onEdit?: (post: any) => void;
  onDelete?: (post: any) => void;
}> = ({ post, isPinned, onTogglePin, isAdmin: _isAdmin, onCountsChange, onEdit, onDelete }) => {
  const images = parseImages(post.imageUrl);
  const [activeIndex, setActiveIndex] = useState(0);
  const [zoomScale, setZoomScale] = useState(1);
  const [isExpanded, setIsExpanded] = useState(false);

  const handleZoomIn = () => setZoomScale(prev => Math.min(prev + 0.25, 3));
  const handleZoomOut = () => setZoomScale(prev => Math.max(prev - 0.25, 1));
  const handleResetZoom = () => setZoomScale(1);

  const plainText = React.useMemo(() => extractPlainText(post?.body), [post?.body]);

  const isLongText = React.useMemo(() => {
    if (!post?.body) return false;
    const hasMultipleParagraphs = (post.body.match(/<\/p>/gi) || []).length > 1 || (post.body.match(/\n/g) || []).length > 2;
    return plainText.length > 160 || hasMultipleParagraphs;
  }, [post?.body, plainText]);

  const shortSnippet = React.useMemo(() => {
    if (!plainText) return "";
    if (plainText.length <= 160) return plainText;
    const cut = plainText.substring(0, 160);
    const lastSpace = cut.lastIndexOf(" ");
    return (lastSpace > 100 ? cut.substring(0, lastSpace) : cut) + "...";
  }, [plainText]);

  if (images.length === 0) {
    return (
      <div className="flex flex-col h-[85vh] max-h-[750px] bg-white overflow-hidden max-w-2xl mx-auto w-full">
        {/* Fixed Header */}
        <div className="p-5 sm:p-6 pb-3 sm:pb-4 border-b border-stone-100 shrink-0 bg-white pr-12">
          <div className="flex items-center gap-3">
            {post.author?.avatarUrl ? (
              <img src={post.author.avatarUrl} alt={post.authorName} className="h-11 w-11 rounded-full object-cover border border-stone-100" />
            ) : (
              <div className="h-11 w-11 bg-primary/10 rounded-full flex items-center justify-center text-primary font-bold text-base">
                {post.authorName ? post.authorName.charAt(0).toUpperCase() : "U"}
              </div>
            )}
            <div className="min-w-0">
              <p className="font-semibold text-sm sm:text-base text-zinc-900">{post.authorName || "Thành viên ẩn danh"}</p>
              <div className="flex items-center gap-1.5 text-xs text-stone-500 mt-0.5">
                <Clock className="h-3.5 w-3.5" />
                {new Date(post.createdAt || new Date()).toLocaleString("vi-VN")}
              </div>
            </div>
            {/* Pinned Action / Post Menu */}
            <PostActionMenu
              post={post}
              isPinned={isPinned}
              onTogglePin={onTogglePin}
              onEdit={onEdit}
              onDelete={onDelete}
              className="ml-auto"
            />
          </div>
        </div>

        {/* Scrollable Body & Comments */}
        <div className="flex-1 min-h-0 overflow-y-auto p-5 sm:p-6 flex flex-col gap-6 overscroll-contain">
          <div className="flex-shrink-0">
            {!isExpanded && isLongText ? (
              <div>
                <p className="text-stone-850 text-sm sm:text-base leading-relaxed whitespace-pre-wrap select-text">
                  {shortSnippet}
                </p>
                <button
                  type="button"
                  onClick={() => setIsExpanded(true)}
                  className="text-primary font-semibold hover:underline mt-2 text-xs sm:text-sm inline-flex items-center gap-1 cursor-pointer transition-colors"
                >
                  Xem thêm
                </button>
              </div>
            ) : (
              <div>
                <div
                  className="text-stone-850 text-sm sm:text-base leading-relaxed whitespace-pre-wrap select-text prose prose-stone max-w-none break-words"
                  dangerouslySetInnerHTML={{ __html: post.body }}
                />
                {isLongText && (
                  <button
                    type="button"
                    onClick={() => setIsExpanded(false)}
                    className="text-primary font-semibold hover:underline mt-2.5 text-xs sm:text-sm inline-flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    Thu gọn
                  </button>
                )}
              </div>
            )}
          </div>
          <div className="pt-2 border-t border-stone-100">
            <ContentReactionsAndComments contentId={post.id} onCountsChange={onCountsChange} noBorder />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col md:grid md:grid-cols-12 gap-0 h-[88vh] md:h-[82vh] max-h-[800px] overflow-hidden bg-white">
      {/* Left Column: Zoomable Interactive Image View (7 cols on desktop) */}
      <div className="md:col-span-7 flex flex-col bg-black relative select-none h-[30vh] min-h-[220px] max-h-[300px] sm:h-[360px] sm:max-h-none md:h-full shrink-0 border-b md:border-b-0 border-stone-800 overflow-hidden">
        <div className="flex-1 relative bg-black">
          <div
            className={`absolute inset-0 flex items-center justify-center p-3 sm:p-4 ${zoomScale > 1 ? 'overflow-auto' : 'overflow-hidden'}`}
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
          <div className="absolute bottom-3 right-3 sm:bottom-4 sm:right-4 flex items-center gap-1 bg-black/60 backdrop-blur-sm rounded-lg p-1 sm:p-1.5 border border-white/10 z-10">
            <button onClick={handleZoomOut} className="p-1 hover:bg-white/10 rounded text-white" title="Thu nhỏ">
              <ZoomOut className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </button>
            <span className="text-[10px] text-stone-300 px-1 font-semibold">{zoomScale * 100}%</span>
            <button onClick={handleZoomIn} className="p-1 hover:bg-white/10 rounded text-white" title="Phóng to">
              <ZoomIn className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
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
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveIndex(prev => (prev - 1 + images.length) % images.length);
                  setZoomScale(1);
                }}
                className="absolute left-2 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white p-1.5 rounded-full z-10 transition-colors shadow-md"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveIndex(prev => (prev + 1) % images.length);
                  setZoomScale(1);
                }}
                className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white p-1.5 rounded-full z-10 transition-colors shadow-md"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </>
          )}
        </div>

        {/* Thumbnails bar */}
        {images.length > 1 && (
          <div className="h-14 sm:h-16 bg-zinc-950 flex items-center gap-2 px-3 sm:px-4 overflow-x-auto border-t border-zinc-900 shrink-0" style={{ scrollbarWidth: 'none' }}>
            {images.map((img, idx) => (
              <button
                type="button"
                key={idx}
                onClick={() => {
                  setActiveIndex(idx);
                  setZoomScale(1);
                }}
                className={`h-10 w-10 sm:h-11 sm:w-11 rounded overflow-hidden border-2 shrink-0 transition-all ${idx === activeIndex ? "border-primary scale-105" : "border-transparent opacity-60 hover:opacity-100"}`}
              >
                <img src={img} alt={`Thumb ${idx}`} className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Right Column: Post content, Reactions & Comments (5 cols on desktop) */}
      <div className="md:col-span-5 flex flex-col flex-1 min-h-0 md:h-full bg-white overflow-hidden">
        {/* Fixed Header */}
        <div className="p-4 sm:p-5 pb-3 border-b border-stone-100 shrink-0 bg-white pr-12 z-10">
          <div className="flex items-center gap-3">
            {post.author?.avatarUrl ? (
              <img src={post.author.avatarUrl} alt={post.authorName} className="h-9 w-9 sm:h-10 sm:w-10 rounded-full object-cover border border-stone-100" />
            ) : (
              <div className="h-9 w-9 sm:h-10 sm:w-10 bg-primary/10 rounded-full flex items-center justify-center text-primary font-bold text-xs sm:text-sm">
                {post.authorName ? post.authorName.charAt(0).toUpperCase() : "U"}
              </div>
            )}
            <div className="min-w-0">
              <p className="font-semibold text-xs sm:text-sm text-zinc-900 truncate">{post.authorName || "Thành viên ẩn danh"}</p>
              <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] text-stone-500 mt-0.5">
                <Clock className="h-3 w-3 shrink-0" />
                <span>{new Date(post.createdAt || new Date()).toLocaleString("vi-VN")}</span>
              </div>
            </div>
            {/* Pinned Action / Post Menu */}
            <PostActionMenu
              post={post}
              isPinned={isPinned}
              onTogglePin={onTogglePin}
              onEdit={onEdit}
              onDelete={onDelete}
              className="ml-auto"
            />
          </div>
        </div>

        {/* Scrollable Content & Comments */}
        <div className="flex-1 min-h-0 overflow-y-auto bg-white p-4 sm:p-5 flex flex-col gap-6 overscroll-contain">
          <div className="flex-shrink-0">
            {!isExpanded && isLongText ? (
              <div>
                <p className="text-stone-850 text-xs sm:text-sm leading-relaxed whitespace-pre-wrap select-text">
                  {shortSnippet}
                </p>
                <button
                  type="button"
                  onClick={() => setIsExpanded(true)}
                  className="text-primary font-semibold hover:underline mt-2 text-xs sm:text-sm inline-flex items-center gap-1 cursor-pointer transition-colors"
                >
                  Xem thêm
                </button>
              </div>
            ) : (
              <div>
                <div
                  className="text-stone-850 text-xs sm:text-sm leading-relaxed whitespace-pre-wrap select-text prose prose-stone max-w-none break-words"
                  dangerouslySetInnerHTML={{ __html: post.body }}
                />
                {isLongText && (
                  <button
                    type="button"
                    onClick={() => setIsExpanded(false)}
                    className="text-primary font-semibold hover:underline mt-2.5 text-xs sm:text-sm inline-flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    Thu gọn
                  </button>
                )}
              </div>
            )}
          </div>
          <div className="pt-2 border-t border-stone-100">
            <ContentReactionsAndComments contentId={post.id} onCountsChange={onCountsChange} noBorder />
          </div>
        </div>
      </div>
    </div>
  );
};

export const CommunityFeed: React.FC = () => {
  const { isAuthenticated, user, openAuthModal } = useAuth();
  const isAdmin = Boolean(user?.roles?.includes("Admin") || user?.roles?.includes("admin"));
  const [posts, setPosts] = useState<any[]>([]);
  const [pinnedPostIds, setPinnedPostIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [content, setContent] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedPost, setSelectedPost] = useState<any | null>(null);
  const [postCounts, setPostCounts] = useState<Record<string, { likes: number; comments: number }>>({});

  // Edit and Delete states
  const [editingPost, setEditingPost] = useState<any | null>(null);
  const [deletingPost, setDeletingPost] = useState<any | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const handleEditPost = (p: any) => {
    setEditingPost(p);
  };

  const handleDeletePost = (p: any) => {
    setDeletingPost(p);
  };

  const handleUpdateSuccess = (updatedPost: any) => {
    setPosts(prev => prev.map(p => p.id === updatedPost.id ? { ...p, ...updatedPost } : p));
    if (selectedPost && selectedPost.id === updatedPost.id) {
      setSelectedPost((prev: any) => ({ ...prev, ...updatedPost }));
    }
    setToast({ message: "Cập nhật bài viết thành công!", type: "success" });
  };

  const confirmDeletePost = async () => {
    if (!deletingPost) return;
    setIsDeleting(true);
    try {
      await api.contents.delete(deletingPost.id);
      setPosts(prev => prev.filter(p => p.id !== deletingPost.id));
      if (selectedPost && selectedPost.id === deletingPost.id) {
        setSelectedPost(null);
      }
      setToast({ message: "Đã xóa bài viết thành công!", type: "success" });
      setDeletingPost(null);
    } catch (err) {
      console.error("Error deleting community post", err);
      setToast({ message: "Xóa bài viết thất bại. Vui lòng thử lại!", type: "error" });
    } finally {
      setIsDeleting(false);
    }
  };

  const sortWithPinned = useCallback((items: any[], pIds: string[]) => {
    return [...items].sort((a: any, b: any) => {
      const aPinned = pIds.includes(a.id) || a.displayOrder === 1;
      const bPinned = pIds.includes(b.id) || b.displayOrder === 1;
      if (aPinned && !bPinned) return -1;
      if (!aPinned && bPinned) return 1;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, []);

  const handleTogglePin = async (e: React.MouseEvent, postId: string) => {
    e.stopPropagation();
    e.preventDefault();
    if (!isAdmin) return;

    const isCurrentlyPinned = pinnedPostIds.includes(postId);
    const nextPinned = isCurrentlyPinned
      ? pinnedPostIds.filter(id => id !== postId)
      : [postId, ...pinnedPostIds];

    setPinnedPostIds(nextPinned);
    setPosts(prev => sortWithPinned(prev, nextPinned));

    try {
      await api.systemSettings.update({
        PinnedPostIds: JSON.stringify(nextPinned)
      });
    } catch (err) {
      console.error("Error toggling pin status", err);
      // Rollback on error
      setPinnedPostIds(pinnedPostIds);
      setPosts(prev => sortWithPinned(prev, pinnedPostIds));
    }
  };

  const fetchCountsForPosts = useCallback(async (postList: any[]) => {
    const missing = postList.filter(p => p && p.id && !postCounts[p.id]);
    if (missing.length === 0) return;
    const results = await Promise.allSettled(
      missing.map(async (p) => {
        const [reactData, commentData] = await Promise.all([
          api.contentReactions.getByContent(p.id).catch(() => ({ summary: [] })),
          api.contentComments.getByContent(p.id).catch(() => [])
        ]);
        const summary = reactData?.summary || [];
        const likes = summary.reduce((sum: number, r: any) => sum + (r.count || 0), 0);
        const comments = Array.isArray(commentData) ? commentData.length : 0;
        return { id: p.id, likes, comments };
      })
    );
    setPostCounts(prev => {
      const updated = { ...prev };
      results.forEach(res => {
        if (res.status === "fulfilled" && res.value) {
          updated[res.value.id] = { likes: res.value.likes, comments: res.value.comments };
        }
      });
      return updated;
    });
  }, [postCounts]);

  const handleCountsChange = useCallback((postId: string, likes: number, comments: number) => {
    setPostCounts(prev => ({
      ...prev,
      [postId]: { likes, comments }
    }));
  }, []);

  // Image upload state
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const addFiles = useCallback((files: FileList | File[]) => {
    const validImageTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    const incoming = Array.from(files).filter(f => validImageTypes.includes(f.type));
    if (incoming.length === 0) return;

    setSelectedFiles(prev => {
      const combined = [...prev, ...incoming].slice(0, 10);
      return combined;
    });
  }, []);

  useEffect(() => {
    const urls = selectedFiles.map(file => URL.createObjectURL(file));
    setPreviewUrls(urls);
    return () => {
      urls.forEach(url => URL.revokeObjectURL(url));
    };
  }, [selectedFiles]);

  const removeFile = useCallback((index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  }, []);

  const clearFiles = useCallback(() => {
    setSelectedFiles([]);
    setPreviewUrls([]);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }, []);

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
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      addFiles(e.dataTransfer.files);
    }
  }, [addFiles]);

  // Pagination states for carousel
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const [emblaRef, emblaApi] = useEmblaCarousel({
    align: "start",
    slidesToScroll: 1,
    containScroll: "trimSnaps",
    dragFree: false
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
      const [data, settings] = await Promise.all([
        api.contents.getAll("CommunityPost", undefined, 12, 0),
        api.systemSettings.getAll().catch(() => ({} as Record<string, string>))
      ]);
      let pinnedIds: string[] = [];
      if (settings["PinnedPostIds"]) {
        try {
          pinnedIds = JSON.parse(settings["PinnedPostIds"]);
        } catch {
          pinnedIds = [];
        }
      }
      setPinnedPostIds(pinnedIds);
      setPosts(sortWithPinned(data, pinnedIds));
      setHasMore(data.length === 12);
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
      const data = await api.contents.getAll("CommunityPost", undefined, 12, posts.length);
      if (data.length < 12) {
        setHasMore(false);
      }
      const existingIds = new Set(posts.map(p => p.id));
      const newItems = data.filter(p => !existingIds.has(p.id));
      const combined = [...posts, ...newItems];
      setPosts(sortWithPinned(combined, pinnedPostIds));
    } catch (err) {
      console.error("Error fetching more community posts", err);
    } finally {
      setLoadingMore(false);
    }
  }, [posts, hasMore, loadingMore, pinnedPostIds, sortWithPinned]);

  useEffect(() => {
    fetchPosts();
  }, []);

  useEffect(() => {
    if (posts.length > 0) {
      fetchCountsForPosts(posts);
    }
  }, [posts, fetchCountsForPosts]);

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
    <section id="community" className="container mx-auto px-4 py-10 sm:py-14 flex flex-col gap-8">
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
      </div>

      {/* ── Post Form ── */}
      {isAuthenticated ? (
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-stone-200/80 shadow-sm w-full mx-auto backdrop-blur-sm">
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
          <></>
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
                            {/* Pinned Action / Post Menu */}
                            <PostActionMenu
                              post={post}
                              isPinned={pinnedPostIds.includes(post.id) || post.displayOrder === 1}
                              onTogglePin={(e) => handleTogglePin(e, post.id)}
                              onEdit={handleEditPost}
                              onDelete={handleDeletePost}
                            />
                          </div>

                          {/* Body Text — fills remaining space, truncated cleanly */}
                          <p className={`text-stone-600 text-[13px] leading-relaxed line-clamp-3 sm:line-clamp-4 flex-1 min-h-0 overflow-hidden`}>
                            {extractPlainText(post.body)}
                          </p>

                          {/* ── Footer: Like & Comment Counts ── */}
                          <div className="pt-2.5 border-t border-stone-100 flex items-center justify-between shrink-0 text-stone-500">
                            <div className="flex items-center gap-3">
                              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 group-hover:text-rose-600 transition-colors">
                                <Heart className="h-3.5 w-3.5 text-rose-500 fill-rose-500" />
                                <span>{postCounts[post.id]?.likes ?? post.likesCount ?? 0}</span>
                              </span>
                              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 group-hover:text-sky-600 transition-colors">
                                <MessageCircle className="h-3.5 w-3.5 text-sky-500" />
                                <span>{postCounts[post.id]?.comments ?? post.commentsCount ?? 0}</span>
                              </span>
                            </div>
                            <div className="flex items-center gap-1 text-[11px] font-medium text-stone-400 group-hover:text-primary transition-colors">
                              <span className="hidden sm:inline">Xem thêm</span>
                              <ChevronRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
                            </div>
                          </div>
                        </div>
                      </DialogTrigger>

                      <DialogContent className="max-w-[95vw] sm:max-w-[90vw] md:max-w-[950px] lg:max-w-[1100px] w-full max-h-[92vh] md:max-h-[85vh] h-[90vh] md:h-[82vh] overflow-hidden rounded-2xl p-0 border border-stone-200/80 shadow-2xl bg-white">
                        <DialogHeader className="sr-only">
                          <DialogTitle>Chi tiết bài viết</DialogTitle>
                        </DialogHeader>
                        {selectedPost && selectedPost.id === post.id && (
                          <DetailPostDialogContent
                            post={selectedPost}
                            isPinned={pinnedPostIds.includes(selectedPost.id) || selectedPost.displayOrder === 1}
                            onTogglePin={isAdmin ? (e) => handleTogglePin(e, selectedPost.id) : undefined}
                            isAdmin={isAdmin}
                            onCountsChange={(likes, comments) => handleCountsChange(selectedPost.id, likes, comments)}
                            onEdit={handleEditPost}
                            onDelete={handleDeletePost}
                          />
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

      {/* Edit Post Modal */}
      <EditPostModal
        post={editingPost}
        isOpen={Boolean(editingPost)}
        onClose={() => setEditingPost(null)}
        onSuccess={handleUpdateSuccess}
      />

      {/* Confirm Delete Modal */}
      <ConfirmModal
        isOpen={Boolean(deletingPost)}
        onClose={() => setDeletingPost(null)}
        onConfirm={confirmDeletePost}
        loading={isDeleting}
        title="Xác nhận xóa bài viết"
        description="Bạn có chắc chắn muốn xóa bài viết này khỏi cộng đồng? Hành động này sẽ không thể khôi phục."
        itemName={deletingPost ? (extractPlainText(deletingPost.body).slice(0, 60) + (deletingPost.body?.length > 60 ? "..." : "")) : undefined}
        confirmText="Xóa bài viết"
      />

      {/* Toast Notification */}
      <Toast toast={toast} onClose={() => setToast(null)} />
    </section>
  );
};
