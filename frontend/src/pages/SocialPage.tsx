import React, { useEffect, useState, useCallback } from "react";
import { api } from "@/services/api";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { 
  Send, 
  Clock, 
  MessageSquare, 
  Pin, 
  ArrowLeft, 
  Image as ImageIcon, 
  X, 
  Loader2,
  UploadCloud
} from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Link } from "react-router-dom";
import { parseImages, PostImageGrid, DetailPostDialogContent } from "@/components/CommunityFeed";
import { Toast, type ToastMessage } from "@/components/ui/Toast";

export const SocialPage: React.FC = () => {
  const { isAuthenticated, user, openAuthModal } = useAuth();
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [content, setContent] = useState("");
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedPost, setSelectedPost] = useState<any | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = (message: string, type: "success" | "error" | "info" = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  // Drag & drop state
  const [isDragging, setIsDragging] = useState(false);

  // Pagination states
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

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
    window.scrollTo(0, 0);
  }, []);

  // Listen to window scroll event for vertical infinite scroll loading
  useEffect(() => {
    const handleScroll = () => {
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 200) {
        fetchMorePosts();
      }
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, [fetchMorePosts]);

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
      showToast("Tải ảnh thành công!");
    } catch (err) {
      console.error("Error uploading images", err);
      showToast("Lỗi tải hình ảnh lên, vui lòng thử lại!", "error");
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
      showToast("Tải ảnh thành công!");
    } catch (err) {
      console.error("Error uploading dragged images", err);
      showToast("Lỗi tải hình ảnh lên!", "error");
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
      <div className="container mx-auto px-4 py-8 max-w-3xl">
         <div className="h-8 w-48 bg-stone-100 animate-pulse rounded mb-6"></div>
         <div className="h-48 bg-stone-100 animate-pulse rounded-xl mb-4"></div>
         <div className="h-48 bg-stone-100 animate-pulse rounded-xl"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-50/50 pb-12">
      <div className="container mx-auto px-4 py-8 max-w-3xl flex flex-col gap-6">
        <div className="flex items-center gap-4">
          <Link to="/">
            <Button variant="ghost" size="icon" className="rounded-full">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div>
            <h1 className="font-heading text-2xl sm:text-3xl font-bold text-neutral-900">Cộng đồng tu học</h1>
            <p className="text-xs sm:text-sm text-stone-500 mt-1">
              Nơi giao lưu, chia sẻ kinh nghiệm và ứng dụng Phật pháp.
            </p>
          </div>
        </div>

        {/* Post Form */}
        {isAuthenticated ? (
          <div 
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`bg-white rounded-2xl p-5 border transition-all relative shadow-sm ${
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
                    className="w-full bg-stone-50 border-none rounded-xl p-3 text-sm focus:ring-1 focus:ring-primary/50 resize-none min-h-[100px]"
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
                    id="page-image-input"
                    accept="image/*"
                    multiple
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                  <label
                    htmlFor="page-image-input"
                    className="flex items-center gap-1.5 text-xs text-stone-600 hover:text-primary hover:bg-stone-50 px-3 py-1.5 rounded-full cursor-pointer transition-colors font-medium"
                  >
                    <ImageIcon className="h-4 w-4 text-emerald-500" />
                    Thêm ảnh (Chọn nhiều)
                  </label>
                </div>
                <Button type="submit" disabled={isSubmitting || (!content.trim() && imageUrls.length === 0)} className="rounded-full gap-2 px-6 shadow-sm">
                  <Send className="h-4 w-4" /> Đăng bài
                </Button>
              </div>
            </form>
          </div>
        ) : (
          <div className="bg-white rounded-2xl p-6 text-center border border-stone-200 shadow-sm flex flex-col items-center gap-3">
            <p className="text-stone-600 text-sm">Vui lòng đăng nhập để tham gia thảo luận và chia sẻ bài viết.</p>
            <Button variant="outline" className="rounded-full px-6" onClick={openAuthModal}>Đăng nhập</Button>
          </div>
        )}

        {/* Feed Cards Column */}
        <div className="flex flex-col gap-4">
          {posts.length === 0 ? (
            <div className="text-center py-16 text-stone-400 text-sm border border-dashed rounded-2xl bg-white">
              Chưa có bài chia sẻ nào trong cộng đồng.
            </div>
          ) : (
            posts.map((post) => {
              const parsedImgs = parseImages(post.imageUrl);
              return (
                <Dialog key={post.id} open={selectedPost?.id === post.id} onOpenChange={(open) => !open && setSelectedPost(null)}>
                  <DialogTrigger
                    nativeButton={false}
                    render={
                      <div 
                        onClick={() => setSelectedPost(post)}
                        className="bg-white rounded-2xl border border-stone-200 shadow-sm flex flex-col overflow-hidden group hover:shadow-md transition-all duration-300 cursor-pointer"
                      />
                    }
                  >
                    {/* Multi-Image Grid First */}
                    {parsedImgs.length > 0 && (
                      <div className="w-full relative shrink-0">
                        <PostImageGrid images={parsedImgs} />
                      </div>
                    )}

                    <div className="p-5 flex flex-col gap-4">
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
                              {new Date(post.createdAt || new Date()).toLocaleString("vi-VN")}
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
                        className="text-stone-850 text-sm sm:text-base leading-relaxed whitespace-pre-wrap prose prose-stone max-w-none prose-sm"
                        dangerouslySetInnerHTML={{ __html: post.body }}
                      />
                      <div className="pt-3 border-t border-stone-100 flex items-center gap-4 text-stone-500">
                        <span className="flex items-center gap-1.5 text-xs font-semibold hover:bg-stone-50 px-2 py-1.5 rounded-md transition-colors">
                          <MessageSquare className="h-4 w-4" /> Bình luận & Tương tác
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
              );
            })
          )}
          {loadingMore && (
            <div className="text-center py-6">
              <Loader2 className="h-6 w-6 animate-spin text-primary mx-auto" />
            </div>
          )}
        </div>
      </div>

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
};
