import React, { useEffect, useState } from "react";
import { api } from "@/services/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Plus, Search, Edit2, Trash2, Copy, ExternalLink,
  Users, Check, X, ShieldAlert, Sparkles, Layers, Link2, QrCode, Download, Printer, Loader2
} from "lucide-react";
import { AdminTabs, type AdminTabItem } from "@/components/admin/AdminTabs";
import { Link } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { ConfirmModal } from "@/components/ui/ConfirmModal";

export const DynamicFormManagement: React.FC = () => {
  const { hasPermission } = useAuth();
  const canCreate = hasPermission("ManageForms", "create");
  const canUpdate = hasPermission("ManageForms", "update");
  const canDelete = hasPermission("ManageForms", "delete");

  const [forms, setForms] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [showModal, setShowModal] = useState(false);
  const [editingFormId, setEditingFormId] = useState<string | null>(null);
  const [qrModalForm, setQrModalForm] = useState<{
    id: string;
    title: string;
    slug: string;
    description?: string;
    formCategory?: string;
  } | null>(null);

  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  // Form Builder state
  const [formTitle, setFormTitle] = useState("");
  const [customSlug, setCustomSlug] = useState("");
  const [formCategory, setFormCategory] = useState("QuyY");
  const [quyYDate, setQuyYDate] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [isActive, setIsActive] = useState(true);

  // Fixed fields config
  const [requireFullName, setRequireFullName] = useState(true);
  const [showDharmaName, setShowDharmaName] = useState(true);
  const [requireDharmaName, setRequireDharmaName] = useState(false);
  const [showBirthYear, setShowBirthYear] = useState(true);
  const [requireBirthYear, setRequireBirthYear] = useState(false);
  const [showIdentityCard, setShowIdentityCard] = useState(true);
  const [requireIdentityCard, setRequireIdentityCard] = useState(false);
  const [requirePhoneNumber, setRequirePhoneNumber] = useState(true);
  const [showGender, setShowGender] = useState(true);
  const [requireGender, setRequireGender] = useState(false);
  const [showAddress, setShowAddress] = useState(true);
  const [requireAddress, setRequireAddress] = useState(false);

  // Custom 10 fields config
  const [customFields, setCustomFields] = useState<Array<{ label: string; required: boolean }>>([
    { label: "", required: false },
    { label: "", required: false },
    { label: "", required: false },
    { label: "", required: false },
    { label: "", required: false },
    { label: "", required: false },
    { label: "", required: false },
    { label: "", required: false },
    { label: "", required: false },
    { label: "", required: false },
  ]);

  const showToast = (message: string, type: "success" | "error" = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchForms = async () => {
    setLoading(true);
    try {
      const data = await api.dynamicForms.getAll();
      setForms(data);
    } catch (err) {
      console.error("Error fetching forms", err);
      showToast("Lỗi khi tải danh sách form đăng ký", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchForms();
  }, []);

  const handleOpenCreateModal = () => {
    setEditingFormId(null);
    setFormTitle("");
    setCustomSlug("");
    setFormCategory("QuyY");
    setQuyYDate("");
    setFormDescription("");
    setIsActive(true);

    setRequireFullName(true);
    setShowDharmaName(true); setRequireDharmaName(false);
    setShowBirthYear(true); setRequireBirthYear(false);
    setShowIdentityCard(true); setRequireIdentityCard(false);
    setRequirePhoneNumber(true);
    setShowGender(true); setRequireGender(false);
    setShowAddress(true); setRequireAddress(false);

    setCustomFields(Array(10).fill(null).map(() => ({ label: "", required: false })));
    setShowModal(true);
  };

  const handleOpenEditModal = (form: any) => {
    setEditingFormId(form.id);
    setFormTitle(form.title);
    setCustomSlug(form.slug || "");
    setFormCategory(form.formCategory || "General");
    setQuyYDate(form.quyYDate || "");
    setFormDescription(form.description || "");
    setIsActive(form.isActive);

    setRequireFullName(form.requireFullName);
    setShowDharmaName(form.showDharmaName); setRequireDharmaName(form.requireDharmaName);
    setShowBirthYear(form.showBirthYear); setRequireBirthYear(form.requireBirthYear);
    setShowIdentityCard(form.showIdentityCard); setRequireIdentityCard(form.requireIdentityCard);
    setRequirePhoneNumber(form.requirePhoneNumber);
    setShowGender(form.showGender); setRequireGender(form.requireGender);
    setShowAddress(form.showAddress); setRequireAddress(form.requireAddress);

    const cFields = [];
    for (let i = 1; i <= 10; i++) {
      cFields.push({
        label: form[`custom${i}_Label`] || "",
        required: form[`custom${i}_Required`] || false
      });
    }
    setCustomFields(cFields);
    setShowModal(true);
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) {
      showToast("Vui lòng nhập tiêu đề Form!", "error");
      return;
    }

    const payload: any = {
      title: formTitle,
      slug: customSlug,
      formCategory,
      quyYDate: formCategory === "QuyY" ? quyYDate : null,
      description: formDescription,
      isActive,

      requireFullName,
      showDharmaName, requireDharmaName,
      showBirthYear, requireBirthYear,
      showIdentityCard, requireIdentityCard,
      requirePhoneNumber,
      showGender, requireGender,
      showAddress, requireAddress,
    };

    customFields.forEach((cf, idx) => {
      const num = idx + 1;
      payload[`custom${num}_Label`] = cf.label.trim() || null;
      payload[`custom${num}_Required`] = cf.label.trim() ? cf.required : false;
    });

    try {
      if (editingFormId) {
        await api.dynamicForms.update(editingFormId, payload);
        showToast("Cập nhật Form đăng ký thành công!");
      } else {
        await api.dynamicForms.create(payload);
        showToast("Tạo mới Form đăng ký thành công!");
      }
      setShowModal(false);
      fetchForms();
    } catch (err: any) {
      console.error("Error saving form", err);
      showToast(err.message || "Lỗi khi lưu thông tin Form!", "error");
    }
  };

  const [deleteModal, setDeleteModal] = useState<{
    isOpen: boolean;
    id: string;
    title: string;
    loading: boolean;
  }>({
    isOpen: false,
    id: "",
    title: "",
    loading: false,
  });

  const handleDeleteForm = (id: string, title: string) => {
    setDeleteModal({
      isOpen: true,
      id,
      title,
      loading: false,
    });
  };

  const confirmDeleteForm = async () => {
    setDeleteModal((prev) => ({ ...prev, loading: true }));
    try {
      await api.dynamicForms.delete(deleteModal.id);
      showToast("Đã xóa Form thành công!");
      setDeleteModal((prev) => ({ ...prev, isOpen: false, loading: false }));
      fetchForms();
    } catch (err) {
      console.error("Error deleting form", err);
      showToast("Lỗi khi xóa Form!", "error");
      setDeleteModal((prev) => ({ ...prev, loading: false }));
    }
  };

  const copyPublicLink = (slug: string) => {
    const url = `${window.location.origin}/form/${slug}`;
    navigator.clipboard.writeText(url);
    showToast("Đã chép đường dẫn đăng ký vào bộ nhớ tạm!");
  };

  const downloadQRCode = async (slug: string, title?: string) => {
    const formUrl = `${window.location.origin}/form/${slug}`;
    const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=500x500&data=${encodeURIComponent(formUrl)}`;
    try {
      const response = await fetch(qrImageUrl);
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = `QR_Code_${title ? title.replace(/[^a-zA-Z0-9_\-]/g, "_") : slug}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(blobUrl);
      showToast("Đã tải xuống mã QR Code thành công!");
    } catch (err) {
      console.error("Error downloading QR Code", err);
      showToast("Lỗi khi tải xuống mã QR Code", "error");
    }
  };

  const filteredForms = forms.filter(f => {
    const matchesCategory = selectedCategory === "ALL" || f.formCategory === selectedCategory;
    const matchesSearch = f.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      f.slug.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const categoryLabels: Record<string, string> = {
    QuyY: "Đăng ký Quy Y",
    CTV: "Cộng tác viên",
    SuKien: "Sự kiện riêng",
    General: "Mẫu khác"
  };

  const categoryTabs: AdminTabItem[] = [
    { id: "ALL", label: "Tất cả", count: forms.length },
    { id: "QuyY", label: "Đăng ký Quy Y", count: forms.filter(f => f.formCategory === "QuyY").length },
    { id: "CTV", label: "Cộng tác viên", count: forms.filter(f => f.formCategory === "CTV").length },
    { id: "SuKien", label: "Sự kiện riêng", count: forms.filter(f => f.formCategory === "SuKien").length },
    { id: "General", label: "Mẫu khác", count: forms.filter(f => f.formCategory === "General").length },
  ];

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden font-sans space-y-4">
      {/* Toast Notification */}
      {toast && (
        <div className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-xl shadow-lg text-white font-medium flex items-center gap-2 animate-in slide-in-from-top duration-300 ${toast.type === "success" ? "bg-emerald-600" : "bg-rose-600"
          }`}>
          {toast.type === "success" ? <Check className="h-5 w-5" /> : <ShieldAlert className="h-5 w-5" />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Unified Tabs & Search Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white p-2.5 rounded-2xl border border-stone-200 shadow-xs shrink-0">
        <AdminTabs
          tabs={categoryTabs}
          activeTab={selectedCategory}
          onChange={setSelectedCategory}
        />

        <div className="flex items-center gap-2 w-full lg:w-auto">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
            <Input
              placeholder="Tìm tên form, slug..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 h-9 text-xs rounded-xl border-stone-300"
            />
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={fetchForms}
            disabled={loading}
            className="h-9 px-3 text-xs font-bold border-stone-300 text-stone-700 hover:bg-stone-100 rounded-xl flex items-center gap-1.5 shadow-xs shrink-0"
          >
            <Loader2 className={`h-3.5 w-3.5 ${loading ? "animate-spin text-emerald-600" : "text-stone-500"}`} />
            <span className="hidden sm:inline">Tải lại</span>
          </Button>
          {canCreate && (
            <Button
              onClick={handleOpenCreateModal}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl h-9 px-3.5 flex items-center gap-1.5 shadow-xs shrink-0"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">Tạo Form Mới</span>
            </Button>
          )}
        </div>
      </div>

      {/* Forms Table - Fixed Thead & Padding */}
      <Card className="border border-stone-200 bg-white shadow-xs flex flex-col flex-1 min-h-0 overflow-hidden rounded-2xl">
        <CardHeader className="bg-stone-50/70 border-b border-stone-200 px-4 py-3 shrink-0 flex flex-row items-center justify-between">
          <CardTitle className="text-sm text-stone-900 font-bold">
            Danh sách Form ({filteredForms.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 flex-1 min-h-0 overflow-hidden">
          {loading ? (
            <div className="p-8 text-center text-stone-500">Đang tải danh sách Form...</div>
          ) : filteredForms.length === 0 ? (
            <div className="p-8 text-center text-stone-500">Chưa có Form đăng ký nào phù hợp.</div>
          ) : (
            <div className="h-full overflow-y-auto border border-stone-200 rounded-xl relative">
              <Table>
                <TableHeader className="sticky top-0 bg-stone-100/95 z-20 border-b border-stone-200 shadow-xs">
                  <TableRow className="h-10">
                    <TableHead className="text-[11px] font-extrabold text-stone-700 uppercase tracking-wider w-[50px] text-center">STT</TableHead>
                    <TableHead className="text-[11px] font-extrabold text-stone-700 uppercase tracking-wider">Tên Form</TableHead>
                    <TableHead className="text-[11px] font-extrabold text-stone-700 uppercase tracking-wider">Đường Dẫn</TableHead>
                    <TableHead className="text-[11px] font-extrabold text-stone-700 uppercase tracking-wider text-center">Lượt Đăng Ký</TableHead>
                    <TableHead className="text-[11px] font-extrabold text-stone-700 uppercase tracking-wider text-center">Trạng Thái</TableHead>
                    <TableHead className="text-[11px] font-extrabold text-stone-700 uppercase tracking-wider text-right">Thao Tác</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredForms.map((form, idx) => (
                    <TableRow key={form.id} className="hover:bg-emerald-50/40 text-xs transition-colors border-b border-stone-100">
                      <TableCell className="font-bold text-stone-700 text-center">{idx + 1}</TableCell>
                      <TableCell>
                        <div className="font-bold text-stone-900">{form.title}</div>
                        <span className="inline-block mt-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                          {categoryLabels[form.formCategory] || form.formCategory}
                        </span>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2 text-xs bg-stone-50 px-2.5 py-1 rounded-lg border border-stone-200 w-fit">
                          <a
                            href={`/form/${form.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-emerald-700 font-bold hover:underline flex items-center gap-1"
                            title="Bấm để mở đường link đăng ký trong tab mới"
                          >
                            /form/{form.slug}
                            <ExternalLink className="h-3 w-3" />
                          </a>
                          <button
                            onClick={() => copyPublicLink(form.slug)}
                            title="Chép link đăng ký"
                            className="text-stone-400 hover:text-stone-700 transition-colors"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        <Link
                          to={`/admin/forms/${form.id}/submissions`}
                          className="inline-flex items-center gap-1.5 font-bold text-xs text-sky-700 bg-sky-50 px-2.5 py-1 rounded-full border border-sky-200 hover:bg-sky-100 transition-colors"
                          title="Xem chi tiết danh sách người đã đăng ký"
                        >
                          <Users className="h-3.5 w-3.5" />
                          <span>{form.submissionCount ?? 0} người</span>
                        </Link>
                      </TableCell>
                      <TableCell className="text-center">
                        {form.isActive ? (
                          <span className="inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            Đang mở
                          </span>
                        ) : (
                          <span className="inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-stone-100 text-stone-600 border border-stone-200">
                            Tạm đóng
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setQrModalForm({
                              id: form.id,
                              title: form.title,
                              slug: form.slug,
                              description: form.description,
                              formCategory: form.formCategory
                            })}
                            className="h-7 px-2.5 bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100 rounded-lg text-xs font-bold"
                            title="Xem, Tải & In phiếu QR Code khổ A5"
                          >
                            <QrCode className="h-3 w-3 mr-1" /> QR
                          </Button>
                          {canUpdate && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleOpenEditModal(form)}
                              className="h-7 px-2.5 bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100 rounded-lg text-xs font-bold"
                              title="Sửa cấu hình Form"
                            >
                              <Edit2 className="h-3 w-3 mr-1" /> Sửa
                            </Button>
                          )}
                          {canDelete && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleDeleteForm(form.id, form.title)}
                              className="h-7 px-2.5 bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100 rounded-lg text-xs font-bold"
                              title="Xóa Form"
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

      {/* CREATE / EDIT FORM BUILDER MODAL */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-200">
          <Card className="w-full max-w-4xl bg-white border border-stone-200 shadow-2xl my-8">
            <CardHeader className="border-b border-stone-100 pb-4">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-lg font-bold font-heading text-neutral-800">
                    {editingFormId ? "Cập Nhật Form Đăng Ký" : "Khởi Tạo Form Đăng Ký Tùy Chỉnh"}
                  </CardTitle>
                  <CardDescription className="text-xs mt-1">
                    Thiết lập tiêu đề, đường dẫn tùy chỉnh (Slug) & 10 field tùy chỉnh
                  </CardDescription>
                </div>
                <button onClick={() => setShowModal(false)} className="text-stone-400 hover:text-stone-600 p-1 rounded-md">
                  <X className="h-5 w-5" />
                </button>
              </div>
            </CardHeader>

            <form onSubmit={handleSubmitForm}>
              <CardContent className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
                {/* 1. THÔNG TIN CHUNG & SLUG */}
                <div className="space-y-4">
                  <h3 className="text-sm font-bold text-neutral-800 flex items-center gap-1.5 border-b pb-2">
                    <Layers className="h-4 w-4 text-primary" />
                    1. Thông tin chung & Đường dẫn Tùy chỉnh (Slug)
                  </h3>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="md:col-span-2 space-y-1.5">
                      <Label htmlFor="f-title" className="text-xs font-semibold">Tiêu đề Form *</Label>
                      <Input
                        id="f-title"
                        placeholder="VD: Đăng ký Quy Y Tam Bảo..."
                        value={formTitle}
                        onChange={(e) => setFormTitle(e.target.value)}
                        required
                        className="h-9 text-xs"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="f-cat" className="text-xs font-semibold">Phân loại Form</Label>
                      <select
                        id="f-cat"
                        value={formCategory}
                        onChange={(e) => setFormCategory(e.target.value)}
                        className="w-full h-9 px-3 border border-stone-200 rounded-md bg-white text-xs text-stone-800 focus:ring-1 focus:ring-primary focus:outline-none"
                      >
                        <option value="QuyY">Đăng ký Quy Y</option>
                        <option value="CTV">Đăng ký Cộng tác viên</option>
                        <option value="SuKien">Đăng ký Sự kiện riêng</option>
                        <option value="General">Mẫu khác</option>
                      </select>
                    </div>
                  </div>

                  {/* Ngày Quy Y (chỉ hiển thị khi form là Đăng ký Quy Y) */}
                  {formCategory === "QuyY" && (
                    <div className="space-y-1.5 p-3.5 bg-amber-50/70 border border-amber-200 rounded-xl">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="f-quyy-date" className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
                          <Sparkles className="h-3.5 w-3.5 text-amber-600" />
                          Ngày Quy Y (Dòng 3 khi in Phái Quy Y)
                        </Label>
                        <span className="text-[10px] bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full font-medium">Thay thế dòng 3 khi in</span>
                      </div>
                      <Input
                        id="f-quyy-date"
                        placeholder="VD: Phật lịch 2568, ngày 15 tháng 07 năm 2026 (nhằm ngày 12 tháng 06 năm Bính Ngọ)"
                        value={quyYDate}
                        onChange={(e) => setQuyYDate(e.target.value)}
                        className="h-9 text-xs bg-white border-amber-200 focus-visible:ring-amber-500"
                      />
                      <p className="text-[11px] text-amber-800/80">
                        * Giá trị này sẽ được in chính xác tại <strong>Dòng 3</strong> trên giấy Phái Quy Y (ngang 31cm, cao 22cm).
                      </p>
                    </div>
                  )}

                  {/* Custom Slug Input */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-stone-50 p-4 rounded-xl border border-stone-200">
                    <div className="space-y-1.5">
                      <Label htmlFor="f-slug" className="text-xs font-semibold flex items-center gap-1 text-primary">
                        <Link2 className="h-3.5 w-3.5" />
                        Đường dẫn Tùy chỉnh (Slug URL)
                      </Label>
                      <Input
                        id="f-slug"
                        placeholder="VD: dang-ky-quy-y"
                        value={customSlug}
                        onChange={(e) => setCustomSlug(e.target.value)}
                        className="h-9 text-xs bg-white"
                      />
                      <p className="text-[11px] text-stone-500">
                        Link công khai: <span className="text-primary font-bold">/form/{customSlug || "tên-slug-tự-động"}</span>
                      </p>
                    </div>

                    <div className="space-y-1.5 flex flex-col justify-center">
                      <label className="flex items-center gap-2.5 cursor-pointer p-2 rounded-lg bg-white border border-stone-200 hover:bg-stone-50">
                        <input
                          type="checkbox"
                          checked={isActive}
                          onChange={(e) => setIsActive(e.target.checked)}
                          className="h-4 w-4 text-primary rounded border-stone-300 focus:ring-primary"
                        />
                        <span className="text-xs font-bold text-neutral-800">
                          {isActive ? "🟢 Mở nhận đơn (Active)" : "🔴 Tạm đóng nhận đơn (Inactive)"}
                        </span>
                      </label>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="f-desc" className="text-xs font-semibold">Mô tả / Thể lệ / Hướng dẫn điền Form</Label>
                    <Textarea
                      id="f-desc"
                      placeholder="Nhập nội dung lưu ý cho người đăng ký..."
                      value={formDescription}
                      onChange={(e) => setFormDescription(e.target.value)}
                      rows={2}
                      className="text-xs"
                    />
                  </div>
                </div>

                {/* 2. CẤU HÌNH TRƯỜNG CỐ ĐỊNH */}
                <div className="space-y-4 pt-2">
                  <h3 className="text-sm font-bold text-neutral-800 flex items-center gap-1.5 border-b pb-2">
                    2. Cấu hình các Trường Thông Tin Cố Định
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                    {/* FullName */}
                    <div className="p-3 bg-stone-50 rounded-lg border border-stone-200 text-xs flex justify-between items-center">
                      <span className="font-semibold">Họ và tên *</span>
                      <span className="text-[10px] text-emerald-700 bg-emerald-50 font-bold px-2 py-0.5 rounded">Cố định Bắt buộc</span>
                    </div>

                    {/* PhoneNumber */}
                    <div className="p-3 bg-stone-50 rounded-lg border border-stone-200 text-xs flex justify-between items-center">
                      <span className="font-semibold">Số điện thoại *</span>
                      <span className="text-[10px] text-emerald-700 bg-emerald-50 font-bold px-2 py-0.5 rounded">Cố định Bắt buộc</span>
                    </div>

                    {/* DharmaName */}
                    <div className="p-3 bg-stone-50 rounded-lg border border-stone-200 text-xs space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="font-semibold">Pháp danh</span>
                        <label className="flex items-center gap-1 cursor-pointer">
                          <input type="checkbox" checked={showDharmaName} onChange={(e) => setShowDharmaName(e.target.checked)} />
                          <span>Hiển thị</span>
                        </label>
                      </div>
                      {showDharmaName && (
                        <label className="flex items-center gap-1 cursor-pointer text-stone-600">
                          <input type="checkbox" checked={requireDharmaName} onChange={(e) => setRequireDharmaName(e.target.checked)} />
                          <span>Bắt buộc (Required)</span>
                        </label>
                      )}
                    </div>

                    {/* BirthYear */}
                    <div className="p-3 bg-stone-50 rounded-lg border border-stone-200 text-xs space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="font-semibold">Năm sinh</span>
                        <label className="flex items-center gap-1 cursor-pointer">
                          <input type="checkbox" checked={showBirthYear} onChange={(e) => setShowBirthYear(e.target.checked)} />
                          <span>Hiển thị</span>
                        </label>
                      </div>
                      {showBirthYear && (
                        <label className="flex items-center gap-1 cursor-pointer text-stone-600">
                          <input type="checkbox" checked={requireBirthYear} onChange={(e) => setRequireBirthYear(e.target.checked)} />
                          <span>Bắt buộc (Required)</span>
                        </label>
                      )}
                    </div>

                    {/* IdentityCard */}
                    <div className="p-3 bg-stone-50 rounded-lg border border-stone-200 text-xs space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="font-semibold">Số CCCD</span>
                        <label className="flex items-center gap-1 cursor-pointer">
                          <input type="checkbox" checked={showIdentityCard} onChange={(e) => setShowIdentityCard(e.target.checked)} />
                          <span>Hiển thị</span>
                        </label>
                      </div>
                      {showIdentityCard && (
                        <label className="flex items-center gap-1 cursor-pointer text-stone-600">
                          <input type="checkbox" checked={requireIdentityCard} onChange={(e) => setRequireIdentityCard(e.target.checked)} />
                          <span>Bắt buộc (Required)</span>
                        </label>
                      )}
                    </div>

                    {/* Gender */}
                    <div className="p-3 bg-stone-50 rounded-lg border border-stone-200 text-xs space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="font-semibold">Giới tính</span>
                        <label className="flex items-center gap-1 cursor-pointer">
                          <input type="checkbox" checked={showGender} onChange={(e) => setShowGender(e.target.checked)} />
                          <span>Hiển thị</span>
                        </label>
                      </div>
                      {showGender && (
                        <label className="flex items-center gap-1 cursor-pointer text-stone-600">
                          <input type="checkbox" checked={requireGender} onChange={(e) => setRequireGender(e.target.checked)} />
                          <span>Bắt buộc (Required)</span>
                        </label>
                      )}
                    </div>

                    {/* Address */}
                    <div className="p-3 bg-stone-50 rounded-lg border border-stone-200 text-xs space-y-2 md:col-span-3">
                      <div className="flex justify-between items-center">
                        <span className="font-semibold">Địa chỉ cư trú</span>
                        <label className="flex items-center gap-1 cursor-pointer">
                          <input type="checkbox" checked={showAddress} onChange={(e) => setShowAddress(e.target.checked)} />
                          <span>Hiển thị</span>
                        </label>
                      </div>
                      {showAddress && (
                        <label className="flex items-center gap-1 cursor-pointer text-stone-600">
                          <input type="checkbox" checked={requireAddress} onChange={(e) => setRequireAddress(e.target.checked)} />
                          <span>Bắt buộc (Required)</span>
                        </label>
                      )}
                    </div>
                  </div>
                </div>

                {/* 3. CẤU HÌNH 10 CUSTOM FIELDS */}
                <div className="space-y-4 pt-2">
                  <h3 className="text-sm font-bold text-neutral-800 flex items-center gap-1.5 border-b pb-2">
                    <Sparkles className="h-4 w-4 text-primary" />
                    3. Cấu hình các Trường Tùy Chỉnh (Tối đa 10 Custom Fields)
                  </h3>
                  <p className="text-xs text-stone-500">Nhập tiêu đề trường bạn muốn hỏi người đăng ký. Ô nào bỏ trống sẽ không hiển thị trên Form.</p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {customFields.map((field, idx) => (
                      <div key={idx} className="p-3 bg-stone-50 rounded-lg border border-stone-200 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <Label className="text-xs font-semibold text-stone-700">Custom Field #{idx + 1}</Label>
                          <label className="flex items-center gap-1 cursor-pointer text-xs text-stone-600">
                            <input
                              type="checkbox"
                              checked={field.required}
                              onChange={(e) => {
                                const newFields = [...customFields];
                                newFields[idx].required = e.target.checked;
                                setCustomFields(newFields);
                              }}
                            />
                            <span>Bắt buộc</span>
                          </label>
                        </div>
                        <Input
                          placeholder={`VD: Đã có áo tràng chưa?, Phương tiện di chuyển...`}
                          value={field.label}
                          onChange={(e) => {
                            const newFields = [...customFields];
                            newFields[idx].label = e.target.value;
                            setCustomFields(newFields);
                          }}
                          className="h-8 text-xs bg-white"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>

              <div className="border-t border-stone-100 p-4 bg-stone-50 flex items-center justify-end gap-3 rounded-b-xl">
                <Button type="button" variant="outline" onClick={() => setShowModal(false)}>Hủy bỏ</Button>
                <Button type="submit" className="bg-primary hover:bg-primary/90 text-white font-semibold">
                  {editingFormId ? "Cập Nhật Form" : "Khởi Tạo Form"}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {/* QR Code Printable A5 Poster Modal */}
      {qrModalForm && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <style>{`
            @media print {
              @page {
                size: A5 portrait;
                margin: 0;
              }
              html, body {
                width: 148mm !important;
                height: 210mm !important;
                margin: 0 !important;
                padding: 0 !important;
                overflow: hidden !important;
                page-break-after: avoid !important;
                page-break-before: avoid !important;
                page-break-inside: avoid !important;
              }
              body * {
                visibility: hidden !important;
              }
              #printable-qr-a5, #printable-qr-a5 * {
                visibility: visible !important;
              }
              #printable-qr-a5 {
                position: fixed !important;
                top: 0 !important;
                left: 0 !important;
                width: 148mm !important;
                height: 210mm !important;
                max-height: 210mm !important;
                margin: 0 !important;
                padding: 10mm 10mm !important;
                background: white !important;
                border: none !important;
                box-shadow: none !important;
                box-sizing: border-box !important;
                display: flex !important;
                flex-direction: column !important;
                align-items: center !important;
                justify-content: space-between !important;
                text-align: center !important;
                overflow: hidden !important;
                page-break-inside: avoid !important;
                page-break-after: avoid !important;
              }
            }
          `}</style>
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            {/* Modal Header */}
            <div className="p-4 sm:p-5 border-b border-stone-100 flex items-center justify-between bg-stone-50/80">
              <div>
                <h3 className="text-base font-bold text-stone-850 flex items-center gap-2">
                  <QrCode className="h-5 w-5 text-amber-600" />
                  Phiếu Mã QR Code
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  Xem trước phiếu in A5 hoàn chỉnh. Bạn có thể in trực tiếp hoặc tải ảnh QR về máy.
                </p>
              </div>
              <button
                onClick={() => setQrModalForm(null)}
                className="text-stone-400 hover:text-stone-600 p-1.5 hover:bg-stone-200/60 rounded-lg transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Body - Printable Preview */}
            <div className="p-4 sm:p-6 overflow-y-auto flex-1 bg-stone-100/70 flex justify-center">
              <div
                id="printable-qr-a5"
                className="bg-white w-full max-w-[148mm] border border-stone-200 shadow-md rounded-xl p-6 sm:p-8 flex flex-col items-center justify-between text-center space-y-5 select-none font-sans"
              >
                {/* Organization Header */}
                <div className="space-y-1 w-full border-b border-amber-100 pb-3">
                  <span className="text-[11px] font-bold tracking-widest text-amber-800 uppercase block">
                    CHÙA VẠN ĐỨC
                  </span>
                  <h2 className="text-xl sm:text-2xl font-bold font-heading text-stone-850 leading-tight">
                    {qrModalForm.title}
                  </h2>
                </div>

                {/* QR Code Container */}
                <div className="bg-amber-50/50 p-4 sm:p-5 rounded-2xl border-2 border-dashed border-amber-200 flex flex-col items-center">
                  <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=500x500&data=${encodeURIComponent(`${window.location.origin}/form/${qrModalForm.slug}`)}`}
                    alt={`QR Code ${qrModalForm.title}`}
                    className="w-52 h-52 sm:w-56 sm:h-56 max-w-[210px] max-h-[210px] rounded-lg shadow-sm bg-white p-2 border border-stone-200"
                  />
                </div>

                {/* Content Text Lines */}
                <div className="space-y-3 w-full max-w-sm">
                  {/* Line 2: Form Description */}
                  {qrModalForm.description ? (
                    <p className="text-stone-600 leading-relaxed italic bg-stone-50 p-3 rounded-lg border border-stone-100 whitespace-pre-line">
                      "{qrModalForm.description}"
                    </p>
                  ) : (
                    <p className="text-xs text-stone-400 italic">
                    </p>
                  )}
                  {/* Line 1: Call to Action */}
                  <div className="text-xs sm:text-sm italic text-stone-600">
                    Dùng camera điện thoại hoặc ứng dụng Zalo để quét mã QR và gửi thông tin đăng ký trực tuyến.
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="p-4 border-t border-stone-100 bg-stone-50/80 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => copyPublicLink(qrModalForm.slug)}
                  className="text-xs"
                >
                  <Copy className="h-3.5 w-3.5 mr-1" /> Link
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => downloadQRCode(qrModalForm.slug, qrModalForm.title)}
                  className="text-xs"
                >
                  <Download className="h-3.5 w-3.5 mr-1" /> Tải QR
                </Button>
              </div>

              <Button
                size="sm"
                onClick={() => window.print()}
                className="bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs shadow-sm flex items-center gap-1.5"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>In Phiếu A5 (Dọc)</span>
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Form Confirm Modal */}
      <ConfirmModal
        isOpen={deleteModal.isOpen}
        onClose={() => setDeleteModal((prev) => ({ ...prev, isOpen: false }))}
        onConfirm={confirmDeleteForm}
        title="Xác nhận xóa Form Đăng Ký"
        description="Bạn có chắc chắn muốn xóa Form này và toàn bộ dữ liệu đăng ký đi kèm? Hành động này không thể hoàn tác."
        itemName={deleteModal.title}
        confirmText="Xác Nhận Xóa"
        cancelText="Hủy Bỏ"
        loading={deleteModal.loading}
        variant="destructive"
      />
    </div>
  );
};
