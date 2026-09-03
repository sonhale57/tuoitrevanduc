import React, { useState, useEffect, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { api } from "@/services/api";
import { parseImages } from "@/components/CommunityFeed";
import { X, Image as ImageIcon, Loader2, UploadCloud } from "lucide-react";

interface EditPostModalProps {
  post: any | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (updatedPost: any) => void;
}

export const EditPostModal: React.FC<EditPostModalProps> = ({
  post,
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [content, setContent] = useState("");
  const [existingImages, setExistingImages] = useState<string[]>([]);
  const [newFiles, setNewFiles] = useState<File[]>([]);
  const [newPreviews, setNewPreviews] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (post && isOpen) {
      setContent(post.body || "");
      setExistingImages(parseImages(post.imageUrl));
      setNewFiles([]);
      setNewPreviews([]);
      setErrorMsg(null);
    }
  }, [post, isOpen]);

  useEffect(() => {
    const urls = newFiles.map((file) => URL.createObjectURL(file));
    setNewPreviews(urls);
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [newFiles]);

  const handleRemoveExistingImage = (indexToRemove: number) => {
    setExistingImages((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  };

  const handleRemoveNewFile = (indexToRemove: number) => {
    setNewFiles((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const validTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    const incoming = Array.from(e.target.files).filter((f) => validTypes.includes(f.type));
    
    setNewFiles((prev) => {
      const combined = [...prev, ...incoming].slice(0, 10 - existingImages.length);
      return combined;
    });

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!post) return;

    if (!content.trim() && existingImages.length === 0 && newFiles.length === 0) {
      setErrorMsg("Nội dung bài viết hoặc hình ảnh không được để trống!");
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      // 1. Upload new files if any
      const newlyUploadedUrls: string[] = [];
      for (const file of newFiles) {
        const uploadRes = await api.media.upload(file, "community");
        newlyUploadedUrls.push(uploadRes.url);
      }

      // 2. Combine all images
      const allImages = [...existingImages, ...newlyUploadedUrls];
      const imageUrlPayload = allImages.length > 0 ? JSON.stringify(allImages) : null;

      // 3. Update content
      const payload = {
        ...post,
        body: content.trim(),
        imageUrl: imageUrlPayload,
      };

      await api.contents.update(post.id, payload);

      const updated = {
        ...post,
        body: content.trim(),
        imageUrl: imageUrlPayload,
      };

      onSuccess(updated);
      onClose();
    } catch (err: any) {
      console.error("Error updating community post", err);
      setErrorMsg("Có lỗi xảy ra khi cập nhật bài viết. Vui lòng thử lại!");
    } finally {
      setIsSubmitting(false);
    }
  };

  const totalImageCount = existingImages.length + newFiles.length;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && !isSubmitting && onClose()}>
      <DialogContent className="max-w-lg w-full p-0 overflow-hidden rounded-2xl border border-stone-200 shadow-2xl bg-white">
        <DialogHeader className="p-4 border-b border-stone-100 flex flex-row items-center justify-between">
          <DialogTitle className="text-base font-bold text-stone-900 font-heading">
            Chỉnh sửa bài viết
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col">
          <div className="p-4 space-y-4 max-h-[70vh] overflow-y-auto">
            {errorMsg && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 font-medium">
                {errorMsg}
              </div>
            )}

            {/* Content text area */}
            <div className="space-y-1.5">
              <textarea
                rows={5}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Bạn đang nghĩ gì? Chia sẻ câu chuyện tu học của bạn..."
                className="w-full p-3 text-sm border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary resize-none"
              />
            </div>

            {/* Images section */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-stone-700">
                  Hình ảnh ({totalImageCount}/10)
                </span>
                {totalImageCount < 10 && (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="text-xs text-primary hover:text-primary/80 font-semibold flex items-center gap-1"
                  >
                    <ImageIcon className="h-3.5 w-3.5" />
                    Thêm ảnh
                  </button>
                )}
              </div>

              {totalImageCount > 0 ? (
                <div className="grid grid-cols-3 gap-2">
                  {/* Existing images */}
                  {existingImages.map((imgUrl, idx) => (
                    <div
                      key={`existing-${idx}`}
                      className="relative aspect-square rounded-xl overflow-hidden border border-stone-200 bg-stone-50 group"
                    >
                      <img src={imgUrl} alt="Old media" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => handleRemoveExistingImage(idx)}
                        className="absolute top-1 right-1 h-6 w-6 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-rose-600 transition-colors"
                        title="Xóa ảnh này"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}

                  {/* New images */}
                  {newPreviews.map((previewUrl, idx) => (
                    <div
                      key={`new-${idx}`}
                      className="relative aspect-square rounded-xl overflow-hidden border-2 border-emerald-400 bg-stone-50 group"
                    >
                      <img src={previewUrl} alt="New media" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => handleRemoveNewFile(idx)}
                        className="absolute top-1 right-1 h-6 w-6 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-rose-600 transition-colors"
                        title="Hủy ảnh này"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                      <span className="absolute bottom-1 left-1 bg-emerald-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded">
                        Mới
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-stone-200 hover:border-primary/50 rounded-xl p-6 text-center cursor-pointer transition-colors bg-stone-50/50"
                >
                  <UploadCloud className="h-8 w-8 text-stone-400 mx-auto mb-1.5" />
                  <p className="text-xs font-semibold text-stone-600">Nhấn để thêm hình ảnh</p>
                  <p className="text-[10px] text-stone-400 mt-0.5">Tối đa 10 ảnh định dạng JPG, PNG, WEBP</p>
                </div>
              )}

              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>
          </div>

          {/* Footer */}
          <div className="p-4 border-t border-stone-100 flex items-center justify-end gap-2 bg-stone-50/50">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isSubmitting}
              className="text-xs h-9 rounded-xl border-stone-200 font-semibold"
            >
              Hủy
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="text-xs h-9 rounded-xl bg-primary hover:bg-primary/90 text-white font-semibold flex items-center gap-1.5"
            >
              {isSubmitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>{isSubmitting ? "Đang lưu..." : "Lưu thay đổi"}</span>
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
