import React, { useEffect, useState } from "react";
import { api } from "@/services/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Folder, Trash2, Edit2, Loader2, Plus } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { ConfirmModal } from "@/components/ui/ConfirmModal";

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

  // Confirm delete modal state
  const [deletingCategory, setDeletingCategory] = useState<any | null>(null);
  const [deletingLoading, setDeletingLoading] = useState(false);

  const generateSlug = (val: string) => {
    const from = "áàảãạăắằẳẵặâấầẩẫậéèẻẽẹêếềểễệíìỉĩịóòỏõọôốồổỗộơớờởỡợúùủũụưứừửữựýỳỷỹỵđ·/_,:;";
    const to   = "aaaaaaaaaaaaaaaaaeeeeeeeeeeeiiiiiooooooooooooooooouuuuuuuuuuuyyyyyd------";
    let slugVal = val.toLowerCase().trim();
    for (let i = 0, l = from.length; i < l; i++) {
      slugVal = slugVal.replace(new RegExp(from.charAt(i), 'g'), to.charAt(i));
    }
    slugVal = slugVal
      .replace(/[^a-z0-9 -]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-");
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

  const confirmDelete = async () => {
    if (!deletingCategory) return;
    setDeletingLoading(true);
    try {
      await api.categories.delete(deletingCategory.id);
      setDeletingCategory(null);
      fetchCategories();
    } catch (err) {
      console.error("Error deleting category", err);
    } finally {
      setDeletingLoading(false);
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setName("");
    setSlug("");
    setDescription("");
    setDisplayOrder(0);
  };

  const canCreate = hasPermission("ManageCategories", "create");
  const canUpdate = hasPermission("ManageCategories", "update");
  const canManage = canCreate || canUpdate;

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden font-sans">
      <div className={`flex-1 min-h-0 overflow-hidden ${canManage ? "grid grid-cols-1 lg:grid-cols-3 gap-5" : "grid grid-cols-1"}`}>
        {/* Category Form */}
        {canManage && (
          <Card className="border border-stone-200 bg-white shadow-sm rounded-2xl h-fit">
            <CardHeader className="pb-3 border-b border-stone-100">
              <CardTitle className="font-heading text-base font-bold text-stone-900 flex items-center gap-2">
                <Folder className="h-4 w-4 text-emerald-600" />
                {editingId ? "Cập Nhật Danh Mục" : "Thêm Danh Mục Mới"}
              </CardTitle>
              <CardDescription className="text-xs">
                Tạo danh mục để gom nhóm bài viết khoa học.
              </CardDescription>
            </CardHeader>
            <form onSubmit={handleSubmit}>
              <CardContent className="space-y-4 pt-4">
                <div className="space-y-1.5">
                  <Label htmlFor="cat-name" className="text-xs font-bold text-stone-700">Tên danh mục <span className="text-rose-500">*</span></Label>
                  <Input
                    id="cat-name"
                    placeholder="Ví dụ: Lịch Tu Học"
                    value={name}
                    onChange={handleNameChange}
                    required
                    className="text-xs h-10 rounded-xl border-stone-300 font-semibold"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="cat-slug" className="text-xs font-bold text-stone-700">Slug (Chuẩn SEO)</Label>
                  <Input
                    id="cat-slug"
                    placeholder="lich-tu-hoc"
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    required
                    className="text-xs h-10 rounded-xl border-stone-300"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="cat-desc" className="text-xs font-bold text-stone-700">Mô tả ngắn</Label>
                  <textarea
                    id="cat-desc"
                    rows={3}
                    placeholder="Mô tả tóm tắt về danh mục..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full p-3 border border-stone-300 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="cat-order" className="text-xs font-bold text-stone-700">Thứ tự hiển thị</Label>
                  <Input
                    id="cat-order"
                    type="number"
                    value={displayOrder}
                    onChange={(e) => setDisplayOrder(parseInt(e.target.value) || 0)}
                    className="text-xs h-10 rounded-xl border-stone-300 font-semibold"
                  />
                </div>

                <div className="pt-2 flex gap-2">
                  <Button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 h-10 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-sm flex items-center justify-center gap-1.5"
                  >
                    {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : editingId ? <Edit2 className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                    <span>{editingId ? "Cập Nhật" : "Thêm Danh Mục"}</span>
                  </Button>

                  {editingId && (
                    <Button type="button" variant="outline" onClick={resetForm} className="h-10 text-xs font-bold border-stone-300 rounded-xl">
                      Hủy
                    </Button>
                  )}
                </div>
              </CardContent>
            </form>
          </Card>
        )}

        {/* Category Table - Fixed Thead & Padding */}
        <Card className={`border border-stone-200 bg-white shadow-md rounded-2xl flex flex-col min-h-0 overflow-hidden ${canManage ? "lg:col-span-2" : "col-span-1"}`}>
          <CardHeader className="bg-stone-50/70 border-b border-stone-200 p-4 shrink-0">
            <CardTitle className="text-base font-bold text-stone-900 flex items-center justify-between">
              <span>Danh Sách Danh Mục ({categories.length})</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 flex-1 min-h-0 overflow-hidden">
            {loading ? (
              <div className="p-12 text-center text-stone-400 text-xs">
                <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2 text-emerald-600" /> Đang tải danh sách danh mục...
              </div>
            ) : categories.length === 0 ? (
              <div className="p-12 text-center text-stone-400 text-xs">Chưa có danh mục nào được khởi tạo.</div>
            ) : (
              <div className="h-full overflow-y-auto border border-stone-200 rounded-xl relative">
                <Table>
                  <TableHeader className="sticky top-0 bg-stone-100/95 z-20 border-b border-stone-200 shadow-xs">
                    <TableRow className="h-10">
                      <TableHead className="text-[11px] font-extrabold text-stone-700 uppercase tracking-wider">Tên danh mục</TableHead>
                      <TableHead className="text-[11px] font-extrabold text-stone-700 uppercase tracking-wider">Slug</TableHead>
                      <TableHead className="text-[11px] font-extrabold text-stone-700 uppercase tracking-wider">Mô tả</TableHead>
                      <TableHead className="text-[11px] font-extrabold text-stone-700 uppercase tracking-wider text-center w-20">Thứ tự</TableHead>
                      {canManage && <TableHead className="text-[11px] font-extrabold text-stone-700 uppercase tracking-wider text-right w-24">Thao tác</TableHead>}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {categories.map((item) => (
                      <TableRow key={item.id} className="hover:bg-emerald-50/40 text-xs transition-colors border-b border-stone-100">
                        <TableCell className="font-bold text-stone-900">{item.name}</TableCell>
                        <TableCell className="text-stone-500 text-[11px]">{item.slug}</TableCell>
                        <TableCell className="text-stone-600 max-w-[200px] truncate">{item.description || "—"}</TableCell>
                        <TableCell className="text-center font-bold text-stone-700">{item.displayOrder}</TableCell>
                        {canManage && (
                          <TableCell className="text-right">
                            <div className="flex gap-1 justify-end">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleEdit(item)}
                                className="h-7 px-2 bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100 rounded-lg text-xs font-bold"
                              >
                                <Edit2 className="h-3 w-3 mr-1" /> Sửa
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setDeletingCategory(item)}
                                className="h-7 px-2 bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100 rounded-lg text-xs font-bold"
                              >
                                <Trash2 className="h-3 w-3 mr-1" /> Xóa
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

      {/* Confirm Delete Modal */}
      <ConfirmModal
        isOpen={!!deletingCategory}
        onClose={() => setDeletingCategory(null)}
        onConfirm={confirmDelete}
        loading={deletingLoading}
        title="Xác nhận xóa danh mục"
        description="Bạn có chắc chắn muốn xóa danh mục này? Các bài viết liên quan sẽ chuyển về trạng thái không thuộc danh mục nào."
        itemName={deletingCategory?.name}
      />
    </div>
  );
};
