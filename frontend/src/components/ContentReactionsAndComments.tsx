import React, { useState, useEffect } from "react";
import { api } from "@/services/api";
import { useAuth } from "@/context/AuthContext";
import { ThumbsUp, Heart, Smile, MessageCircle, Send, Trash2 } from "lucide-react";
import { ConfirmModal } from "@/components/ui/ConfirmModal";

export const ContentReactionsAndComments: React.FC<{ contentId: string; noBorder?: boolean; renderShare?: React.ReactNode }> = ({ contentId, noBorder = false, renderShare }) => {
  const [reactions, setReactions] = useState<any[]>([]);
  const [userReactions, setUserReactions] = useState<string[]>([]);
  const [comments, setComments] = useState<any[]>([]);
  const [newComment, setNewComment] = useState("");
  const [replyTo, setReplyTo] = useState<{ id: string; name: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleteModal, setDeleteModal] = useState<{ isOpen: boolean; id: string; loading: boolean }>({
    isOpen: false,
    id: "",
    loading: false,
  });
  const { isAuthenticated, openAuthModal, user: authUser } = useAuth();
  const user = authUser || api.auth.getCurrentUser();
  const isAdmin = user?.roles?.includes("Admin");

  const loadData = async () => {
    try {
      const [reactData, commentData] = await Promise.all([
        api.contentReactions.getByContent(contentId),
        api.contentComments.getByContent(contentId)
      ]);
      setReactions(reactData.summary || []);
      setUserReactions(reactData.userReactions || []);
      setComments(commentData || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (contentId) {
      loadData();
    }
  }, [contentId]);

  const toggleReaction = async (type: string) => {
    if (!isAuthenticated) {
      openAuthModal();
      return;
    }
    try {
      await api.contentReactions.toggle({ contentId, type });
      loadData();
    } catch (e) {
      console.error(e);
    }
  };

  const handlePostComment = async () => {
    if (!isAuthenticated) {
      openAuthModal();
      return;
    }
    if (!newComment.trim()) return;
    try {
      await api.contentComments.create({ 
        contentId, 
        text: newComment, 
        parentCommentId: replyTo?.id 
      });
      setNewComment("");
      setReplyTo(null);
      loadData();
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteComment = (id: string) => {
    setDeleteModal({ isOpen: true, id, loading: false });
  };

  const confirmDeleteComment = async () => {
    setDeleteModal((prev) => ({ ...prev, loading: true }));
    try {
      await api.contentComments.delete(deleteModal.id);
      setDeleteModal((prev) => ({ ...prev, isOpen: false, loading: false }));
      loadData();
    } catch (e) {
      console.error(e);
      setDeleteModal((prev) => ({ ...prev, loading: false }));
    }
  };

  if (loading) return <div className="animate-pulse h-20 bg-stone-100 rounded-xl my-6"></div>;

  return (
    <div className={noBorder ? "font-sans" : "border-t border-stone-200 mt-10 pt-8 font-sans"}>
      {/* Reactions & Share */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div className="flex items-center gap-4">
          <span className="text-sm font-semibold text-stone-600">Thích bài viết:</span>
          <div className="flex gap-2">
            {["Like", "Love", "Haha"].map(type => {
              const isActive = userReactions.includes(type);
              const count = reactions.find(r => r.type === type)?.count || 0;
              return (
                <button
                  key={type}
                  onClick={() => toggleReaction(type)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold transition-all ${
                    isActive 
                      ? "bg-primary/10 border-primary/30 text-primary" 
                      : "bg-white border-stone-200 text-stone-500 hover:bg-stone-50"
                  }`}
                >
                  {type === "Like" && <ThumbsUp className="h-3.5 w-3.5" />}
                  {type === "Love" && <Heart className="h-3.5 w-3.5" />}
                  {type === "Haha" && <Smile className="h-3.5 w-3.5" />}
                  {count > 0 && <span>{count}</span>}
                </button>
              );
            })}
          </div>
        </div>
        {renderShare}
      </div>

      {/* Comments */}
      <div>
        <h3 className="font-heading font-bold text-lg mb-6 flex items-center gap-2">
          <MessageCircle className="h-5 w-5 text-primary" />
          Bình luận ({comments.length})
        </h3>

        {/* Comment Input */}
        <div className="flex gap-3 mb-8">
          <div className="w-10 h-10 rounded-full bg-stone-200 flex-shrink-0 flex items-center justify-center text-stone-500 font-bold uppercase overflow-hidden">
            {user ? user.fullName?.charAt(0) : "?"}
          </div>
          <div className="flex-1">
            {replyTo && (
              <div className="flex items-center gap-2 mb-2 text-xs font-semibold text-primary bg-primary/5 p-2 rounded-lg w-fit">
                Đang phản hồi <span>{replyTo.name}</span>
                <button 
                  onClick={() => setReplyTo(null)}
                  className="hover:text-red-500 transition-colors px-1"
                  title="Hủy phản hồi"
                >
                  ✕
                </button>
              </div>
            )}
            <div className="relative">
              <textarea 
                value={newComment}
                onChange={e => setNewComment(e.target.value)}
                onFocus={(e) => {
                  if (!isAuthenticated) {
                    e.target.blur();
                    openAuthModal();
                  }
                }}
                placeholder={isAuthenticated ? "Viết bình luận của bạn..." : "Viết bình luận..."}
                className="w-full min-h-[80px] p-3 pr-12 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-sm resize-none"
              />
              <button 
                onClick={handlePostComment}
                disabled={isAuthenticated && !newComment.trim()}
                className="absolute right-3 bottom-3 p-1.5 text-primary hover:bg-primary/10 rounded-lg disabled:opacity-50 disabled:hover:bg-transparent transition-all"
              >
                <Send className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Comment List */}
        <div className="space-y-6">
          {comments.filter(c => !c.parentCommentId).map(c => (
            <div key={c.id} className="space-y-4">
              {/* Top-level comment */}
              <div className="flex gap-3 group">
                <div className="w-10 h-10 rounded-full bg-stone-100 border border-stone-200 flex-shrink-0 flex items-center justify-center text-stone-500 font-bold uppercase text-sm">
                  {c.user?.fullName?.charAt(0) || "?"}
                </div>
                <div className="flex-1">
                  <div className="bg-stone-50 border border-stone-100 rounded-2xl rounded-tl-sm px-4 py-3 relative">
                    <div className="flex justify-between items-center mb-1">
                      <span className="font-bold text-sm text-stone-800">{c.user?.fullName || "Người dùng"}</span>
                      <span className="text-[10px] text-stone-400">
                        {new Date(c.createdAt).toLocaleDateString("vi-VN", {
                          day: "numeric", month: "short", hour: "2-digit", minute: "2-digit"
                        })}
                      </span>
                    </div>
                    <p className="text-sm text-stone-700 whitespace-pre-wrap">{c.text}</p>
                    
                    {/* Actions */}
                    <div className="flex items-center gap-3 mt-2">
                      <button 
                        onClick={() => setReplyTo({ id: c.id, name: c.user?.fullName || "Người dùng" })}
                        className="text-xs font-semibold text-stone-500 hover:text-primary transition-colors"
                      >
                        Phản hồi
                      </button>
                    </div>

                    {/* Delete button for admin or author */}
                    {(isAdmin || user?.id === c.user?.id) && (
                      <button 
                        onClick={() => handleDeleteComment(c.id)}
                        className="absolute -right-2 -top-2 p-1.5 bg-white border border-rose-100 rounded-full text-rose-500 opacity-0 group-hover:opacity-100 hover:bg-rose-50 hover:text-rose-600 transition-all shadow-sm"
                        title="Xóa bình luận"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Nested Replies */}
              {comments.filter(reply => reply.parentCommentId === c.id).length > 0 && (
                <div className="pl-12 space-y-4">
                  {comments.filter(reply => reply.parentCommentId === c.id).map(reply => (
                    <div key={reply.id} className="flex gap-2 group">
                      <div className="w-8 h-8 rounded-full bg-stone-100 border border-stone-200 flex-shrink-0 flex items-center justify-center text-stone-500 font-bold uppercase text-xs">
                        {reply.user?.fullName?.charAt(0) || "?"}
                      </div>
                      <div className="flex-1">
                        <div className="bg-stone-50 border border-stone-100 rounded-2xl rounded-tl-sm px-3 py-2 relative">
                          <div className="flex justify-between items-center mb-1">
                            <span className="font-bold text-xs text-stone-800">{reply.user?.fullName || "Người dùng"}</span>
                            <span className="text-[9px] text-stone-400">
                              {new Date(reply.createdAt).toLocaleDateString("vi-VN", {
                                day: "numeric", month: "short", hour: "2-digit", minute: "2-digit"
                              })}
                            </span>
                          </div>
                          <p className="text-xs text-stone-700 whitespace-pre-wrap">{reply.text}</p>
                          
                          {/* Delete button for admin or author */}
                          {(isAdmin || user?.id === reply.user?.id) && (
                            <button 
                              onClick={() => handleDeleteComment(reply.id)}
                              className="absolute -right-2 -top-2 p-1 bg-white border border-rose-100 rounded-full text-rose-500 opacity-0 group-hover:opacity-100 hover:bg-rose-50 hover:text-rose-600 transition-all shadow-sm"
                              title="Xóa phản hồi"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
          {comments.length === 0 && (
            <div className="text-center py-6 text-stone-400 text-sm italic">
              Chưa có bình luận nào. Hãy là người đầu tiên bình luận!
            </div>
          )}
        </div>
      </div>

      <ConfirmModal
        isOpen={deleteModal.isOpen}
        onClose={() => setDeleteModal((prev) => ({ ...prev, isOpen: false }))}
        onConfirm={confirmDeleteComment}
        title="Xác nhận xóa bình luận"
        description="Bạn có chắc chắn muốn xóa bình luận này?"
        confirmText="Xác Nhận Xóa"
        cancelText="Hủy Bỏ"
        loading={deleteModal.loading}
        variant="destructive"
      />
    </div>
  );
};
