import React, { useEffect, useState, useCallback } from "react";
import { api } from "@/services/api";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { 
  Send, 
  Clock, 
  MessageCircle,
  Heart,
  ChevronRight,
  ArrowLeft, 
  Image as ImageIcon, 
  X, 
  Loader2,
  UploadCloud
} from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Link } from "react-router-dom";
import { parseImages, PostImageGrid, DetailPostDialogContent, extractPlainText } from "@/components/CommunityFeed";
import { Toast, type ToastMessage } from "@/components/ui/Toast";
import { PostActionMenu } from "@/components/PostActionMenu";
import { EditPostModal } from "@/components/EditPostModal";
import { ConfirmModal } from "@/components/ui/ConfirmModal";

export const SocialPage: React.FC = () => {
  const { isAuthenticated, user, openAuthModal } = useAuth();
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [content, setContent] = useState("");
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedPost, setSelectedPost] = useState<any | null>(null);
  const [postCounts, setPostCounts] = useState<Record<string, { likes: number; comments: number }>>({});
  const [toast, setToast] = useState<ToastMessage | null>(null);

  // Edit and Delete states
  const [editingPost, setEditingPost] = useState<any | null>(null);
  const [deletingPost, setDeletingPost] = useState<any | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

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

  useEffect(() => {
    if (posts.length > 0) {
      fetchCountsForPosts(posts);
    }
  }, [posts, fetchCountsForPosts]);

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
      <div className="container mx-auto px-4 py-8">
         <div className="h-8 w-48 bg-stone-100 animate-pulse rounded mb-6"></div>
         <div className="h-48 bg-stone-100 animate-pulse rounded-xl mb-4"></div>
         <div className="h-48 bg-stone-100 animate-pulse rounded-xl"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-50/50 pb-12">
      <div className="container mx-auto px-4 py-8 flex flex-col gap-6">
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
                        <PostActionMenu
                          post={post}
                          isPinned={post.displayOrder === 1}
                          onEdit={handleEditPost}
                          onDelete={handleDeletePost}
                        />
                      </div>
                      {/* Body Text — fills remaining space, truncated cleanly */}
                      <p className="text-stone-850 text-sm sm:text-base leading-relaxed line-clamp-4">
                        {extractPlainText(post.body)}
                      </p>

                      {/* ── Footer: Like & Comment Counts ── */}
                      <div className="pt-3 border-t border-stone-100 flex items-center justify-between text-stone-500">
                        <div className="flex items-center gap-4">
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 group-hover:text-rose-600 transition-colors">
                            <Heart className="h-4 w-4 text-rose-500 fill-rose-500" />
                            <span>{postCounts[post.id]?.likes ?? post.likesCount ?? 0}</span>
                          </span>
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 group-hover:text-sky-600 transition-colors">
                            <MessageCircle className="h-4 w-4 text-sky-500" />
                            <span>{postCounts[post.id]?.comments ?? post.commentsCount ?? 0}</span>
                          </span>
                        </div>
                        <div className="flex items-center gap-1 text-xs font-medium text-stone-400 group-hover:text-primary transition-colors">
                          <span>Xem chi tiết</span>
                          <ChevronRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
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
                        onCountsChange={(likes, comments) => handleCountsChange(selectedPost.id, likes, comments)}
                        onEdit={handleEditPost}
                        onDelete={handleDeletePost}
                      />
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

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
};
