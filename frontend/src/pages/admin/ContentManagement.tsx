import React, { useEffect, useState } from "react";
import { api } from "@/services/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FileText, Trash2, Edit2, Loader2, Image as ImageIcon, Upload, CheckCircle2, Globe, AlertCircle, FileEdit, Settings } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { RichTextEditor } from "@/components/RichTextEditor";

export const ContentManagement: React.FC = () => {
  const { hasPermission } = useAuth();
  const [contents, setContents] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [mediaList, setMediaList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMedia, setLoadingMedia] = useState(false);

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
  const [thumbnailMode, setThumbnailMode] = useState<"upload" | "library" | "url">("upload");
  const [uploadingImage, setUploadingImage] = useState(false);
  const [showEditorForm, setShowEditorForm] = useState(false);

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

  const fetchMediaList = async () => {
    setLoadingMedia(true);
    try {
      const data = await api.media.getAll();
      setMediaList(data);
    } catch (err) {
      console.error("Error loading media", err);
    } finally {
      setLoadingMedia(false);
    }
  };

  useEffect(() => {
    fetchContents();
    fetchCategories();
  }, []);

  useEffect(() => {
    if (thumbnailMode === "library") {
      fetchMediaList();
    }
  }, [thumbnailMode]);

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingImage(true);
    try {
      const res = await api.media.upload(file);
      setImageUrl(res.url);
    } catch (err) {
      console.error("Error uploading file", err);
      alert("Lỗi tải lên hình ảnh!");
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      alert("Vui lòng nhập tiêu đề bài viết.");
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
      } else {
        await api.contents.create(payload);
      }
      resetForm();
      fetchContents();
      setShowEditorForm(false);
    } catch (err) {
      console.error("Error saving content", err);
      alert("Lỗi xảy ra khi lưu bài viết.");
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

  const handleDelete = async (id: string) => {
    if (!window.confirm("Bạn có chắc muốn xóa bài viết này? Hành động này không thể hoàn tác.")) return;
    try {
      await api.contents.delete(id);
      fetchContents();
    } catch (err) {
      console.error("Error deleting content", err);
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
    setMetaKeywords("");
  };

  const handleAddNew = () => {
    resetForm();
    setShowEditorForm(true);
  };

  const titleLength = title.length;
  const isTitleSeoOptimal = titleLength >= 50 && titleLength <= 65;

  return (
    <div className={showEditorForm ? "font-sans p-6 space-y-6" : "h-[calc(100vh-112px)] flex flex-col font-sans overflow-hidden p-6"}>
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
                      {titleLength} ký tự (Khuyên dùng: 50-65 ký tự)
                    </span>
                  </div>
                  <Input
                    id="title"
                    placeholder="Nhập tiêu đề chính bài viết..."
                    value={title}
                    onChange={handleTitleChange}
                    maxLength={100}
                    required
                    className={`h-11 text-base font-semibold ${isTitleSeoOptimal ? 'border-green-300 focus:ring-green-100' : ''}`}
                  />
                  {titleLength > 0 && !isTitleSeoOptimal && (
                    <p className="text-[10px] text-stone-400 flex items-center gap-1">
                      <AlertCircle className="h-3 w-3 text-stone-500" />
                      {titleLength < 50 ? "Tiêu đề hơi ngắn, nên bổ sung thêm từ khóa để tối ưu SEO." : "Tiêu đề hơi dài, có thể bị ẩn bớt trên trang kết quả tìm kiếm Google."}
                    </p>
                  )}
                </div>

                {/* Slug (SEO URL) */}
                <div className="space-y-1.5">
                  <Label htmlFor="slug" className="font-medium text-stone-700">Đường dẫn tĩnh (Slug chuẩn SEO)</Label>
                  <div className="flex items-center">
                    <span className="bg-stone-50 border border-r-0 border-stone-200 px-3 py-2 text-xs text-stone-400 rounded-l-lg select-none h-10 flex items-center">
                      /post/
                    </span>
                    <Input
                      id="slug"
                      placeholder="tieu-de-bai-viet-seo"
                      value={slug}
                      onChange={(e) => setSlug(generateSlug(e.target.value))}
                      required
                      className="rounded-l-none text-xs h-10 font-mono"
                    />
                  </div>
                </div>

                {/* Sapo / Lead Summary */}
                <div className="space-y-1.5">
                  <Label htmlFor="sapo" className="font-medium text-stone-700">Tóm tắt bài viết (Sapo - Chuẩn Báo Chí)</Label>
                  <textarea
                    id="sapo"
                    rows={3}
                    placeholder="Nhập đoạn dẫn dắt tóm tắt bài viết (Sapo), in đậm nổi bật ở đầu trang..."
                    value={sapo}
                    onChange={(e) => setSapo(e.target.value)}
                    className="w-full p-3 border border-stone-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-stone-750 font-medium"
                  />
                </div>

                {/* Rich Text Editor */}
                <div className="space-y-1.5">
                  <Label className="font-medium text-stone-700">Nội dung chi tiết <span className="text-rose-500">*</span></Label>
                  <RichTextEditor
                    value={body}
                    onChange={setBody}
                    placeholder="Soạn thảo nội dung chính của bài báo Phật giáo..."
                  />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar Area (Right Column) */}
          <div className="space-y-6">
            {/* Metadata & Publishing */}
            <Card className="border border-stone-200 bg-white shadow-sm">
              <CardHeader className="pb-3 border-b">
                <CardTitle className="text-sm font-heading flex items-center gap-1.5 text-stone-850">
                  <Settings className="h-4 w-4 text-primary" />
                  Xuất bản & Phân loại
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 space-y-4">


                {/* Category Selection */}
                <div className="space-y-1.5">
                  <Label htmlFor="category" className="text-xs font-semibold text-stone-600">Danh mục chuyên mục</Label>
                  <select
                    id="category"
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full h-10 px-3 border border-stone-200 rounded-lg text-xs bg-white focus:outline-none focus:border-primary text-stone-700"
                  >
                    <option value="">-- Chưa chọn danh mục --</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Publishing Status */}
                <div className="space-y-1.5">
                  <Label htmlFor="status" className="text-xs font-semibold text-stone-600">Trạng thái bài đăng</Label>
                  <select
                    id="status"
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="w-full h-10 px-3 border border-stone-200 rounded-lg text-xs bg-white focus:outline-none focus:border-primary text-stone-700"
                  >
                    <option value="Published">Công khai (Published)</option>
                    <option value="Draft">Bản nháp (Draft)</option>
                  </select>
                </div>

                {/* Journalism Author & Source */}
                <div className="space-y-3 pt-2 border-t border-stone-150">
                  <div className="space-y-1.5">
                    <Label htmlFor="authorName" className="text-xs font-semibold text-stone-600">Tác giả / Bút danh</Label>
                    <Input
                      id="authorName"
                      placeholder="Ví dụ: Ban Biên Tập"
                      value={authorName}
                      onChange={(e) => setAuthorName(e.target.value)}
                      className="h-9 text-xs"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="source" className="text-xs font-semibold text-stone-600">Nguồn bài viết</Label>
                    <Input
                      id="source"
                      placeholder="Ví dụ: Chùa Vạn Đức / Sưu tầm"
                      value={source}
                      onChange={(e) => setSource(e.target.value)}
                      className="h-9 text-xs"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Thumbnail Selection */}
            <Card className="border border-stone-200 bg-white shadow-sm">
              <CardHeader className="pb-3 border-b">
                <CardTitle className="text-sm font-heading flex items-center gap-1.5 text-stone-850">
                  <ImageIcon className="h-4 w-4 text-primary" />
                  Ảnh đại diện (Thumbnail)
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 space-y-4">
                {/* Thumbnail Modes Tabs */}
                <div className="grid grid-cols-3 gap-1 bg-stone-100 p-1 rounded-lg text-center">
                  <button
                    type="button"
                    onClick={() => setThumbnailMode("upload")}
                    className={`py-1.5 text-[10px] font-semibold rounded-md transition-all ${thumbnailMode === "upload" ? "bg-white shadow-sm text-primary" : "text-stone-600 hover:text-stone-800"}`}
                  >
                    Tải lên
                  </button>
                  <button
                    type="button"
                    onClick={() => setThumbnailMode("library")}
                    className={`py-1.5 text-[10px] font-semibold rounded-md transition-all ${thumbnailMode === "library" ? "bg-white shadow-sm text-primary" : "text-stone-600 hover:text-stone-800"}`}
                  >
                    Thư viện ảnh
                  </button>
                  <button
                    type="button"
                    onClick={() => setThumbnailMode("url")}
                    className={`py-1.5 text-[10px] font-semibold rounded-md transition-all ${thumbnailMode === "url" ? "bg-white shadow-sm text-primary" : "text-stone-600 hover:text-stone-800"}`}
                  >
                    Link ảnh URL
                  </button>
                </div>

                {/* Content based on Tab */}
                {thumbnailMode === "upload" && (
                  <div className="space-y-2">
                    <Label htmlFor="upload-thumbnail" className="flex flex-col items-center justify-center border-2 border-dashed border-stone-200 rounded-lg p-4 cursor-pointer hover:bg-stone-50 transition-colors min-h-[90px]">
                      {uploadingImage ? (
                        <Loader2 className="h-5 w-5 animate-spin text-stone-400" />
                      ) : (
                        <>
                          <Upload className="h-5 w-5 text-stone-400 mb-1" />
                          <span className="text-[10px] text-stone-500 font-medium">Chọn tệp hình ảnh (.jpg, .png)</span>
                        </>
                      )}
                      <input
                        id="upload-thumbnail"
                        type="file"
                        accept="image/*"
                        onChange={handleUploadFile}
                        className="hidden"
                        disabled={uploadingImage}
                      />
                    </Label>
                  </div>
                )}

                {thumbnailMode === "library" && (
                  <div className="space-y-2">
                    <div className="max-h-[140px] overflow-y-auto border border-stone-100 rounded-lg p-2 bg-stone-50">
                      {loadingMedia ? (
                        <div className="py-8 text-center text-[10px] text-stone-400">Đang tải thư viện...</div>
                      ) : mediaList.length === 0 ? (
                        <div className="py-8 text-center text-[10px] text-stone-400">Không có ảnh nào trong thư viện.</div>
                      ) : (
                        <div className="grid grid-cols-3 gap-1.5">
                          {mediaList.map((m, idx) => (
                            <div
                              key={idx}
                              onClick={() => setImageUrl(m.url)}
                              className={`aspect-video border rounded overflow-hidden cursor-pointer relative group transition-all ${imageUrl === m.url ? 'border-primary ring-2 ring-primary/10' : 'border-stone-200 hover:border-stone-400'}`}
                            >
                              <img src={m.url} alt={m.fileName} className="w-full h-full object-cover" />
                              {imageUrl === m.url && (
                                <div className="absolute inset-0 bg-primary/20 flex items-center justify-center">
                                  <CheckCircle2 className="h-4 w-4 text-white" />
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {thumbnailMode === "url" && (
                  <div className="space-y-1.5">
                    <Label htmlFor="image-link" className="text-xs font-semibold text-stone-600">Địa chỉ URL ảnh</Label>
                    <Input
                      id="image-link"
                      placeholder="https://example.com/image.jpg"
                      value={imageUrl}
                      onChange={(e) => setImageUrl(e.target.value)}
                      className="h-9 text-xs"
                    />
                  </div>
                )}

                {/* Display Current Image Preview */}
                {imageUrl && (
                  <div className="border border-stone-200 rounded-lg p-2 bg-stone-50 space-y-2 relative group">
                    <img src={imageUrl} alt="Thumbnail Preview" className="w-full h-24 object-cover rounded" />
                    <div className="flex justify-between items-center text-[9px] text-stone-500">
                      <span className="truncate max-w-[150px]">{imageUrl}</span>
                      <button
                        type="button"
                        onClick={() => setImageUrl("")}
                        className="text-rose-500 hover:underline font-semibold"
                      >
                        Xóa ảnh
                      </button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* SEO Configurations */}
            <Card className="border border-stone-200 bg-white shadow-sm">
              <CardHeader className="pb-3 border-b">
                <CardTitle className="text-sm font-heading flex items-center gap-1.5 text-stone-850">
                  <Globe className="h-4 w-4 text-primary" />
                  Cấu hình SEO Google
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="metaTitle" className="text-xs font-semibold text-stone-600">Thẻ tiêu đề SEO (Meta Title)</Label>
                  <Input
                    id="metaTitle"
                    placeholder="Mặc định theo tiêu đề bài viết..."
                    value={metaTitle}
                    onChange={(e) => setMetaTitle(e.target.value)}
                    maxLength={80}
                    className="h-9 text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="metaDesc" className="text-xs font-semibold text-stone-600">Thẻ mô tả SEO (Meta Description)</Label>
                  <textarea
                    id="metaDesc"
                    rows={3}
                    placeholder="Tóm tắt nội dung để hiển thị trên công cụ tìm kiếm (150-160 ký tự)..."
                    value={metaDescription}
                    onChange={(e) => setMetaDescription(e.target.value)}
                    maxLength={200}
                    className="w-full p-2 border border-stone-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-primary/20 focus:border-primary text-stone-700"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="metaKeywords" className="text-xs font-semibold text-stone-600">Từ khóa SEO (Meta Keywords)</Label>
                  <Input
                    id="metaKeywords"
                    placeholder="tu hoc, chua van duc, phat phap..."
                    value={metaKeywords}
                    onChange={(e) => setMetaKeywords(e.target.value)}
                    className="h-9 text-xs"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Submit & Cancel Buttons */}
            <div className="flex gap-2">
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
        /* Content List Table */
        <Card className="border border-stone-200 bg-white flex flex-col flex-1 min-h-0 overflow-hidden shadow-sm">
          <CardHeader className="shrink-0 pb-4 flex flex-row items-center justify-between">
            <div>
              <CardTitle className="font-heading text-base text-neutral-800">Quản Lý Bài Viết & Nội Dung</CardTitle>
              <CardDescription className="text-xs">Soạn thảo bài viết chuẩn dạng báo chí, hỗ trợ cấu hình SEO nâng cao.</CardDescription>
            </div>
            {hasPermission("ManageContent", "create") && (
              <Button onClick={handleAddNew} className="bg-primary hover:bg-primary/95 text-white flex items-center gap-1">
                <FileText className="h-4 w-4" />
                Viết bài mới
              </Button>
            )}
          </CardHeader>
          <CardContent className="flex-1 overflow-hidden p-0 px-4 flex flex-col">
            {loading ? (
              <div className="py-20 text-center text-stone-400 text-sm animate-pulse flex-1 flex items-center justify-center">
                Đang tải danh sách bài viết...
              </div>
            ) : contents.length === 0 ? (
              <div className="py-20 text-center text-stone-400 text-sm flex-1 flex items-center justify-center">
                Chưa có nội dung nào được đăng tải.
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto border border-stone-100 relative mb-4">
                <Table wrapperClassName="overflow-visible">
                  <TableHeader className="sticky top-0 bg-primary z-10 shadow-[inset_0_-1px_0_rgba(0,0,0,0.05)]">
                    <TableRow>
                      <TableHead className="font-semibold text-white w-[35%]">Tiêu đề bài viết</TableHead>
                      <TableHead className="font-semibold text-white w-[20%]">Chuyên mục</TableHead>
                      <TableHead className="font-semibold text-white w-[15%]">Tác giả (Bút danh)</TableHead>
                      <TableHead className="font-semibold text-white w-[10%]">Trạng thái</TableHead>
                      <TableHead className="font-semibold text-white w-[13%]">Ngày tạo</TableHead>
                      {hasPermission("ManageContent", "update") && <TableHead className="text-right font-semibold text-white w-[7%]">Thao tác</TableHead>}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {contents.map((item) => (
                      <TableRow key={item.id}>
                        <TableCell className="font-medium text-stone-850 text-sm max-w-[250px] truncate">
                          <div className="flex items-center gap-2">
                            {item.imageUrl && (
                              <img src={item.imageUrl} alt="" className="w-8 h-8 rounded object-cover flex-shrink-0" />
                            )}
                            <span className="truncate">{item.title}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-xs text-stone-600 font-semibold">
                          {item.category ? (
                            <span className="inline-flex px-2 py-0.5 rounded bg-primary/5 text-primary text-[10px]">
                              {item.category.name}
                            </span>
                          ) : (
                            <span className="text-stone-400">—</span>
                          )}
                        </TableCell>

                        <TableCell className="text-xs text-stone-600 italic">
                          {item.authorName || item.author?.fullName || "BQT"}
                        </TableCell>
                        <TableCell className="text-xs">
                          {item.status === "Draft" ? (
                            <span className="inline-flex px-2 py-0.5 rounded-full text-[9px] bg-amber-50 text-amber-600 border border-amber-200">Bản nháp</span>
                          ) : (
                            <span className="inline-flex px-2 py-0.5 rounded-full text-[9px] bg-green-50 text-green-600 border border-green-200">Công khai</span>
                          )}
                        </TableCell>
                        <TableCell className="text-xs text-stone-400">
                          {new Date(item.createdAt).toLocaleDateString("vi-VN", {
                            year: "numeric",
                            month: "short",
                            day: "numeric"
                          })}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex gap-0 justify-end">
                            {hasPermission("ManageContent", "update") && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleEdit(item)}
                                className="p-1 text-stone-500 hover:text-primary hover:bg-primary/5 h-8 w-8"
                              >
                                <Edit2 className="h-3.5 w-3.5" />
                              </Button>
                            )}
                            {hasPermission("ManageContent", "delete") && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleDelete(item.id)}
                                className="p-1 text-rose-600 hover:text-rose-700 hover:bg-rose-50 h-8 w-8"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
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
      )}
    </div>
  );
};
