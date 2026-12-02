import React, { useEffect, useState } from "react";
import { api } from "@/services/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DataTable, type DataTableColumn } from "@/components/admin/DataTable";
import { RowActionMenu } from "@/components/admin/RowActionMenu";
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
          <Card className="border border-stone-200 bg-white shadow-sm rounded-lg h-fit">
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
                    className="text-xs h-10 rounded-lg border-stone-300 font-semibold"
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
                    className="text-xs h-10 rounded-lg border-stone-300"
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
                    className="w-full p-3 border border-stone-300 rounded-lg text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="cat-order" className="text-xs font-bold text-stone-700">Thứ tự hiển thị</Label>
                  <Input
                    id="cat-order"
                    type="number"
                    value={displayOrder}
                    onChange={(e) => setDisplayOrder(parseInt(e.target.value) || 0)}
                    className="text-xs h-10 rounded-lg border-stone-300 font-semibold"
                  />
                </div>

                <div className="pt-2 flex gap-2">
                  <Button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 h-10 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg shadow-sm flex items-center justify-center gap-1.5"
                  >
                    {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : editingId ? <Edit2 className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                    <span>{editingId ? "Cập Nhật" : "Thêm Danh Mục"}</span>
                  </Button>

                  {editingId && (
                    <Button type="button" variant="outline" onClick={resetForm} className="h-10 text-xs font-bold border-stone-300 rounded-lg">
                      Hủy
                    </Button>
                  )}
                </div>
              </CardContent>
            </form>
          </Card>
        )}

        {/* Category Table - Fixed Thead & Padding */}
        <Card className={`border border-stone-200 bg-white shadow-md rounded-lg flex flex-col min-h-0 overflow-hidden ${canManage ? "lg:col-span-2" : "col-span-1"}`}>
          <CardHeader className="bg-stone-50/70 border-b border-stone-200 p-4 shrink-0">
            <CardTitle className="text-base font-bold text-stone-900 flex items-center justify-between">
              <span>Danh Sách Danh Mục ({categories.length})</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 flex-1 min-h-0 flex flex-col overflow-hidden">
            <DataTable
              data={categories}
              loading={loading}
              loadingMessage="Đang tải danh sách danh mục..."
              emptyMessage="Chưa có danh mục nào được khởi tạo."
              rowKey={(item) => item.id}
              columns={[
                {
                  key: "name",
                  header: "Tên danh mục",
                  cellClassName: "font-bold text-stone-900",
                  render: (item) => item.name,
                },
                {
                  key: "slug",
                  header: "Slug",
                  cellClassName: "text-stone-500 text-[11px]",
                  render: (item) => item.slug,
                },
                {
                  key: "description",
                  header: "Mô tả",
                  cellClassName: "text-stone-600 max-w-[200px] truncate",
                  render: (item) => item.description || "—",
                },
                {
                  key: "displayOrder",
                  header: "Thứ tự",
                  headerClassName: "text-center w-20",
                  cellClassName: "text-center font-bold text-stone-700",
                  render: (item) => item.displayOrder,
                },
                ...(canManage
                  ? [
                      {
                        key: "actions",
                        header: "Thao tác",
                        headerClassName: "text-right w-20",
                        cellClassName: "text-right",
                        render: (item: any) => (
                          <RowActionMenu
                            actions={[
                              {
                                label: "Sửa",
                                icon: <Edit2 className="h-3.5 w-3.5" />,
                                onClick: () => handleEdit(item),
                              },
                              {
                                label: "Xóa",
                                icon: <Trash2 className="h-3.5 w-3.5" />,
                                variant: "danger",
                                onClick: () => setDeletingCategory(item),
                              },
                            ]}
                          />
                        ),
                      } satisfies DataTableColumn<any>,
                    ]
                  : []),
              ]}
            />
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
