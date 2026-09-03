import React, { useEffect, useState } from "react";
import { api } from "@/services/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FileText, Trash2, Edit2, Loader2, Image as ImageIcon, Globe, FileEdit, Settings, UploadCloud, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { RichTextEditor } from "@/components/RichTextEditor";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { Toast, type ToastMessage } from "@/components/ui/Toast";

export const ContentManagement: React.FC = () => {
  const { hasPermission } = useAuth();
  const [contents, setContents] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = (message: string, type: "success" | "error" | "info" = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  // Confirm Delete Modal State
  const [deletingContent, setDeletingContent] = useState<any | null>(null);
  const [deletingLoading, setDeletingLoading] = useState(false);

  // Form states
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [sapo, setSapo] = useState("");
  const [body, setBody] = useState("");
  const [type, setType] = useState("Post");
  const [imageUrl, setImageUrl] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [status, setStatus] = useState("Published");
  const [authorName, setAuthorName] = useState("");
  const [source, setSource] = useState("");

  // SEO fields
  const [metaTitle, setMetaTitle] = useState("");
  const [metaDescription, setMetaDescription] = useState("");
  const [metaKeywords, setMetaKeywords] = useState("");

  // UI state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [showEditorForm, setShowEditorForm] = useState(false);
  const [typeFilter, setTypeFilter] = useState<"ALL" | "Post" | "Page">("ALL");
  const [uploadingThumbnail, setUploadingThumbnail] = useState(false);

  const handleThumbnailUpload = async (file: File) => {
    if (!file || !file.type.startsWith("image/")) {
      showToast("Vui lòng chọn tệp hình ảnh hợp lệ.", "error");
      return;
    }
    setUploadingThumbnail(true);
    try {
      const res = await api.media.upload(file, "posts");
      if (res?.url) {
        setImageUrl(res.url);
        showToast("Tải ảnh đại diện thành công!", "success");
      }
    } catch (err: any) {
      showToast(err.message || "Lỗi tải ảnh đại diện.", "error");
    } finally {
      setUploadingThumbnail(false);
    }
  };

  // Slug generator helper
  const generateSlug = (val: string) => {
    const from = "áàảãạăắằẳẵặâấầẩẫậéèẻẽẹêếềểễệíìỉĩịóòỏõọôốồổỗộơớờởỡợúùủũụưứừửữựýỳỷỹỵđ·/_,:;";
    const to   = "aaaaaaaaaaaaaaaaaeeeeeeeeeeeiiiiiooooooooooooooooouuuuuuuuuuuyyyyyd------";
    let slugVal = val.toLowerCase().trim();
    for (let i = 0, l = from.length; i < l; i++) {
      slugVal = slugVal.replace(new RegExp(from.charAt(i), 'g'), to.charAt(i));
    }
    slugVal = slugVal
      .replace(/[^a-z0-9 -]/g, "") // remove invalid chars
      .replace(/\s+/g, "-") // collapse whitespace and replace by -
      .replace(/-+/g, "-"); // collapse dashes
    return slugVal;
  };

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setTitle(val);
    if (!editingId) {
      setSlug(generateSlug(val));
      setMetaTitle(val.substring(0, 60));
    }
  };

  const fetchContents = async () => {
    setLoading(true);
    try {
      const data = await api.contents.getAll();
      setContents(data);
    } catch (err) {
      console.error("Error loading contents", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const data = await api.categories.getAll();
      setCategories(data);
    } catch (err) {
      console.error("Error loading categories", err);
    }
  };

  useEffect(() => {
    fetchContents();
    fetchCategories();
  }, []);


  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      showToast("Vui lòng nhập tiêu đề bài viết.", "error");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        title,
        slug: slug || generateSlug(title),
        body,
        type,
        imageUrl,
        categoryId: categoryId ? categoryId : null,
        sapo,
        authorName,
        source,
        status,
        metaTitle,
        metaDescription,
        metaKeywords
      };

      if (editingId) {
        await api.contents.update(editingId, payload);
        showToast("Cập nhật bài viết thành công!");
      } else {
        await api.contents.create(payload);
        showToast("Tạo bài viết mới thành công!");
      }
      resetForm();
      fetchContents();
      setShowEditorForm(false);
    } catch (err) {
      console.error("Error saving content", err);
      showToast("Lỗi xảy ra khi lưu bài viết.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (content: any) => {
    setEditingId(content.id);
    setTitle(content.title);
    setSlug(content.slug || "");
    setSapo(content.sapo || "");
    setBody(content.body || "");
    setType(content.type);
    setImageUrl(content.imageUrl || "");
    setCategoryId(content.categoryId || "");
    setStatus(content.status || "Published");
    setAuthorName(content.authorName || "");
    setSource(content.source || "");
    setMetaTitle(content.metaTitle || "");
    setMetaDescription(content.metaDescription || "");
    setMetaKeywords(content.metaKeywords || "");
    
    setShowEditorForm(true);
  };

  const confirmDeleteContent = async () => {
    if (!deletingContent) return;
    setDeletingLoading(true);
    try {
      await api.contents.delete(deletingContent.id);
      setDeletingContent(null);
      fetchContents();
    } catch (err) {
      console.error("Error deleting content", err);
    } finally {
      setDeletingLoading(false);
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setTitle("");
    setSlug("");
    setSapo("");
    setBody("");
    setType("Post");
    setImageUrl("");
    setCategoryId("");
    setStatus("Published");
    setAuthorName("");
    setSource("");
    setMetaTitle("");
    setMetaDescription("");
  };

  const handleAddNew = (newType: string = "Post") => {
    resetForm();
    setType(newType);
    setShowEditorForm(true);
  };

  const titleLength = title.length;
  const isTitleSeoOptimal = titleLength >= 50 && titleLength <= 65;

  return (
    <div className={showEditorForm ? "font-sans space-y-6 overflow-y-auto" : "flex-1 flex flex-col min-h-0 overflow-hidden font-sans space-y-6"}>
      {showEditorForm ? (
        <form onSubmit={handleSubmit} className="grid lg:grid-cols-3 gap-8">
          {/* Main Editing Area (Left Columns) */}
          <div className="lg:col-span-2 space-y-6">
            <Card className="border border-stone-200 bg-white shadow-sm">
              <CardHeader className="border-b pb-4">
                <CardTitle className="font-heading text-base text-neutral-800 flex items-center gap-2">
                  <FileEdit className="h-5 w-5 text-primary" />
                  {editingId ? "Chỉnh sửa bài viết" : "Soạn thảo bài viết mới"}
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-6 space-y-5">
                {/* Title */}
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center">
                    <Label htmlFor="title" className="font-medium text-stone-700">Tiêu đề bài viết <span className="text-rose-500">*</span></Label>
                    <span className={`text-xs ${isTitleSeoOptimal ? 'text-green-600 font-semibold' : titleLength > 65 ? 'text-rose-500' : 'text-stone-400'}`}>
                      {titleLength}/65 ký tự {isTitleSeoOptimal && "(Tối ưu SEO)"}
                    </span>
                  </div>
                  <Input
                    id="title"
                    placeholder="Nhập tiêu đề hấp dẫn..."
                    value={title}
                    onChange={handleTitleChange}
                    required
                    className="font-medium text-base h-11"
                  />
                </div>

                {/* Slug */}
                <div className="space-y-1.5">
                  <Label htmlFor="slug" className="font-medium text-stone-700">Đường dẫn tĩnh (Slug)</Label>
                  <div className="flex items-center gap-2">
                    <Input
                      id="slug"
                      placeholder="duong-dan-bai-viet"
                      value={slug}
                      onChange={(e) => setSlug(e.target.value)}
                      required
                      className="text-xs text-stone-600"
                    />
                    <span className="text-xs text-stone-400 whitespace-nowrap">.html</span>
                  </div>
                  <p className="text-[11px] text-stone-400 mt-1">
                    Đường dẫn hiển thị: <strong className="text-emerald-700">{type === "Page" ? `/page/${slug || generateSlug(title) || '...'}` : `/post/${slug || generateSlug(title) || '...'}`}</strong>
                  </p>
                </div>

                {/* Sapo / Tóm tắt */}
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center">
                    <Label htmlFor="sapo" className="font-medium text-stone-700">Đoạn mở đầu / Tóm tắt (Sapo)</Label>
                    <span className={`text-xs ${sapo.length >= 100 && sapo.length <= 160 ? 'text-green-600 font-semibold' : sapo.length > 160 ? 'text-rose-500' : 'text-stone-400'}`}>
                      {sapo.length}/160 ký tự {sapo.length >= 100 && sapo.length <= 160 && "(Tối ưu SEO Meta Description)"}
                    </span>
                  </div>
                  <textarea
                    id="sapo"
                    rows={3}
                    placeholder="Nhập đoạn tóm tắt bài viết (sẽ dùng làm Meta Description nếu không cấu hình riêng)..."
                    value={sapo}
                    onChange={(e) => setSapo(e.target.value)}
                    className="w-full p-3 border border-stone-200 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary font-sans"
                  />
                </div>

                {/* Rich Text Editor */}
                <div className="space-y-1.5">
                  <Label className="font-medium text-stone-700">Nội dung chi tiết bài viết <span className="text-rose-500">*</span></Label>
                  <div className="border border-stone-200 rounded-md p-1 min-h-[350px]">
                    <RichTextEditor
                      value={body}
                      onChange={(val) => setBody(val)}
                      placeholder="Soạn thảo nội dung bài viết ở đây..."
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right Column: Settings & SEO */}
          <div className="space-y-6">
            {/* Publish Settings */}
            <Card className="border border-stone-200 bg-white shadow-sm">
              <CardHeader className="border-b pb-3 bg-stone-50/50">
                <CardTitle className="font-heading text-sm text-neutral-800 flex items-center gap-2">
                  <Settings className="h-4 w-4 text-stone-500" />
                  Cấu hình xuất bản
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 space-y-4">
                {/* Loại nội dung (Post vs Page) */}
                <div className="space-y-1.5">
                  <Label htmlFor="content-type" className="text-xs font-semibold text-stone-700">
                    Loại nội dung <span className="text-rose-500">*</span>
                  </Label>
                  <select
                    id="content-type"
                    value={type}
                    onChange={(e) => setType(e.target.value)}
                    className="w-full p-2 border border-stone-200 rounded-md text-xs bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 font-semibold"
                  >
                    <option value="Post">Bài viết tin tức (Post — Có bình luận & bài viết liên quan)</option>
                    <option value="Page">Trang đơn / Trang tĩnh (Single Page — Thuần nội dung & sidebar)</option>
                  </select>
                </div>

                {/* Chuyên mục */}
                <div className="space-y-1.5">
                  <Label htmlFor="category" className="text-xs font-semibold text-stone-700">Chuyên mục bài viết</Label>
                  <select
                    id="category"
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full p-2 border border-stone-200 rounded-md text-xs bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
                  >
                    <option value="">-- Chọn chuyên mục --</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Trạng thái xuất bản */}
                <div className="space-y-1.5">
                  <Label htmlFor="status" className="text-xs font-semibold text-stone-700">Trạng thái bài viết</Label>
                  <select
                    id="status"
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="w-full p-2 border border-stone-200 rounded-md text-xs bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
                  >
                    <option value="Published">Công khai ngay</option>
                    <option value="Draft">Lưu bản nháp</option>
                  </select>
                </div>

                {/* Bút danh Tác giả */}
                <div className="space-y-1.5">
                  <Label htmlFor="author" className="text-xs font-semibold text-stone-700">Tác giả (Bút danh)</Label>
                  <Input
                    id="author"
                    placeholder="VD: Ban Truyền Thông"
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    className="text-xs"
                  />
                </div>

                {/* Nguồn bài viết */}
                <div className="space-y-1.5">
                  <Label htmlFor="source" className="text-xs font-semibold text-stone-700">Nguồn trích dẫn (nếu có)</Label>
                  <Input
                    id="source"
                    placeholder="VD: Chùa Vạn Đức"
                    value={source}
                    onChange={(e) => setSource(e.target.value)}
                    className="text-xs"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Thumbnail Image */}
            <Card className="border border-stone-200 bg-white shadow-sm">
              <CardHeader className="border-b pb-3 bg-stone-50/50">
                <CardTitle className="font-heading text-sm text-neutral-800 flex items-center gap-2">
                  <ImageIcon className="h-4 w-4 text-stone-500" />
                  Ảnh đại diện (Thumbnail)
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 space-y-3">
                <div className="flex items-center gap-2">
                  <Input
                    placeholder="Dán URL ảnh (https://...)"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    className="text-xs flex-1"
                  />
                  <input
                    type="file"
                    id="thumb-file-input"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleThumbnailUpload(file);
                      e.target.value = "";
                    }}
                  />
                  <label
                    htmlFor="thumb-file-input"
                    className="cursor-pointer inline-flex items-center gap-1 px-3 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-medium rounded-md border border-stone-200 shadow-2xs transition-colors shrink-0"
                    title="Tải ảnh từ máy tính"
                  >
                    {uploadingThumbnail ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <UploadCloud className="h-3.5 w-3.5 text-primary" />}
                    <span className="hidden sm:inline">Tải lên</span>
                  </label>
                </div>

                {imageUrl ? (
                  <div className="relative aspect-video rounded-md overflow-hidden border border-stone-200 bg-stone-50 group">
                    <img src={imageUrl} alt="Preview" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setImageUrl("")}
                      className="absolute top-2 right-2 p-1 bg-black/60 hover:bg-rose-600 text-white rounded-full transition-colors opacity-0 group-hover:opacity-100 shadow-sm"
                      title="Xóa ảnh đại diện"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <label
                    htmlFor="thumb-file-input"
                    onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); }}
                    onDrop={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      const file = e.dataTransfer.files?.[0];
                      if (file) handleThumbnailUpload(file);
                    }}
                    className="aspect-video rounded-md border border-dashed border-stone-300 bg-stone-50 hover:bg-stone-100/80 hover:border-emerald-400 transition-colors flex flex-col items-center justify-center text-stone-400 hover:text-stone-600 text-xs cursor-pointer p-4 text-center"
                  >
                    {uploadingThumbnail ? (
                      <Loader2 className="h-6 w-6 mb-2 animate-spin text-primary" />
                    ) : (
                      <UploadCloud className="h-6 w-6 mb-2 text-stone-400" />
                    )}
                    <span className="font-medium text-stone-600">Bấm hoặc kéo thả ảnh vào đây</span>
                    <span className="text-[11px] text-stone-400 mt-0.5">JPG, PNG, WebP (Tối đa 15MB)</span>
                  </label>
                )}
              </CardContent>
            </Card>

            {/* Advanced SEO Config */}
            <Card className="border border-stone-200 bg-white shadow-sm">
              <CardHeader className="border-b pb-3 bg-stone-50/50">
                <CardTitle className="font-heading text-sm text-neutral-800 flex items-center gap-2">
                  <Globe className="h-4 w-4 text-stone-500" />
                  Cấu hình SEO Nâng Cao
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 space-y-4">
                {/* Meta Title */}
                <div className="space-y-1.5">
                  <div className="flex justify-between">
                    <Label htmlFor="metaTitle" className="text-xs font-semibold text-stone-700">Thẻ Tiêu Đề SEO (Meta Title)</Label>
                    <span className="text-[10px] text-stone-400">{metaTitle.length}/60</span>
                  </div>
                  <Input
                    id="metaTitle"
                    placeholder="Để trống sẽ tự lấy tiêu đề bài viết"
                    value={metaTitle}
                    onChange={(e) => setMetaTitle(e.target.value)}
                    className="text-xs"
                  />
                </div>

                {/* Meta Description */}
                <div className="space-y-1.5">
                  <div className="flex justify-between">
                    <Label htmlFor="metaDesc" className="text-xs font-semibold text-stone-700">Mô Tả SEO (Meta Description)</Label>
                    <span className="text-[10px] text-stone-400">{metaDescription.length}/160</span>
                  </div>
                  <textarea
                    id="metaDesc"
                    rows={2}
                    placeholder="Để trống sẽ tự lấy đoạn Sapo mở đầu"
                    value={metaDescription}
                    onChange={(e) => setMetaDescription(e.target.value)}
                    className="w-full p-2 border border-stone-200 rounded-md text-xs focus:outline-none focus:ring-2 focus:ring-primary/20 font-sans"
                  />
                </div>

                {/* Meta Keywords */}
                <div className="space-y-1.5">
                  <Label htmlFor="metaKeys" className="text-xs font-semibold text-stone-700">Từ Khóa SEO (Meta Keywords)</Label>
                  <Input
                    id="metaKeys"
                    placeholder="phat giau, khoa tu, van duc..."
                    value={metaKeywords}
                    onChange={(e) => setMetaKeywords(e.target.value)}
                    className="text-xs"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Submit & Cancel Buttons */}
            <div className="flex gap-2 pt-2">
              <Button type="submit" className="flex-1 bg-primary hover:bg-primary/95 text-white" disabled={submitting}>
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : editingId ? "Lưu thay đổi" : "Xuất bản bài viết"}
              </Button>
              <Button type="button" variant="outline" onClick={() => setShowEditorForm(false)} className="w-20">
                Quay lại
              </Button>
            </div>
          </div>
        </form>
      ) : (
        <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
          {/* Content List Table - Fixed Thead & Padding */}
          <Card className="border border-stone-200 bg-white flex flex-col flex-1 min-h-0 overflow-hidden shadow-xs rounded-2xl">
            <CardHeader className="shrink-0 px-4 py-3 flex flex-row items-center justify-between bg-stone-50/70 border-b border-stone-200">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-emerald-600" />
                <CardTitle className="text-sm text-stone-900 font-bold">
                  Danh sách bài viết ({contents.length})
                </CardTitle>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Filter Tabs */}
                <div className="flex items-center gap-1 bg-stone-200/60 p-1 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setTypeFilter("ALL")}
                    className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all ${
                      typeFilter === "ALL" ? "bg-white text-stone-850 shadow-xs" : "text-stone-500 hover:text-stone-800"
                    }`}
                  >
                    Tất cả ({contents.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setTypeFilter("Post")}
                    className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all ${
                      typeFilter === "Post" ? "bg-white text-blue-700 shadow-xs" : "text-stone-500 hover:text-stone-800"
                    }`}
                  >
                    Bài viết ({contents.filter((c) => c.type === "Post" || !c.type).length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setTypeFilter("Page")}
                    className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all ${
                      typeFilter === "Page" ? "bg-white text-emerald-700 shadow-xs" : "text-stone-500 hover:text-stone-800"
                    }`}
                  >
                    Trang đơn ({contents.filter((c) => c.type === "Page").length})
                  </button>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={fetchContents}
                  disabled={loading}
                  className="h-9 px-3 text-xs font-bold border-stone-300 text-stone-700 hover:bg-stone-100 rounded-xl flex items-center gap-1.5 shadow-xs"
                >
                  <Loader2 className={`h-3.5 w-3.5 ${loading ? "animate-spin text-emerald-600" : "text-stone-500"}`} />
                  <span className="hidden sm:inline">Tải lại</span>
                </Button>
                {hasPermission("ManageContent", "create") && (
                  <div className="flex items-center gap-1.5">
                    <Button
                      onClick={() => handleAddNew("Post")}
                      className="bg-primary hover:bg-primary/90 text-white font-bold text-xs rounded-xl h-9 px-3 flex items-center gap-1.5 shadow-xs"
                    >
                      <FileText className="h-4 w-4" />
                      <span className="hidden sm:inline">Viết bài mới</span>
                    </Button>
                    <Button
                      onClick={() => handleAddNew("Page")}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl h-9 px-3 flex items-center gap-1.5 shadow-xs"
                    >
                      <Globe className="h-4 w-4" />
                      <span>Tạo trang mới</span>
                    </Button>
                  </div>
                )}
              </div>
            </CardHeader>
            <CardContent className="p-4 flex-1 min-h-0 overflow-hidden">
            {loading ? (
              <div className="py-20 text-center text-stone-400 text-sm animate-pulse flex-1 flex items-center justify-center">
                Đang tải danh sách bài viết...
              </div>
            ) : contents.length === 0 ? (
              <div className="py-20 text-center text-stone-400 text-sm flex-1 flex items-center justify-center">
                Chưa có nội dung nào được đăng tải.
              </div>
            ) : (
              <div className="h-full overflow-y-auto border border-stone-200 rounded-xl relative">
                <Table wrapperClassName="overflow-visible">
                  <TableHeader className="sticky top-0 bg-stone-100/95 z-20 border-b border-stone-200 shadow-xs">
                    <TableRow className="h-10">
                      <TableHead className="text-[11px] font-extrabold text-stone-700 uppercase tracking-wider w-[32%]">Tiêu đề bài viết / trang</TableHead>
                      <TableHead className="text-[11px] font-extrabold text-stone-700 uppercase tracking-wider w-[12%]">Loại</TableHead>
                      <TableHead className="text-[11px] font-extrabold text-stone-700 uppercase tracking-wider w-[18%]">Chuyên mục</TableHead>
                      <TableHead className="text-[11px] font-extrabold text-stone-700 uppercase tracking-wider w-[12%]">Tác giả</TableHead>
                      <TableHead className="text-[11px] font-extrabold text-stone-700 uppercase tracking-wider w-[10%]">Trạng thái</TableHead>
                      <TableHead className="text-[11px] font-extrabold text-stone-700 uppercase tracking-wider w-[12%]">Ngày tạo</TableHead>
                      {hasPermission("ManageContent", "update") && <TableHead className="text-[11px] font-extrabold text-stone-700 uppercase tracking-wider text-right w-28">Thao tác</TableHead>}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {contents
                      .filter((c) => typeFilter === "ALL" || c.type === typeFilter || (typeFilter === "Post" && !c.type))
                      .map((item) => (
                      <TableRow key={item.id} className="hover:bg-emerald-50/40 text-xs transition-colors border-b border-stone-100">
                        <TableCell className="font-bold text-stone-900 text-sm max-w-[250px] truncate">
                          <div className="flex items-center gap-2">
                            {item.imageUrl && (
                              <img src={item.imageUrl} alt="" className="w-8 h-8 rounded-lg object-cover flex-shrink-0" />
                            )}
                            <span className="truncate">{item.title}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-xs font-semibold">
                          {item.type === "Page" ? (
                            <span className="inline-flex px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 text-[10px] font-bold border border-emerald-200">
                              Trang đơn
                            </span>
                          ) : (
                            <span className="inline-flex px-2 py-0.5 rounded-full bg-blue-50 text-blue-800 text-[10px] font-bold border border-blue-200">
                              Bài viết
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="text-xs text-stone-600 font-semibold">
                          {item.category ? (
                            <span className="inline-flex px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 text-[10px] font-bold">
                              {item.category.name}
                            </span>
                          ) : (
                            <span className="text-stone-400">—</span>
                          )}
                        </TableCell>

                        <TableCell className="text-xs text-stone-600 font-medium italic">
                          {item.authorName || item.author?.fullName || "BQT"}
                        </TableCell>
                        <TableCell className="text-xs font-bold">
                          {item.status === "Draft" ? (
                            <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] bg-amber-50 text-amber-700 border border-amber-200">Bản nháp</span>
                          ) : (
                            <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200">Công khai</span>
                          )}
                        </TableCell>
                        <TableCell className="text-xs text-stone-500 font-medium">
                          {new Date(item.createdAt).toLocaleDateString("vi-VN", {
                            year: "numeric",
                            month: "short",
                            day: "numeric"
                          })}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex gap-1 justify-end items-center">
                            {item.slug && (
                              <a
                                href={item.type === "Page" ? `/page/${item.slug}` : `/post/${item.slug}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="h-7 w-7 inline-flex items-center justify-center text-stone-500 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg border border-stone-200 transition-colors"
                                title="Xem trang trực tiếp"
                              >
                                <Globe className="h-3.5 w-3.5" />
                              </a>
                            )}
                            {hasPermission("ManageContent", "update") && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleEdit(item)}
                                className="h-7 px-2.5 bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100 rounded-lg text-xs font-bold"
                              >
                                <Edit2 className="h-3 w-3 mr-1" /> Sửa
                              </Button>
                            )}
                            {hasPermission("ManageContent", "delete") && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setDeletingContent(item)}
                                className="h-7 px-2.5 bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100 rounded-lg text-xs font-bold"
                              >
                                <Trash2 className="h-3 w-3 mr-1" /> Xóa
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
      )}

      {/* Confirm Delete Modal */}
      <ConfirmModal
        isOpen={!!deletingContent}
        onClose={() => setDeletingContent(null)}
        onConfirm={confirmDeleteContent}
        loading={deletingLoading}
        title="Xác nhận xóa bài viết"
        description="Bạn có chắc chắn muốn xóa bài viết này? Hành động này không thể hoàn tác."
        itemName={deletingContent?.title}
      />

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
};
