import React, { useEffect, useState, useRef, useMemo } from "react";
import { useParams, Link } from "react-router-dom";
import { api } from "@/services/api";
import { Button } from "@/components/ui/button";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DataTable, type DataTableColumn } from "@/components/admin/DataTable";
import { RowActionMenu } from "@/components/admin/RowActionMenu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  ArrowLeft, Search, Download, Trash2, Check, X, ShieldAlert, FileSpreadsheet, RefreshCw, BookOpen, Edit3, Edit2, Sparkles, Loader2, Printer
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { QuyYPrintModal } from "@/components/admin/QuyYPrintModal";

const isFemaleGender = (gender?: string) => {
  if (!gender) return false;
  const g = gender.trim().toLowerCase();
  return g === "nữ" || g === "nu" || g === "female";
};

const getDharmaPrefix = (gender?: string) => {
  return isFemaleGender(gender) ? "Tín" : "Nguyện";
};

const parseDharmaName = (dharmaName: string | null | undefined, gender: string | undefined) => {
  const prefix = getDharmaPrefix(gender);
  if (!dharmaName || !dharmaName.trim()) {
    return { prefix, suffix: "" };
  }
  const cleaned = dharmaName.trim();
  if (cleaned.startsWith("Tín ")) {
    return { prefix, suffix: cleaned.slice(4).trim() };
  }
  if (cleaned === "Tín") {
    return { prefix, suffix: "" };
  }
  if (cleaned.startsWith("Nguyện ")) {
    return { prefix, suffix: cleaned.slice(7).trim() };
  }
  if (cleaned === "Nguyện") {
    return { prefix, suffix: "" };
  }
  return { prefix, suffix: cleaned };
};

const formatFullDharmaName = (prefix: string, suffix: string) => {
  const trimmed = suffix.trim();
  if (!trimmed) return prefix;
  return `${prefix} ${trimmed}`;
};

function parseVietnamDate(dateStr: string): Date {
  if (!dateStr) return new Date(NaN);
  const hasOffset = /(?:Z|[+-]\d{2}:\d{2})$/i.test(dateStr);
  return new Date(hasOffset ? dateStr : `${dateStr}+07:00`);
}

export const DynamicFormSubmissionsView: React.FC = () => {
  const { hasPermission } = useAuth();
  const canUpdate = hasPermission("ManageForms", "update");
  const canDelete = hasPermission("ManageForms", "delete");

  const { id } = useParams<{ id: string }>();
  const [form, setForm] = useState<any>(null);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [sortOrder, setSortOrder] = useState<"oldest" | "newest">("oldest");
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  // States for Dharma Name Modal & Auto-save (Form Quy Y)
  const [isDharmaModalOpen, setIsDharmaModalOpen] = useState(false);
  const [dharmaSuffixes, setDharmaSuffixes] = useState<Record<string, string>>({});
  const [autoSaveStatus, setAutoSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const saveTimeoutRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  // State for Custom Status Modal
  const [customStatusModal, setCustomStatusModal] = useState<{
    isOpen: boolean;
    submissionId: string;
    fullName: string;
    customText: string;
  } | null>(null);

  // State for Full Edit Submission Modal
  const [editingSubmission, setEditingSubmission] = useState<any | null>(null);
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  // State for Quy Y Certificate Print Modal
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [printTargetSubmissionId, setPrintTargetSubmissionId] = useState<string | null>(null);

  const handleOpenPrintModal = (submissionId?: string) => {
    setPrintTargetSubmissionId(submissionId || null);
    setIsPrintModalOpen(true);
  };

  const showToast = (message: string, type: "success" | "error" = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchSubmissions = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await api.dynamicForms.getSubmissions(id, searchQuery);
      const sortedSubmissions = [...(data.submissions || [])]
        .sort((a: any, b: any) => parseVietnamDate(a.submittedAt).getTime() - parseVietnamDate(b.submittedAt).getTime())
        .map((sub: any, idx: number) => ({
          ...sub,
          _stt: sub.registrationNumber && sub.registrationNumber > 0 ? sub.registrationNumber : idx + 1,
        }));
      setForm(data.form);
      setSubmissions(sortedSubmissions);

      // Populate dharmaSuffixes map
      const map: Record<string, string> = {};
      data.submissions.forEach((sub: any) => {
        const { suffix } = parseDharmaName(sub.dharmaName, sub.gender);
        map[sub.id] = suffix;
      });
      setDharmaSuffixes(map);
    } catch (err) {
      console.error("Error fetching form submissions", err);
      showToast("Lỗi khi tải danh sách người đăng ký", "error");
    } finally {
      setLoading(false);
    }
  };

  const uniqueStatuses = useMemo(() => {
    const defaults = ["Submitted", "Approved", "Rejected"];
    const custom = submissions
      .map((s) => s.status)
      .filter((st) => st && !defaults.includes(st));
    return [...defaults, ...Array.from(new Set(custom))];
  }, [submissions]);

  const filteredSubmissions = useMemo(() => {
    const filtered = submissions.filter((sub) => {
      if (statusFilter !== "ALL" && sub.status !== statusFilter) return false;
      return true;
    });
    return [...filtered].sort((a, b) => {
      const diff = parseVietnamDate(a.submittedAt).getTime() - parseVietnamDate(b.submittedAt).getTime();
      return sortOrder === "oldest" ? diff : -diff;
    });
  }, [submissions, statusFilter, sortOrder]);

  useEffect(() => {
    fetchSubmissions();
  }, [id, searchQuery]);

  const handleStatusChange = async (submissionId: string, status: string) => {
    try {
      await api.dynamicForms.updateSubmissionStatus(submissionId, status);
      showToast("Đã cập nhật trạng thái thành công!");
      fetchSubmissions();
    } catch (err) {
      console.error("Error updating submission status", err);
      showToast("Lỗi khi cập nhật trạng thái!", "error");
    }
  };

  const [deleteModal, setDeleteModal] = useState<{
    isOpen: boolean;
    submissionId: string;
    fullName: string;
    loading: boolean;
  }>({
    isOpen: false,
    submissionId: "",
    fullName: "",
    loading: false,
  });

  const handleDeleteSubmission = (submissionId: string, fullName: string) => {
    setDeleteModal({
      isOpen: true,
      submissionId,
      fullName,
      loading: false,
    });
  };

  const confirmDeleteSubmission = async () => {
    setDeleteModal((prev) => ({ ...prev, loading: true }));
    try {
      await api.dynamicForms.deleteSubmission(deleteModal.submissionId);
      showToast("Đã xóa bản đăng ký thành công!");
      setDeleteModal((prev) => ({ ...prev, isOpen: false, loading: false }));
      fetchSubmissions();
    } catch (err) {
      console.error("Error deleting submission", err);
      showToast("Lỗi khi xóa bản đăng ký!", "error");
      setDeleteModal((prev) => ({ ...prev, loading: false }));
    }
  };

  const handleSaveSubmissionEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSubmission) return;
    setIsSavingEdit(true);
    try {
      await api.dynamicForms.updateSubmission(editingSubmission.id, editingSubmission);
      showToast("Đã cập nhật thông tin đăng ký thành công!");
      setEditingSubmission(null);
      fetchSubmissions();
    } catch (err) {
      console.error("Error updating submission", err);
      showToast("Lỗi khi cập nhật thông tin!", "error");
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleDharmaSuffixChange = (subId: string, gender: string, newSuffix: string) => {
    const prefix = getDharmaPrefix(gender);
    setDharmaSuffixes((prev) => ({ ...prev, [subId]: newSuffix }));

    const fullDharmaName = formatFullDharmaName(prefix, newSuffix);

    // Update submissions state locally so main table displays updated Dharma name immediately
    setSubmissions((prev) =>
      prev.map((item) => (item.id === subId ? { ...item, dharmaName: fullDharmaName } : item))
    );

    setAutoSaveStatus("saving");

    if (saveTimeoutRef.current[subId]) {
      clearTimeout(saveTimeoutRef.current[subId]);
    }

    saveTimeoutRef.current[subId] = setTimeout(async () => {
      try {
        await api.dynamicForms.updateSubmissionDharmaName(subId, fullDharmaName);
        setAutoSaveStatus("saved");
        setTimeout(() => setAutoSaveStatus("idle"), 2000);
      } catch (err) {
        console.error("Error auto-saving dharma name", err);
        setAutoSaveStatus("error");
      }
    }, 400);
  };

  const exportToCSV = () => {
    if (!form || submissions.length === 0) {
      showToast("Không có dữ liệu để xuất Excel!", "error");
      return;
    }

    const isQuyY = form.formCategory === "QuyY";

    let headers: string[];
    let rows: string[][];

    if (isQuyY) {
      headers = ["STT", "Họ tên", "Pháp danh"];
      rows = submissions.map((sub, idx) => {
        const prefix = getDharmaPrefix(sub.gender);
        const suffix = dharmaSuffixes[sub.id] !== undefined ? dharmaSuffixes[sub.id] : parseDharmaName(sub.dharmaName, sub.gender).suffix;
        const fullDharmaName = formatFullDharmaName(prefix, suffix);
        return [
          (idx + 1).toString(),
          `"${sub.fullName || ""}"`,
          `"${fullDharmaName}"`
        ];
      });
    } else {
      headers = ["STT", "Họ và tên", "Số điện thoại"];
      if (form.showDharmaName) headers.push("Pháp danh");
      if (form.showBirthYear) headers.push("Năm sinh");
      if (form.showIdentityCard) headers.push("CCCD");
      if (form.showGender) headers.push("Giới tính");
      if (form.showAddress) headers.push("Địa chỉ");

      for (let i = 1; i <= 10; i++) {
        const lbl = form[`custom${i}_Label`];
        if (lbl) headers.push(lbl);
      }
      headers.push("Trạng thái");
      headers.push("Thời gian đăng ký");

      rows = submissions.map((sub, idx) => {
        const row = [(idx + 1).toString(), `"${sub.fullName}"`, `"${sub.phoneNumber}"`];
        if (form.showDharmaName) row.push(`"${sub.dharmaName || ""}"`);
        if (form.showBirthYear) row.push(sub.birthYear || "");
        if (form.showIdentityCard) row.push(`"${sub.identityCard || ""}"`);
        if (form.showGender) row.push(`"${sub.gender || ""}"`);
        if (form.showAddress) row.push(`"${sub.address || ""}"`);

        for (let i = 1; i <= 10; i++) {
          const lbl = form[`custom${i}_Label`];
          if (lbl) {
            row.push(`"${sub[`custom${i}_Value`] || ""}"`);
          }
        }
        row.push(`"${sub.status}"`);
        row.push(`"${parseVietnamDate(sub.submittedAt).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}"`);

        return row;
      });
    }

    const csvContent = "\uFEFF" + [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Danh_sach_${form.slug}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Đã xuất tập tin CSV thành công!");
  };

  const getCustomLabels = () => {
    if (!form) return [];
    const active: Array<{ key: string; label: string }> = [];
    for (let i = 1; i <= 10; i++) {
      const lbl = form[`custom${i}_Label`];
      if (lbl) {
        active.push({ key: `custom${i}_Value`, label: lbl });
      }
    }
    return active;
  };

  const activeCustomFields = getCustomLabels();

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden space-y-4 font-sans">
      {/* Toast Notification */}
      {toast && (
        <div className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-lg shadow-lg text-white font-medium flex items-center gap-2 animate-in slide-in-from-top duration-300 ${toast.type === "success" ? "bg-emerald-600" : "bg-rose-600"
          }`}>
          {toast.type === "success" ? <Check className="h-5 w-5" /> : <ShieldAlert className="h-5 w-5" />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Search & Table */}
      <Card className="border border-stone-200 bg-white shadow-xs rounded-lg flex flex-col flex-1 min-h-0 overflow-hidden">
        <CardHeader className="px-4 py-3 bg-stone-50/70 border-b border-stone-200 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-3 shrink-0">
          <div>
            <CardTitle className="text-sm font-bold text-stone-900 flex items-center gap-2">
              <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
              <span>{form?.title || "Chi Tiết Bản Đăng Ký"} ({submissions.length})</span>
            </CardTitle>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
            <div className="relative w-full sm:w-52">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
              <Input
                placeholder="Tìm theo STT, Tên, SĐT, CCCD..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 text-xs h-9 rounded-lg border-stone-300 font-medium bg-white"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-9 px-2.5 text-xs font-medium border border-stone-300 rounded-lg bg-white text-stone-700 focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer"
              title="Lọc theo trạng thái"
            >
              <option value="ALL">Tất cả trạng thái</option>
              {uniqueStatuses.map((st) => (
                <option key={st} value={st}>
                  {st === "Submitted" ? "Chờ duyệt" : st === "Approved" ? "Đã duyệt" : st === "Rejected" ? "Từ chối" : st}
                </option>
              ))}
            </select>

            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as "oldest" | "newest")}
              className="h-9 px-2.5 text-xs font-medium border border-stone-300 rounded-lg bg-white text-stone-700 focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer"
              title="Sắp xếp theo thời gian"
            >
              <option value="oldest">Cũ nhất → Mới nhất</option>
              <option value="newest">Mới nhất → Cũ nhất</option>
            </select>

            <Link to="/admin/forms">
              <Button variant="outline" size="sm" className="h-9 px-3 text-xs font-bold border-stone-300 text-stone-700 hover:bg-stone-100 rounded-lg flex items-center gap-1.5 shadow-xs">
                <ArrowLeft className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Quay lại</span>
              </Button>
            </Link>

            {canUpdate && form?.formCategory === "QuyY" && (
              <Button
                onClick={() => setIsDharmaModalOpen(true)}
                className="bg-amber-600 hover:bg-amber-700 text-white flex items-center gap-1.5 text-xs font-bold rounded-lg h-9 px-3.5 shadow-xs"
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span>Nhập lại pháp danh</span>
              </Button>
            )}

            {form?.formCategory === "QuyY" && (
              <Button
                onClick={() => handleOpenPrintModal()}
                className="bg-sky-600 hover:bg-sky-700 text-white flex items-center gap-1.5 text-xs font-bold rounded-lg h-9 px-3.5 shadow-xs"
                title="In phái Quy Y khổ 31cm × 22cm"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>In phái Quy Y</span>
              </Button>
            )}

            <Button
              variant="outline"
              size="sm"
              onClick={fetchSubmissions}
              disabled={loading}
              className="h-9 px-3 text-xs font-bold border-stone-300 text-stone-700 hover:bg-stone-100 rounded-lg flex items-center gap-1.5 shadow-xs"
            >
              <Loader2 className={`h-3.5 w-3.5 ${loading ? "animate-spin text-emerald-600" : "text-stone-500"}`} />
              <span className="hidden sm:inline">Tải lại</span>
            </Button>

            <Button
              onClick={exportToCSV}
              className="bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1.5 text-xs font-bold rounded-lg h-9 px-3.5 shadow-xs"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Xuất Excel</span>
            </Button>
          </div>
        </CardHeader>

        <CardContent className="p-4 flex-1 min-h-0 flex flex-col overflow-hidden">
          <DataTable
            data={filteredSubmissions}
            loading={loading}
            loadingMessage="Đang tải danh sách bản đăng ký..."
            emptyMessage="Chưa có ai gửi đăng ký."
            rowKey={(sub) => sub.id}
            columns={[
              {
                key: "stt",
                header: "STT",
                headerClassName: "w-12 text-center",
                cellClassName: "font-medium text-stone-600 text-center",
                render: (sub, idx) => sub._stt ?? idx + 1,
              },
              {
                key: "fullName",
                header: "Họ và tên",
                cellClassName: "font-bold text-neutral-800",
                render: (sub) => sub.fullName,
              },
              {
                key: "phoneNumber",
                header: "Số điện thoại",
                cellClassName: "text-xs text-stone-700",
                render: (sub) => sub.phoneNumber,
              },
              ...(form?.showDharmaName || form?.formCategory === "QuyY"
                ? [
                  {
                    key: "dharmaName",
                    header: "Pháp danh",
                    cellClassName: "font-medium text-amber-900",
                    render: (sub: any) =>
                      form?.formCategory === "QuyY"
                        ? formatFullDharmaName(
                          getDharmaPrefix(sub.gender),
                          dharmaSuffixes[sub.id] !== undefined
                            ? dharmaSuffixes[sub.id]
                            : parseDharmaName(sub.dharmaName, sub.gender).suffix
                        )
                        : sub.dharmaName || "—",
                  } satisfies DataTableColumn<any>,
                ]
                : []),
              ...(form?.showBirthYear
                ? [
                  {
                    key: "birthYear",
                    header: "Năm sinh",
                    render: (sub: any) => sub.birthYear || "—",
                  } satisfies DataTableColumn<any>,
                ]
                : []),
              ...(form?.showIdentityCard
                ? [
                  {
                    key: "identityCard",
                    header: "Số CCCD",
                    cellClassName: "text-xs text-stone-700",
                    render: (sub: any) => sub.identityCard || "—",
                  } satisfies DataTableColumn<any>,
                ]
                : []),
              ...(form?.showGender
                ? [
                  {
                    key: "gender",
                    header: "Giới tính",
                    render: (sub: any) => sub.gender || "—",
                  } satisfies DataTableColumn<any>,
                ]
                : []),
              ...(form?.showAddress
                ? [
                  {
                    key: "address",
                    header: "Địa chỉ",
                    cellClassName: "max-w-[200px] truncate",
                    render: (sub: any) => sub.address || "—",
                  } satisfies DataTableColumn<any>,
                ]
                : []),
              ...activeCustomFields.map(
                (cf) =>
                  ({
                    key: cf.key,
                    header: cf.label,
                    cellClassName: "max-w-[200px] truncate text-xs",
                    render: (sub: any) => sub[cf.key] || "—",
                  }) satisfies DataTableColumn<any>
              ),
              {
                key: "status",
                header: "Trạng thái",
                render: (sub) => (
                  <select
                    value={["Submitted", "Approved", "Rejected"].includes(sub.status) ? sub.status : sub.status}
                    onChange={(e) => {
                      if (e.target.value === "__CUSTOM__") {
                        setCustomStatusModal({
                          isOpen: true,
                          submissionId: sub.id,
                          fullName: sub.fullName,
                          customText: ["Submitted", "Approved", "Rejected"].includes(sub.status) ? "" : sub.status,
                        });
                      } else {
                        handleStatusChange(sub.id, e.target.value);
                      }
                    }}
                    className="text-[10px] border border-stone-200 rounded-lg px-2 py-1 bg-white text-stone-800 cursor-pointer focus:ring-1 focus:ring-primary max-w-[150px]"
                  >
                    <option value="Submitted">Đã tiếp nhận</option>
                    <option value="Approved">Đã duyệt</option>
                    <option value="Rejected">Từ chối</option>
                    {!["Submitted", "Approved", "Rejected"].includes(sub.status) && (
                      <option value={sub.status}>{sub.status}</option>
                    )}
                    <option value="__CUSTOM__">✏️ Tùy chọn (Nhập text...)</option>
                  </select>
                ),
              },
              {
                key: "submittedAt",
                header: "Thời gian đăng ký",
                cellClassName: "text-xs text-stone-500 whitespace-nowrap",
                render: (sub) => parseVietnamDate(sub.submittedAt).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" }),
              },
              {
                key: "actions",
                header: "Thao tác",
                headerClassName: "text-right w-20",
                cellClassName: "text-right",
                render: (sub) => (
                  <RowActionMenu
                    actions={[
                      {
                        label: "In phái Quy Y",
                        icon: <Printer className="h-3.5 w-3.5" />,
                        hidden: form?.formCategory !== "QuyY",
                        onClick: () => handleOpenPrintModal(sub.id),
                      },
                      {
                        label: "Sửa thông tin",
                        icon: <Edit2 className="h-3.5 w-3.5" />,
                        hidden: !canUpdate,
                        onClick: () => setEditingSubmission({ ...sub }),
                      },
                      {
                        label: "Xóa bản đăng ký",
                        icon: <Trash2 className="h-3.5 w-3.5" />,
                        variant: "danger",
                        hidden: !canDelete,
                        onClick: () => handleDeleteSubmission(sub.id, sub.fullName),
                      },
                    ]}
                  />
                ),
              },
            ]}
          />
        </CardContent>
      </Card>

      {/* Modal Nhập Lại Pháp Danh (Dành riêng cho Form Quy Y) */}
      {isDharmaModalOpen && (
        <div className="fixed inset-0 !mt-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-lg max-w-4xl w-full max-h-[85vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            {/* Modal Header */}
            <div className="p-4 sm:p-5 border-b border-stone-100 flex items-center justify-between bg-stone-50/80">
              <div>
                <div className="flex items-center gap-2">
                  <BookOpen className="h-5 w-5 text-amber-600" />
                  <h2 className="text-lg font-bold text-stone-850">Nhập Lại Pháp Danh - Form Quy Y</h2>
                </div>
                <p className="text-xs text-stone-500 mt-1">
                  Hệ thống điền sẵn tiền tố <span className="font-semibold text-amber-700">Nguyện</span> (Nam) và <span className="font-semibold text-amber-700">Tín</span> (Nữ) cố định. Nhập tự động lưu tức thì vào cơ sở dữ liệu.
                </p>
              </div>

              <div className="flex items-center gap-3">
                {/* Auto save indicator */}
                <div className="text-xs font-medium flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-stone-100 text-stone-600">
                  {autoSaveStatus === "saving" && (
                    <>
                      <RefreshCw className="h-3.5 w-3.5 animate-spin text-amber-600" />
                      <span className="text-amber-600">Đang lưu...</span>
                    </>
                  )}
                  {autoSaveStatus === "saved" && (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      <span className="text-emerald-600">Đã tự động lưu!</span>
                    </>
                  )}
                  {autoSaveStatus === "idle" && (
                    <>
                      <Sparkles className="h-3.5 w-3.5 text-stone-400" />
                      <span>Tự động lưu khi nhập</span>
                    </>
                  )}
                  {autoSaveStatus === "error" && (
                    <>
                      <ShieldAlert className="h-3.5 w-3.5 text-rose-600" />
                      <span className="text-rose-600">Lỗi lưu dữ liệu</span>
                    </>
                  )}
                </div>

                <button
                  onClick={() => setIsDharmaModalOpen(false)}
                  className="text-stone-400 hover:text-stone-600 p-1.5 hover:bg-stone-200/60 rounded-lg transition-colors"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Modal Content - Scrollable Table */}
            <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-4">
              {submissions.length === 0 ? (
                <div className="text-center py-12 text-stone-400 text-sm">Chưa có ai đăng ký form quy y này.</div>
              ) : (
                <div className="border border-stone-200 rounded-lg overflow-hidden">
                  <Table>
                    <TableHeader className="bg-stone-100/70">
                      <TableRow>
                        <TableHead className="w-[50px] text-center">STT</TableHead>
                        <TableHead>Họ và tên</TableHead>
                        <TableHead className="w-[100px]">Giới tính</TableHead>
                        <TableHead className="min-w-[280px]">Pháp danh (Tiền tố cố định)</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredSubmissions.map((sub, idx) => {
                        const prefix = getDharmaPrefix(sub.gender);
                        const suffix = dharmaSuffixes[sub.id] ?? parseDharmaName(sub.dharmaName, sub.gender).suffix;
                        const isFemale = isFemaleGender(sub.gender);

                        return (
                          <TableRow key={sub.id} className="hover:bg-amber-50/20">
                            <TableCell className="text-center font-medium text-stone-500 text-xs">{idx + 1}</TableCell>
                            <TableCell className="font-bold text-stone-850 text-sm">{sub.fullName}</TableCell>
                            <TableCell>
                              <span className={`inline-flex px-2 py-0.5 rounded-md text-[10px] font-semibold border ${isFemale ? "bg-pink-50 text-pink-700 border-pink-200" : "bg-sky-50 text-sky-700 border-sky-200"
                                }`}>
                                {sub.gender || "Nam"}
                              </span>
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center border border-stone-300 rounded-md overflow-hidden bg-white focus-within:ring-2 focus-within:ring-amber-500 focus-within:border-amber-500 transition-all">
                                <span className={`px-3 py-1.5 text-xs font-bold select-none border-r ${isFemale ? "bg-pink-100 text-pink-800 border-pink-300" : "bg-amber-100 text-amber-800 border-amber-300"
                                  }`}>
                                  {prefix}
                                </span>
                                <Input
                                  type="text"
                                  value={suffix}
                                  onChange={(e) => handleDharmaSuffixChange(sub.id, sub.gender, e.target.value)}
                                  placeholder="Nhập tên pháp danh (ví dụ: Đức, Tâm...)"
                                  className="border-0 focus-visible:ring-0 rounded-none text-xs h-8 text-stone-850 font-medium"
                                />
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-stone-100 bg-stone-50/80 flex items-center justify-between">
              <p className="text-xs text-stone-500">
                Tổng số tu sinh quy y: <strong className="text-stone-850">{submissions.length}</strong>
              </p>
              <Button
                onClick={() => setIsDharmaModalOpen(false)}
                className="bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs"
              >
                Hoàn tất & Đóng
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Custom Status */}
      {customStatusModal?.isOpen && (
        <div className="fixed inset-0 !mt-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg max-w-md w-full p-6 space-y-4 shadow-xl animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-base font-bold text-stone-850 flex items-center gap-2">
                <Edit3 className="h-5 w-5 text-primary" />
                Cập Nhật Trạng Thái Tùy Chọn
              </h3>
              <button
                onClick={() => setCustomStatusModal(null)}
                className="text-stone-400 hover:text-stone-600 p-1 rounded-lg"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div>
              <p className="text-xs text-stone-600 mb-2">
                Nhập trạng thái tùy chỉnh cho bản đăng ký của <strong className="text-stone-900">{customStatusModal.fullName}</strong>:
              </p>
              <Input
                type="text"
                placeholder="VD: Đã gọi điện, Đã gửi email, Chờ bổ sung CCCD..."
                value={customStatusModal.customText}
                onChange={(e) =>
                  setCustomStatusModal((prev) =>
                    prev ? { ...prev, customText: e.target.value } : null
                  )
                }
                className="text-xs"
                autoFocus
                onKeyDown={(e) => {
                  if (e.key === "Enter" && customStatusModal.customText.trim()) {
                    handleStatusChange(customStatusModal.submissionId, customStatusModal.customText.trim());
                    setCustomStatusModal(null);
                  }
                }}
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCustomStatusModal(null)}
                className="text-xs"
              >
                Hủy
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  if (!customStatusModal.customText.trim()) return;
                  handleStatusChange(customStatusModal.submissionId, customStatusModal.customText.trim());
                  setCustomStatusModal(null);
                }}
                className="bg-primary hover:bg-primary/90 text-white text-xs font-semibold"
              >
                Lưu Trạng Thái
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Chỉnh Sửa Thông Tin Đăng Ký (Full Edit Submission) */}
      {editingSubmission && (
        <div className="fixed inset-0 !mt-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            {/* Modal Header */}
            <div className="p-4 sm:p-5 border-b border-stone-100 flex items-center justify-between bg-stone-50/80">
              <div>
                <h2 className="text-lg font-bold text-stone-850 flex items-center gap-2">
                  <Edit2 className="h-5 w-5 text-primary" />
                  Chỉnh Sửa Thông Tin Đăng Ký
                </h2>
                <p className="text-xs text-stone-500 mt-0.5">
                  Cập nhật thông tin cho người đăng ký <strong className="text-stone-800">{editingSubmission.fullName}</strong>
                </p>
              </div>
              <button
                onClick={() => setEditingSubmission(null)}
                className="text-stone-400 hover:text-stone-600 p-1.5 hover:bg-stone-200/60 rounded-lg transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Content Form */}
            <form onSubmit={handleSaveSubmissionEdit} className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs font-semibold text-stone-700">Họ và tên *</Label>
                  <Input
                    type="text"
                    required
                    value={editingSubmission.fullName || ""}
                    onChange={(e) => setEditingSubmission({ ...editingSubmission, fullName: e.target.value })}
                    className="text-xs mt-1"
                  />
                </div>

                <div>
                  <Label className="text-xs font-semibold text-stone-700">Số điện thoại *</Label>
                  <Input
                    type="text"
                    required
                    value={editingSubmission.phoneNumber || ""}
                    onChange={(e) => setEditingSubmission({ ...editingSubmission, phoneNumber: e.target.value })}
                    className="text-xs mt-1"
                  />
                </div>

                <div>
                  <Label className="text-xs font-semibold text-stone-700">Pháp danh</Label>
                  <Input
                    type="text"
                    value={editingSubmission.dharmaName || ""}
                    onChange={(e) => setEditingSubmission({ ...editingSubmission, dharmaName: e.target.value })}
                    className="text-xs mt-1"
                  />
                </div>

                <div>
                  <Label className="text-xs font-semibold text-stone-700">Giới tính</Label>
                  <select
                    value={editingSubmission.gender || "Nam"}
                    onChange={(e) => setEditingSubmission({ ...editingSubmission, gender: e.target.value })}
                    className="w-full h-9 border border-stone-200 rounded-md px-3 text-xs bg-white text-stone-800 mt-1"
                  >
                    <option value="Nam">Nam</option>
                    <option value="Nữ">Nữ</option>
                  </select>
                </div>

                <div>
                  <Label className="text-xs font-semibold text-stone-700">Năm sinh</Label>
                  <Input
                    type="number"
                    value={editingSubmission.birthYear || ""}
                    onChange={(e) => setEditingSubmission({ ...editingSubmission, birthYear: e.target.value ? parseInt(e.target.value) : null })}
                    className="text-xs mt-1"
                  />
                </div>

                <div>
                  <Label className="text-xs font-semibold text-stone-700">Số CCCD</Label>
                  <Input
                    type="text"
                    value={editingSubmission.identityCard || ""}
                    onChange={(e) => setEditingSubmission({ ...editingSubmission, identityCard: e.target.value })}
                    className="text-xs mt-1"
                  />
                </div>
              </div>

              <div>
                <Label className="text-xs font-semibold text-stone-700">Địa chỉ</Label>
                <Input
                  type="text"
                  value={editingSubmission.address || ""}
                  onChange={(e) => setEditingSubmission({ ...editingSubmission, address: e.target.value })}
                  className="text-xs mt-1"
                />
              </div>

              {/* Dynamic Custom Fields */}
              {activeCustomFields.length > 0 && (
                <div className="pt-3 border-t border-stone-100 space-y-3">
                  <h4 className="text-xs font-bold text-stone-700 uppercase tracking-wider">Thông tin bổ sung</h4>
                  <div className="grid sm:grid-cols-2 gap-4">
                    {activeCustomFields.map((cf) => {
                      const key = cf.key;
                      return (
                        <div key={key}>
                          <Label className="text-xs font-semibold text-stone-700">{cf.label}</Label>
                          <Input
                            type="text"
                            value={editingSubmission[key] || ""}
                            onChange={(e) => setEditingSubmission({ ...editingSubmission, [key]: e.target.value })}
                            className="text-xs mt-1"
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Buttons */}
              <div className="pt-4 border-t border-stone-100 flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditingSubmission(null)}
                  className="text-xs"
                >
                  Hủy bỏ
                </Button>
                <Button
                  type="submit"
                  disabled={isSavingEdit}
                  className="bg-primary hover:bg-primary/90 text-white font-semibold text-xs"
                >
                  {isSavingEdit ? "Đang lưu..." : "Lưu Thay Đổi"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Submission Confirm Modal */}
      <ConfirmModal
        isOpen={deleteModal.isOpen}
        onClose={() => setDeleteModal((prev) => ({ ...prev, isOpen: false }))}
        onConfirm={confirmDeleteSubmission}
        title="Xác nhận xóa bản đăng ký"
        description="Bạn có chắc chắn muốn xóa bản đăng ký này khỏi hệ thống? Dữ liệu không thể hoàn tác."
        itemName={deleteModal.fullName}
        confirmText="Xác Nhận Xóa"
        cancelText="Hủy Bỏ"
        loading={deleteModal.loading}
        variant="destructive"
      />

      {/* Quy Y Certificate Print Modal */}
      <QuyYPrintModal
        isOpen={isPrintModalOpen}
        onClose={() => setIsPrintModalOpen(false)}
        form={form}
        submissions={submissions}
        selectedSubmissionId={printTargetSubmissionId}
        dharmaSuffixes={dharmaSuffixes}
      />
    </div>
  );
};
