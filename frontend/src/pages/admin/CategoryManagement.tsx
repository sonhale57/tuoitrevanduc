import React, { useEffect, useState } from "react";
import { api } from "@/services/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Folder, Trash2, Edit2, Loader2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export const CategoryManagement: React.FC = () => {
  const { hasPermission } = useAuth();
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Form fields
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [displayOrder, setDisplayOrder] = useState<number>(0);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Helper function to generate slug from Vietnamese text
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

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setName(val);
    if (!editingId) {
      setSlug(generateSlug(val));
    }
  };

  const fetchCategories = async () => {
    setLoading(true);
    try {
      const data = await api.categories.getAll();
      setCategories(data);
    } catch (err) {
      console.error("Error loading categories", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setSubmitting(true);
    try {
      const payload = { name, slug: slug || generateSlug(name), description, displayOrder };
      if (editingId) {
        await api.categories.update(editingId, payload);
      } else {
        await api.categories.create(payload);
      }
      resetForm();
      fetchCategories();
    } catch (err) {
      console.error("Error saving category", err);
      alert("Đã xảy ra lỗi khi lưu danh mục.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (category: any) => {
    setEditingId(category.id);
    setName(category.name);
    setSlug(category.slug);
    setDescription(category.description || "");
    setDisplayOrder(category.displayOrder);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Bạn có chắc muốn xóa danh mục này? Các bài viết thuộc danh mục này sẽ chuyển sang không có danh mục.")) return;
    try {
      await api.categories.delete(id);
      fetchCategories();
    } catch (err) {
      console.error("Error deleting category", err);
      alert("Lỗi khi xóa danh mục.");
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setName("");
    setSlug("");
    setDescription("");
    setDisplayOrder(0);
  };

  const canManage = hasPermission("ManageContent", "create") || hasPermission("ManageContent", "update");

  return (
    <div className="h-[calc(100vh-112px)] flex flex-col font-sans overflow-hidden p-6">
      <div className={canManage ? "flex flex-col lg:grid lg:grid-cols-3 gap-6 flex-1 min-h-0" : "flex flex-1 min-h-0 flex flex-col"}>
        {/* Category Form */}
        {canManage && (
          <Card className={`border border-stone-200 bg-white flex flex-col justify-between overflow-hidden shadow-sm ${editingId ? "ring-2 ring-inset ring-primary shadow-md" : ""}`} style={{ height: "fit-content" }}>
            <CardHeader className="shrink-0 pb-4">
              <CardTitle className="font-heading text-base text-neutral-800 flex items-center gap-1.5">
                <Folder className="h-5 w-5 text-primary" />
                {editingId ? "Cập Nhật Danh Mục" : "Thêm Danh Mục Mới"}
              </CardTitle>
              <CardDescription className="text-xs">
                Tạo danh mục để phân loại bài viết tu học, tin tức Phật giáo.
              </CardDescription>
            </CardHeader>
            <form onSubmit={handleSubmit} className="flex-1 flex flex-col justify-between overflow-hidden">
              <CardContent className="space-y-4 overflow-y-auto pb-4">
                <div className="space-y-1.5">
                  <Label htmlFor="cat-name">Tên danh mục</Label>
                  <Input
                    id="cat-name"
                    placeholder="Ví dụ: Lịch Tu Học"
                    value={name}
                    onChange={handleNameChange}
                    required
                    className="text-sm h-10"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="cat-slug">Slug (Đường dẫn chuẩn SEO)</Label>
                  <Input
                    id="cat-slug"
                    placeholder="lich-tu-hoc"
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    required
                    className="text-sm h-10"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="cat-desc">Mô tả ngắn</Label>
                  <textarea
                    id="cat-desc"
                    rows={3}
                    placeholder="Mô tả tóm tắt về danh mục này..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full p-3 border border-stone-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="cat-order">Thứ tự hiển thị</Label>
                  <Input
                    id="cat-order"
                    type="number"
                    placeholder="0"
                    value={displayOrder}
                    onChange={(e) => setDisplayOrder(parseInt(e.target.value) || 0)}
                    className="text-sm h-10"
                  />
                </div>
              </CardContent>
              <CardContent className="pt-4 border-t shrink-0 flex gap-2">
                <Button type="submit" className="flex-1 bg-primary hover:bg-primary/95 text-white" disabled={submitting}>
                  {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : editingId ? "Cập nhật" : "Thêm mới"}
                </Button>
                {editingId && (
                  <Button type="button" variant="outline" onClick={resetForm}>
                    Hủy
                  </Button>
                )}
              </CardContent>
            </form>
          </Card>
        )}

        {/* Category List Table */}
        <Card className={`border border-stone-200 bg-white flex flex-col flex-1 lg:h-full min-h-0 overflow-hidden shadow-sm ${canManage ? "lg:col-span-2" : "col-span-3"}`}>
          <CardHeader className="shrink-0 pb-4">
            <CardTitle className="font-heading text-base text-neutral-800">Danh Sách Danh Mục</CardTitle>
            <CardDescription className="text-xs">Quản lý và hiển thị danh mục bài đăng trên trang chủ</CardDescription>
          </CardHeader>
          <CardContent className="flex-1 overflow-hidden p-0 px-4 flex flex-col">
            {loading ? (
              <div className="py-20 text-center text-stone-400 text-sm animate-pulse flex-1 flex items-center justify-center">
                Đang tải danh sách danh mục...
              </div>
            ) : categories.length === 0 ? (
              <div className="py-20 text-center text-stone-400 text-sm flex-1 flex items-center justify-center">
                Chưa có danh mục nào.
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto border border-stone-100 relative mb-4">
                <Table wrapperClassName="overflow-visible">
                  <TableHeader className="sticky top-0 bg-primary z-10 shadow-[inset_0_-1px_0_rgba(0,0,0,0.05)]">
                    <TableRow>
                      <TableHead className="font-semibold text-white">Tên danh mục</TableHead>
                      <TableHead className="font-semibold text-white">Slug</TableHead>
                      <TableHead className="font-semibold text-white">Mô tả</TableHead>
                      <TableHead className="text-center font-semibold text-white w-24">Thứ tự</TableHead>
                      {canManage && <TableHead className="text-right font-semibold text-white w-24">Thao tác</TableHead>}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {categories.map((item) => (
                      <TableRow key={item.id}>
                        <TableCell className="font-medium text-stone-850 text-sm">
                          {item.name}
                        </TableCell>
                        <TableCell className="text-xs text-stone-500 font-mono">
                          {item.slug}
                        </TableCell>
                        <TableCell className="text-xs text-stone-500 max-w-[200px] truncate">
                          {item.description || "—"}
                        </TableCell>
                        <TableCell className="text-center text-sm text-stone-600">
                          {item.displayOrder}
                        </TableCell>
                        {canManage && (
                          <TableCell className="text-right">
                            <div className="flex gap-0 justify-end">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleEdit(item)}
                                className="p-1 text-stone-500 hover:text-primary hover:bg-primary/5 h-8 w-8"
                              >
                                <Edit2 className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleDelete(item.id)}
                                className="p-1 text-rose-600 hover:text-rose-700 hover:bg-rose-50 h-8 w-8"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </TableCell>
                        )}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
