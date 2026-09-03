import React, { useState, useEffect, useMemo } from "react";
import { api } from "@/services/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import {
  CalendarRange,
  Loader2,
  Edit2,
  Trash2,
  Users,
  ImagePlus,
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Bus,
  CreditCard,
  X,
  Search
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";
import { RichTextEditor } from "@/components/RichTextEditor";
import { Toast, type ToastMessage } from "@/components/ui/Toast";

export const RetreatManagement: React.FC = () => {
  const { hasPermission } = useAuth();

  // Retreat list & form state
  const [retreats, setRetreats] = useState<any[]>([]);
  const [loadingRetreats, setLoadingRetreats] = useState(true);
  const [title, setTitle] = useState("");
  const [location, setLocation] = useState("");
  const [cost, setCost] = useState<number>(0);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [departureTime, setDepartureTime] = useState("");
  const [posterUrl, setPosterUrl] = useState("");
  const [pickupPoints, setPickupPoints] = useState("");
  const [quantity, setQuantity] = useState<number>(50);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [retreatCode, setRetreatCode] = useState("");

  const showForm = Boolean(hasPermission("ManageRetreats", "create") || (editingId && hasPermission("ManageRetreats", "update")));
  const [submitting, setSubmitting] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [notes, setNotes] = useState("");

  // Registrations state
  const [selectedRetreat, setSelectedRetreat] = useState<any | null>(null);
  const [registrations, setRegistrations] = useState<any[]>([]);
  const [loadingRegistrations, setLoadingRegistrations] = useState(false);
  const [sortKey, setSortKey] = useState<"stt-asc" | "stt-desc" | "time-desc" | "time-asc">("time-desc");
  const [regSearchQuery, setRegSearchQuery] = useState("");

  // Registration edit modal state
  const [editingReg, setEditingReg] = useState<any | null>(null);
  const [editingRegForm, setEditingRegForm] = useState<{
    fullName: string;
    dharmaName: string;
    phoneNumber: string;
    emergencyPhone: string;
    identityCard: string;
    gender: string;
    birthYear: number;
    pickupPoint: string;
    borrowAoTrang: boolean;
    notes: string;
    status: string;
  }>({
    fullName: "",
    dharmaName: "",
    phoneNumber: "",
    emergencyPhone: "",
    identityCard: "",
    gender: "Nam",
    birthYear: 2000,
    pickupPoint: "",
    borrowAoTrang: false,
    notes: "",
    status: "Registered",
  });

  // Alert Toast & Confirm modal state
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    title: string;
    description: string;
    onConfirm: () => void;
  } | null>(null);

  // Media Library state
  const [mediaList, setMediaList] = useState<any[]>([]);
  const [isMediaOpen, setIsMediaOpen] = useState(false);
  const [uploadingMedia, setUploadingMedia] = useState(false);

  const showToast = (message: string, type: "success" | "error" | "info" = "success") => {
    setToast({ id: Date.now().toString(), message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchMedia = async () => {
    try {
      const data = await api.media.getAll();
      setMediaList(data);
    } catch (err) {
      console.error("Error loading media files", err);
    }
  };

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingMedia(true);
    try {
      const result = await api.media.upload(file, "posts");
      showToast("Tải ảnh lên thành công!");
      fetchMedia();
      setPosterUrl(result.url);
    } catch (err) {
      console.error("Error uploading file", err);
      showToast("Lỗi khi tải file lên!", "error");
    } finally {
      setUploadingMedia(false);
    }
  };

  useEffect(() => {
    if (isMediaOpen) {
      fetchMedia();
    }
  }, [isMediaOpen]);

  const fetchRetreats = async () => {
    setLoadingRetreats(true);
    try {
      const data = await api.retreats.getAll();
      setRetreats(data);
    } catch (err) {
      console.error("Error loading retreats", err);
    } finally {
      setLoadingRetreats(false);
    }
  };

  const fetchRegistrations = async (retreatId: string) => {
    setLoadingRegistrations(true);
    try {
      const data = await api.retreats.getRegistrations(retreatId);
      setRegistrations(data);
    } catch (err) {
      console.error("Error loading registrations", err);
    } finally {
      setLoadingRegistrations(false);
    }
  };

  useEffect(() => {
    fetchRetreats();
  }, []);

  const sortedRegistrations = useMemo(() => {
    let list = [...registrations];

    if (regSearchQuery.trim()) {
      const q = regSearchQuery.trim().toLowerCase();
      list = list.filter((reg) => {
        const name = (reg.member?.fullName || reg.fullName || "").toLowerCase();
        const dharma = (reg.member?.dharmaName || reg.dharmaName || "").toLowerCase();
        const phone = (reg.member?.phoneNumber || reg.phoneNumber || "").toLowerCase();
        const cccd = (reg.member?.identityCard || reg.identityCard || "").toLowerCase();
        const pickup = (reg.pickupPoint || "").toLowerCase();
        const stt = (reg.registrationNumber || "").toString();

        return name.includes(q) || dharma.includes(q) || phone.includes(q) || cccd.includes(q) || pickup.includes(q) || stt.includes(q);
      });
    }

    if (sortKey === "stt-asc") {
      return list.sort((a, b) => (a.registrationNumber || 0) - (b.registrationNumber || 0));
    }
    if (sortKey === "stt-desc") {
      return list.sort((a, b) => (b.registrationNumber || 0) - (a.registrationNumber || 0));
    }
    if (sortKey === "time-asc") {
      return list.sort((a, b) => new Date(a.registrationTime).getTime() - new Date(b.registrationTime).getTime());
    }
    return list.sort((a, b) => new Date(b.registrationTime).getTime() - new Date(a.registrationTime).getTime());
  }, [registrations, sortKey, regSearchQuery]);

  const registrationStats = useMemo(() => {
    if (!registrations || registrations.length === 0) {
      return {
        total: 0,
        paidCount: 0,
        unpaidCount: 0,
        confirmedAttending: 0,
        cancelledCount: 0,
        pendingCount: 0,
        groupTravelCount: 0,
      };
    }

    const total = registrations.length;
    const paidCount = registrations.filter(
      (r) => r.status === "PaidRegistered" || r.status === "ConfirmedAttending" || r.status === "ConfirmedNotAttendingRefunded"
    ).length;
    const unpaidCount = registrations.filter((r) => r.status === "Registered").length;
    const confirmedAttending = registrations.filter(
      (r) => r.status === "ConfirmedAttending" || r.status === "Approved" || r.status === "PaidRegistered"
    ).length;
    const cancelledCount = registrations.filter(
      (r) =>
        r.status === "Cancelled" ||
        r.status === "ConfirmedNotAttending" ||
        r.status === "ConfirmedNotAttendingNotRefunded" ||
        r.status === "ConfirmedNotAttendingRefunded"
    ).length;
    const pendingCount = registrations.filter((r) => r.status === "PendingConfirmation" || r.status === "Registered").length;
    const groupTravelCount = registrations.filter((r) => {
      const p = (r.pickupPoint || "").toLowerCase().trim();
      return p.includes("vạn đức") || p.includes("van duc") || p.includes("chùa") || p.includes("trạm");
    }).length;

    return {
      total,
      paidCount,
      unpaidCount,
      confirmedAttending,
      cancelledCount,
      pendingCount,
      groupTravelCount,
    };
  }, [registrations]);

  const handleOpenEditRegModal = (reg: any) => {
    setEditingReg(reg);
    setEditingRegForm({
      fullName: reg.member?.fullName || reg.fullName || "",
      dharmaName: reg.member?.dharmaName || reg.dharmaName || "",
      phoneNumber: reg.member?.phoneNumber || reg.phoneNumber || "",
      emergencyPhone: reg.member?.emergencyPhone || "",
      identityCard: reg.member?.identityCard || reg.identityCard || "",
      gender: reg.member?.gender || reg.gender || "Nam",
      birthYear: reg.member?.birthYear || reg.birthYear || 2000,
      pickupPoint: reg.pickupPoint || "",
      borrowAoTrang: reg.borrowAoTrang || false,
      notes: reg.notes || "",
      status: reg.status || "Registered",
    });
  };

  const handleSaveRegEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingReg) return;
    try {
      await api.retreats.updateRegistration(editingReg.id, editingRegForm);
      showToast("Cập nhật thông tin đăng ký thành công!", "success");
      setEditingReg(null);
      if (selectedRetreat) {
        fetchRegistrations(selectedRetreat.id);
        fetchRetreats();
      }
    } catch (err: any) {
      showToast(err.message || "Không thể cập nhật thông tin.", "error");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !location.trim() || !startDate || !endDate || !departureTime.trim() || !pickupPoints.trim()) return;

    setSubmitting(true);
    const formatLocalStr = (dStr: string) => {
      return dStr.includes("T") && dStr.split(":").length === 2 ? `${dStr}:00` : dStr;
    };

    const retreatData = {
      title,
      location,
      cost,
      startDate: formatLocalStr(startDate),
      endDate: formatLocalStr(endDate),
      departureTime,
      posterUrl,
      pickupPoints,
      quantity,
      isActive,
      notes,
      retreatCode: retreatCode.trim() || null,
    };

    try {
      if (editingId) {
        await api.retreats.update(editingId, retreatData);
        showToast("Cập nhật khóa tu thành công!");
      } else {
        await api.retreats.create(retreatData);
        showToast("Khởi tạo khóa tu và sự kiện tương ứng thành công!");
      }
      resetForm();
      fetchRetreats();
    } catch (err) {
      console.error("Error saving retreat", err);
      showToast("Lỗi khi lưu khóa tu!", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (retreat: any) => {
    setEditingId(retreat.id);
    setTitle(retreat.title);
    setLocation(retreat.location);
    setCost(retreat.cost);

    const toLocalISO = (dStr: string) => {
      const dObj = new Date(dStr);
      const offset = dObj.getTimezoneOffset() * 60000;
      return new Date(dObj.getTime() - offset).toISOString().slice(0, 16);
    };

    setStartDate(toLocalISO(retreat.startDate));
    setEndDate(toLocalISO(retreat.endDate));
    setDepartureTime(retreat.departureTime);
    setPosterUrl(retreat.posterUrl || "");
    setPickupPoints(retreat.pickupPoints);
    setQuantity(retreat.quantity);
    setIsActive(retreat.isActive !== false);
    setNotes(retreat.notes || "");
    setRetreatCode(retreat.retreatCode || retreat.RetreatCode || "");
  };

  const handleDelete = (id: string) => {
    setConfirmDialog({
      isOpen: true,
      title: "Xác nhận xóa khóa tu",
      description: "Bạn có chắc chắn muốn xóa khóa tu này? Các sự kiện liên kết và toàn bộ lượt đăng ký tham gia sẽ bị xóa vĩnh viễn.",
      onConfirm: async () => {
        try {
          await api.retreats.delete(id);
          if (selectedRetreat?.id === id) setSelectedRetreat(null);
          showToast("Xóa khóa tu học thành công!");
          fetchRetreats();
        } catch (err) {
          console.error("Error deleting retreat", err);
          showToast("Lỗi khi xóa khóa tu!", "error");
        }
      },
    });
  };

  const handleToggleRegistrationOpen = async (retreat: any) => {
    try {
      const updated = {
        title: retreat.title,
        location: retreat.location,
        cost: retreat.cost,
        startDate: retreat.startDate,
        endDate: retreat.endDate,
        departureTime: retreat.departureTime,
        posterUrl: retreat.posterUrl,
        pickupPoints: retreat.pickupPoints,
        quantity: retreat.quantity,
        isActive: retreat.isActive === false ? true : false,
        notes: retreat.notes,
        retreatCode: retreat.retreatCode || retreat.RetreatCode || null,
      };
      await api.retreats.update(retreat.id, updated);
      showToast(
        updated.isActive
          ? "Đã mở lại link đăng ký trực tuyến!"
          : "Đã chốt danh sách, đóng link đăng ký trực tuyến!",
        "success"
      );
      fetchRetreats();
    } catch (err) {
      console.error("Error toggling registration status", err);
      showToast("Lỗi khi thay đổi trạng thái link đăng ký!", "error");
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setTitle("");
    setLocation("");
    setCost(0);
    setStartDate("");
    setEndDate("");
    setDepartureTime("");
    setPosterUrl("");
    setQuantity(50);
    setIsActive(true);
    setNotes("");
    setRetreatCode("");
  };

  const handleDeleteRegistration = (regId: string) => {
    setConfirmDialog({
      isOpen: true,
      title: "Xác nhận xóa đăng ký",
      description: "Bạn có chắc chắn muốn xóa lượt đăng ký này của học viên?",
      onConfirm: async () => {
        try {
          await api.retreats.deleteRegistration(regId);
          showToast("Xóa lượt đăng ký thành công!");
          if (selectedRetreat) {
            fetchRegistrations(selectedRetreat.id);
            fetchRetreats();
          }
        } catch (err) {
          console.error("Error deleting registration", err);
          showToast("Lỗi khi xóa lượt đăng ký!", "error");
        }
      },
    });
  };

  const formatDateTime = (dStr?: string) => {
    if (!dStr) return "—";
    try {
      const d = new Date(dStr);
      const day = String(d.getDate()).padStart(2, "0");
      const month = String(d.getMonth() + 1).padStart(2, "0");
      const year = d.getFullYear();
      const hours = String(d.getHours()).padStart(2, "0");
      const minutes = String(d.getMinutes()).padStart(2, "0");
      return `${day}/${month}/${year} ${hours}:${minutes}`;
    } catch {
      return dStr;
    }
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden font-sans space-y-6">
      {/* Toast Alert */}
      <Toast toast={toast} onClose={() => setToast(null)} />

      {/* Confirm Dialog */}
      {confirmDialog?.isOpen && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 animate-in fade-in duration-200 p-4">
          <Card className="w-full max-w-sm bg-white border border-stone-200 shadow-xl p-5">
            <CardHeader className="p-0 pb-3">
              <CardTitle className="text-base font-bold text-neutral-800">{confirmDialog.title}</CardTitle>
              <CardDescription className="text-xs mt-1 leading-relaxed">{confirmDialog.description}</CardDescription>
            </CardHeader>
            <CardContent className="p-0 pt-4 flex justify-end gap-2">
              <Button size="sm" variant="outline" onClick={() => setConfirmDialog(null)}>
                Hủy
              </Button>
              <Button
                size="sm"
                className="bg-rose-600 hover:bg-rose-700 text-white font-medium text-xs"
                onClick={() => {
                  confirmDialog.onConfirm();
                  setConfirmDialog(null);
                }}
              >
                Xác nhận
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Media Library Dialog */}
      {isMediaOpen && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 animate-in fade-in duration-250 p-4">
          <Card className="w-full max-w-2xl bg-white border border-stone-200 shadow-2xl p-6 flex flex-col max-h-[85vh] overflow-hidden">
            <CardHeader className="p-0 pb-4 border-b shrink-0">
              <CardTitle className="text-lg font-bold text-neutral-800 flex items-center gap-2">
                <ImagePlus className="h-5 w-5 text-primary" /> Thư viện Media
              </CardTitle>
              <CardDescription className="text-xs">
                Chọn hình ảnh có sẵn hoặc tải ảnh mới từ máy tính của bạn để làm ảnh bìa khóa tu.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0 py-4 flex-1 overflow-y-auto min-h-0 flex flex-col gap-4">
              <div className="flex items-center gap-3 shrink-0">
                <input type="file" id="media-file-retreat" accept="image/*" onChange={handleUploadFile} className="hidden" />
                <Button
                  type="button"
                  onClick={() => document.getElementById("media-file-retreat")?.click()}
                  className="bg-primary hover:bg-primary/90 text-white text-xs flex items-center gap-1.5"
                  disabled={uploadingMedia}
                >
                  {uploadingMedia ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ImagePlus className="h-3.5 w-3.5" />}
                  Tải ảnh từ máy tính
                </Button>
                <span className="text-[11px] text-stone-400">Định dạng hỗ trợ: JPG, PNG, GIF, WebP.</span>
              </div>

              {mediaList.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center py-10 border border-dashed rounded-lg bg-stone-50 text-stone-400 text-xs">
                  Thư viện chưa có hình ảnh nào. Hãy tải lên ảnh đầu tiên của bạn!
                </div>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                  {mediaList.map((media, idx) => (
                    <div
                      key={idx}
                      onClick={() => {
                        setPosterUrl(media.url);
                        setIsMediaOpen(false);
                      }}
                      className={cn(
                        "group relative aspect-video border rounded-lg overflow-hidden cursor-pointer hover:border-primary transition-all",
                        posterUrl === media.url ? "ring-2 ring-primary border-primary" : "border-stone-200"
                      )}
                    >
                      <img src={media.url} alt={media.fileName} className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity text-white text-[10px] font-semibold">
                        Chọn ảnh
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
            <CardContent className="p-0 pt-4 border-t shrink-0 flex justify-end gap-2">
              <Button size="sm" variant="outline" onClick={() => setIsMediaOpen(false)}>
                Đóng
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      {selectedRetreat ? (
        /* View registrations for selected retreat */
        <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
          <Card className="border border-stone-200 bg-white flex-1 min-h-0 flex flex-col overflow-hidden shadow-xs rounded-2xl">
            <CardHeader className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 shrink-0 px-4 py-3 bg-stone-50/70 border-b border-stone-200">
              <div>
                <CardTitle className="text-sm font-bold text-stone-900 flex items-center gap-2">
                  <Users className="h-4 w-4 text-emerald-600" />
                  <span>{selectedRetreat.title}</span>
                </CardTitle>
                <CardDescription className="text-xs text-stone-500 mt-0.5">
                  Đã đăng ký: {registrations.length} tu sinh • Tối đa: {selectedRetreat.quantity || "Không giới hạn"}
                </CardDescription>
              </div>

              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                <div className="relative w-full sm:w-60">
                  <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
                  <Input
                    type="text"
                    placeholder="Tìm theo tên, pháp danh, CCCD..."
                    value={regSearchQuery}
                    onChange={(e) => setRegSearchQuery(e.target.value)}
                    className="pl-9 h-9 text-xs w-full bg-white border-stone-300 rounded-xl font-medium"
                  />
                  {regSearchQuery && (
                    <button onClick={() => setRegSearchQuery("")} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600">
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => fetchRegistrations(selectedRetreat.id)}
                  disabled={loadingRegistrations}
                  className="h-9 px-3 text-xs font-bold border-stone-300 text-stone-700 hover:bg-stone-100 rounded-xl flex items-center gap-1.5 shadow-xs"
                >
                  <Loader2 className={`h-3.5 w-3.5 ${loadingRegistrations ? "animate-spin text-emerald-600" : "text-stone-500"}`} />
                  <span className="hidden sm:inline">Tải lại</span>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedRetreat(null)}
                  className="h-9 text-xs font-bold border-stone-300 text-stone-700 hover:bg-stone-100 rounded-xl flex items-center gap-1.5 shadow-xs"
                >
                  <ArrowLeft className="h-4 w-4" /> Quay lại
                </Button>
              </div>
            </CardHeader>

            <div className="p-3 mb-3 bg-stone-50/50 border-b border-stone-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-1.5">
                <select
                  value={sortKey}
                  onChange={(e) => setSortKey(e.target.value as any)}
                  className="text-xs border border-stone-200 rounded-sm px-2.5 py-1.5 bg-white text-stone-700 outline-none focus:ring-1 focus:ring-primary focus:border-primary font-medium"
                >
                  <option value="time-desc">Thời gian đăng ký mới nhất</option>
                  <option value="time-asc">Thời gian đăng ký cũ nhất</option>
                  <option value="stt-asc">Số thứ tự tăng dần (STT)</option>
                  <option value="stt-desc">Số thứ tự giảm dần (STT)</option>
                </select>
              </div>
            </div>

            {/* Stat blocks for retreat registrations */}
            <div className={`grid grid-cols-2 sm:grid-cols-4 ${selectedRetreat?.cost > 0 ? "lg:grid-cols-5" : "lg:grid-cols-4"} gap-3 px-6 pb-4`}>
              <div className="bg-stone-50 rounded-xl p-3.5 border border-stone-200/80 flex items-center gap-3">
                <div className="p-2.5 bg-blue-100/80 text-blue-700 rounded-lg shrink-0">
                  <Users className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider">Tổng Đăng Ký</p>
                  <div className="flex items-baseline gap-1 mt-0.5">
                    <span className="text-xl font-bold text-stone-850">{registrationStats.total}</span>
                    <span className="text-xs text-stone-400">/ {selectedRetreat.quantity || "∞"}</span>
                  </div>
                </div>
              </div>

              {selectedRetreat?.cost > 0 && (
                <div className="bg-sky-50/60 rounded-xl p-3.5 border border-sky-200/70 flex items-center gap-3">
                  <div className="p-2.5 bg-sky-100 text-sky-700 rounded-lg shrink-0">
                    <CreditCard className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold text-sky-800 uppercase tracking-wider">Đã Thanh Toán</p>
                    <p className="text-xl font-bold text-sky-700 mt-0.5">
                      {registrationStats.paidCount} <span className="text-xs italic text-stone-400 font-light">→ Chưa đóng phí: {registrationStats.unpaidCount}</span>
                    </p>
                  </div>
                </div>
              )}

              <div className="bg-emerald-50/60 rounded-xl p-3.5 border border-emerald-200/70 flex items-center gap-3">
                <div className="p-2.5 bg-emerald-100 text-emerald-700 rounded-lg shrink-0">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-emerald-800 uppercase tracking-wider">Xác Nhận Đi</p>
                  <p className="text-xl font-bold text-emerald-700 mt-0.5">{registrationStats.confirmedAttending}</p>
                </div>
              </div>

              <div className="bg-rose-50/60 rounded-xl p-3.5 border border-rose-200/70 flex items-center gap-3">
                <div className="p-2.5 bg-rose-100 text-rose-700 rounded-lg shrink-0">
                  <XCircle className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-rose-800 uppercase tracking-wider">Đã Hủy / Không Đi</p>
                  <p className="text-xl font-bold text-rose-700 mt-0.5">{registrationStats.cancelledCount}</p>
                </div>
              </div>

              <div className="bg-amber-50/60 rounded-xl p-3.5 border border-amber-200/70 flex items-center gap-3">
                <div className="p-2.5 bg-amber-100 text-amber-800 rounded-lg shrink-0">
                  <Bus className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-amber-900 uppercase tracking-wider">Đi Cùng Đoàn</p>
                  <p className="text-xl font-bold text-amber-800 mt-0.5">{registrationStats.groupTravelCount}</p>
                </div>
              </div>
            </div>

            <CardContent className="flex-1 overflow-hidden p-0 px-4 flex flex-col mb-4">
              {loadingRegistrations ? (
                <div className="py-20 text-center text-stone-400 text-sm animate-pulse flex-1 flex items-center justify-center">
                  Đang tải danh sách đăng ký...
                </div>
              ) : registrations.length === 0 ? (
                <div className="py-20 text-center text-stone-400 text-sm flex-1 flex items-center justify-center">
                  Chưa có học viên nào đăng ký khóa tu này.
                </div>
              ) : (
                <div className="flex-1 overflow-y-auto border border-stone-100 rounded-lg relative">
                  <Table wrapperClassName="overflow-visible">
                    <TableHeader className="sticky top-0 bg-stone-100/90 z-10 shadow-xs">
                      <TableRow className="h-10">
                        <TableHead className="text-[11px] font-bold text-stone-700 uppercase tracking-wider text-center w-20">STT</TableHead>
                        <TableHead className="text-[11px] font-bold text-stone-700 uppercase tracking-wider">Họ tên & Thông tin</TableHead>
                        <TableHead className="text-[11px] font-bold text-stone-700 uppercase tracking-wider">Pháp danh</TableHead>
                        <TableHead className="text-[11px] font-bold text-stone-700 uppercase tracking-wider">Liên hệ</TableHead>
                        <TableHead className="text-[11px] font-bold text-stone-700 uppercase tracking-wider">Điểm đón & Ghi chú</TableHead>
                        <TableHead className="text-[11px] font-bold text-stone-700 uppercase tracking-wider">Thời gian đăng ký</TableHead>
                        <TableHead className="text-[11px] font-bold text-stone-700 uppercase tracking-wider">Trạng thái</TableHead>
                        <TableHead className="text-[11px] font-bold text-stone-700 uppercase tracking-wider text-right">Thao tác</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {sortedRegistrations.map((reg) => (
                        <TableRow key={reg.id}>
                          <TableCell className="text-center font-bold text-stone-700 bg-stone-50/50">#{reg.registrationNumber}</TableCell>
                          <TableCell className="font-semibold text-sm text-stone-850">
                            <div>{reg.member?.fullName || reg.fullName}</div>
                            {(reg.member?.birthYear || reg.member?.gender || reg.member?.identityCard) && (
                              <div className="text-[11px] text-stone-500 font-normal mt-0.5">
                                {reg.member?.birthYear && `${reg.member.birthYear} • `}
                                {reg.member?.gender && `${reg.member.gender} • `}
                                {reg.member?.identityCard && `CCCD: ${reg.member.identityCard}`}
                              </div>
                            )}
                          </TableCell>
                          <TableCell className="text-xs text-stone-600 font-medium">{reg.member?.dharmaName || reg.dharmaName || "—"}</TableCell>
                          <TableCell className="text-xs text-stone-500">
                            <div>{reg.member?.phoneNumber || reg.phoneNumber}</div>
                            {reg.member?.emergencyPhone && <div className="text-[11px] text-rose-500 font-normal mt-0.5">KC: {reg.member.emergencyPhone}</div>}
                          </TableCell>
                          <TableCell className="text-xs font-semibold text-primary">
                            <div>{reg.pickupPoint}</div>
                            <div className="flex items-center gap-1.5 mt-0.5 font-normal text-[11px] text-stone-500">
                              {reg.borrowAoTrang && <span className="bg-amber-100 text-amber-700 px-1.5 rounded-sm">Mượn áo tràng</span>}
                              {reg.notes && (
                                <span className="truncate max-w-[120px]" title={reg.notes}>
                                  Ghi chú: {reg.notes}
                                </span>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="text-xs text-stone-500">{formatDateTime(reg.registrationTime)}</TableCell>
                          <TableCell>
                            {(() => {
                              const statusMap: Record<string, { label: string; color: string }> = {
                                PendingConfirmation: { label: "Chưa xác nhận", color: "bg-amber-50 text-amber-700 border-amber-200" },
                                ConfirmedAttending: { label: "Đã xác nhận tham gia", color: "bg-emerald-50 text-emerald-700 border-emerald-200" },
                                ConfirmedNotAttending: { label: "Đã xác nhận không tham gia", color: "bg-rose-50 text-rose-700 border-rose-200" },
                                Registered: { label: "Đăng ký, chưa đóng phí", color: "bg-sky-50 text-sky-700 border-sky-200" },
                                PaidRegistered: { label: "Đã đăng ký và thanh toán", color: "bg-blue-50 text-blue-700 border-blue-200" },
                                ConfirmedNotAttendingNotRefunded: { label: "Không tham gia (chưa hoàn tiền)", color: "bg-orange-50 text-orange-700 border-orange-200" },
                                ConfirmedNotAttendingRefunded: { label: "Không tham gia (đã hoàn tiền)", color: "bg-stone-50 text-stone-600 border-stone-200" },
                                Approved: { label: "Đã duyệt", color: "bg-emerald-50 text-emerald-700 border-emerald-200" },
                                Cancelled: { label: "Đã hủy", color: "bg-rose-50 text-rose-700 border-rose-200" },
                              };
                              const s = statusMap[reg.status] || { label: reg.status, color: "bg-stone-50 text-stone-600 border-stone-200" };
                              return <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold border ${s.color}`}>{s.label}</span>;
                            })()}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex gap-1 justify-end items-center">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleOpenEditRegModal(reg)}
                                className="h-7 px-2.5 bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100 rounded-lg text-xs font-bold"
                              >
                                <Edit2 className="h-3 w-3 mr-1" /> Sửa
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleDeleteRegistration(reg.id)}
                                className="h-7 px-2.5 bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100 rounded-lg text-xs font-bold"
                              >
                                <Trash2 className="h-3 w-3 mr-1" /> Xóa
                              </Button>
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
      ) : (
        /* Retreat CRUD List and Form */
        <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
          <div className={showForm ? "flex flex-col lg:grid lg:grid-cols-3 gap-5 flex-1 min-h-0 overflow-hidden" : "flex flex-1 min-h-0 flex flex-col overflow-hidden"}>
            {showForm && (
              <Card className={cn("border border-stone-200 bg-white flex-1 lg:h-full min-h-0 flex flex-col justify-between transition-all duration-300 overflow-hidden", editingId ? "ring-2 ring-inset ring-primary shadow-md" : "")}>
                <div className="flex flex-col flex-1 overflow-hidden">
                  <CardHeader className="shrink-0 pb-4">
                    <CardTitle className="font-heading text-lg text-neutral-800 flex items-center gap-1.5">
                      <CalendarRange className="h-5 w-5 text-primary" />
                      {editingId ? "Cập Nhật Khóa Tu" : "Tạo Khóa Tu"}
                    </CardTitle>
                    <CardDescription className="text-xs">Thiết lập khóa tu mới, khóa tu sẽ tự động khởi tạo và cho phép tu sinh đăng ký tham gia.</CardDescription>
                  </CardHeader>
                  <form onSubmit={handleSubmit} className="flex-1 flex flex-col justify-between overflow-hidden">
                    <CardContent className="space-y-4 overflow-y-auto pb-4">
                      <div className="grid grid-cols-3 gap-4">
                        <div className="col-span-2 space-y-1.5">
                          <Label htmlFor="r-title">Tên khóa tu</Label>
                          <Input id="r-title" placeholder="VD: Khóa tu vui trong ánh đạo..." value={title} onChange={(e) => setTitle(e.target.value)} required />
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor="r-code">Mã khóa tu</Label>
                          <Input id="r-code" placeholder="VD: KT26..." value={retreatCode} onChange={(e) => setRetreatCode(e.target.value)} />
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="r-loc">Địa điểm tổ chức</Label>
                        <Input id="r-loc" placeholder="VD: Chùa Vạn Đức..." value={location} onChange={(e) => setLocation(e.target.value)} required />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <Label htmlFor="r-cost">Chi phí (VND)</Label>
                          <Input id="r-cost" type="number" min={0} value={cost} onChange={(e) => setCost(Number(e.target.value))} required />
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor="r-qty">Số lượng (người)</Label>
                          <Input id="r-qty" type="number" min={1} value={quantity} onChange={(e) => setQuantity(Number(e.target.value))} required />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <Label htmlFor="r-start">Ngày bắt đầu</Label>
                          <Input id="r-start" type="datetime-local" value={startDate} onChange={(e) => setStartDate(e.target.value)} required />
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor="r-end">Ngày kết thúc</Label>
                          <Input id="r-end" type="datetime-local" value={endDate} onChange={(e) => setEndDate(e.target.value)} required />
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="r-dept">Thời gian khởi hành</Label>
                        <Input id="r-dept" placeholder="VD: 05:00 AM tại Chùa Vạn Đức" value={departureTime} onChange={(e) => setDepartureTime(e.target.value)} required />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="r-pick">Danh sách điểm đón (ngăn cách bằng dấu "|" )</Label>
                        <Input id="r-pick" placeholder="VD: Chùa Vạn Đức | Long xuyên | Tự túc" value={pickupPoints} onChange={(e) => setPickupPoints(e.target.value)} required />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="r-poster">Poster/Thumbnail URL (Ảnh bìa)</Label>
                        <div className="flex gap-2">
                          <Input id="r-poster" placeholder="https://example.com/poster.jpg" value={posterUrl} onChange={(e) => setPosterUrl(e.target.value)} className="flex-1" />
                          <Button type="button" variant="outline" onClick={() => setIsMediaOpen(true)} className="shrink-0 text-xs flex items-center gap-1">
                            <ImagePlus className="h-4 w-4 text-stone-500" />
                            Chọn từ Media
                          </Button>
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold text-stone-700">Mô tả / Lưu ý khóa tu (Hỗ trợ HTML)</Label>
                        <div className="border border-stone-200 rounded-md p-1 min-h-[150px] bg-white">
                          <RichTextEditor value={notes} onChange={(val) => setNotes(val)} placeholder="Nhập thông tin lưu ý hoặc nội dung mô tả khóa tu..." />
                        </div>
                      </div>
                      <div className="bg-stone-50 border border-stone-200 rounded-xl p-3 space-y-1">
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            id="r-active"
                            checked={isActive}
                            onChange={(e) => setIsActive(e.target.checked)}
                            className="h-4 w-4 rounded border-stone-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                          />
                          <Label htmlFor="r-active" className="text-xs font-bold text-stone-800 cursor-pointer">
                            Mở link đăng ký trực tuyến (Active)
                          </Label>
                        </div>
                        <p className="text-[11px] text-stone-500 pl-6 leading-relaxed">
                          Bỏ chọn để chốt danh sách, đóng link đăng ký trên website. Ban tổ chức vẫn điểm danh, chia nhóm và mượn áo tràng bình thường cho đến khi kết thúc khóa tu.
                        </p>
                      </div>
                    </CardContent>
                    <CardContent className="p-4 pt-3 border-t shrink-0 flex gap-2">
                      <Button type="submit" className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl h-9 shadow-xs" disabled={submitting}>
                        {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : editingId ? "Cập nhật" : "Khởi tạo"}
                      </Button>
                      {editingId && (
                        <Button type="button" variant="outline" onClick={resetForm} className="text-xs font-bold rounded-xl h-9 border-stone-300">
                          Hủy
                        </Button>
                      )}
                    </CardContent>
                  </form>
                </div>
              </Card>
            )}

            <Card className={cn("border border-stone-200 bg-white flex flex-col flex-1 lg:h-full min-h-0 overflow-hidden shadow-xs rounded-2xl", showForm ? "lg:col-span-2" : "")}>
              <CardHeader className="bg-stone-50/70 border-b border-stone-200 px-4 py-3 shrink-0 flex flex-row items-center justify-between">
                <div className="flex items-center gap-2">
                  <CalendarRange className="h-4 w-4 text-emerald-600" />
                  <CardTitle className="text-sm font-bold text-stone-900">Danh Sách Khóa Tu Học ({retreats.length})</CardTitle>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={fetchRetreats}
                  disabled={loadingRetreats}
                  className="h-9 px-3 text-xs font-bold border-stone-300 text-stone-700 hover:bg-stone-100 rounded-xl flex items-center gap-1.5 shadow-xs shrink-0"
                >
                  <Loader2 className={`h-3.5 w-3.5 ${loadingRetreats ? "animate-spin text-emerald-600" : "text-stone-500"}`} />
                  <span className="hidden sm:inline">Tải lại</span>
                </Button>
              </CardHeader>
              <CardContent className="flex-1 min-h-0 overflow-hidden p-4 flex flex-col">
                {loadingRetreats ? (
                  <div className="py-20 text-center text-stone-400 text-sm animate-pulse flex-1 flex items-center justify-center">
                    Đang tải danh sách khóa tu...
                  </div>
                ) : retreats.length === 0 ? (
                  <div className="py-12 text-center text-stone-400 text-sm flex-1 flex flex-col items-center justify-center gap-4">
                    <img src="/images/404.png" alt="Không tìm thấy" className="max-w-[300px] h-auto opacity-75 object-contain" />
                    <span>Chưa có khóa tu nào được tạo.</span>
                  </div>
                ) : (
                  <div className="h-full overflow-y-auto border border-stone-200 rounded-xl relative">
                    <Table>
                      <TableHeader className="sticky top-0 bg-stone-100/95 z-20 border-b border-stone-200 shadow-xs">
                        <TableRow className="h-10">
                          <TableHead className="text-[11px] font-extrabold text-stone-700 uppercase tracking-wider">Tên khóa tu</TableHead>
                          <TableHead className="text-[11px] font-extrabold text-stone-700 uppercase tracking-wider text-center">Thời gian</TableHead>
                          <TableHead className="text-[11px] font-extrabold text-stone-700 uppercase tracking-wider text-center">Chi phí</TableHead>
                          <TableHead className="text-[11px] font-extrabold text-stone-700 uppercase tracking-wider text-center">Tham gia</TableHead>
                          <TableHead className="text-[11px] font-extrabold text-stone-700 uppercase tracking-wider text-center">Trạng thái</TableHead>
                          <TableHead className="text-[11px] font-extrabold text-stone-700 uppercase tracking-wider text-center">Cho phép ĐK</TableHead>
                          <TableHead className="text-[11px] font-extrabold text-stone-700 uppercase tracking-wider text-right w-28">Thao tác</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {retreats.map((retreat) => {
                          const now = new Date();
                          const start = new Date(retreat.startDate);
                          const end = new Date(retreat.endDate);
                          let statusLabel = "Chưa bắt đầu";
                          let statusClass = "bg-sky-50 text-sky-700 border-sky-100";

                          if (now > end) {
                            statusLabel = "Đã kết thúc";
                            statusClass = "bg-stone-100 text-stone-500 border-stone-200";
                          } else if (now >= start && now <= end) {
                            statusLabel = "Đang diễn ra";
                            statusClass = "bg-emerald-50 text-emerald-700 border-emerald-150";
                          }

                          return (
                            <TableRow key={retreat.id} className="hover:bg-emerald-50/40 text-xs transition-colors border-b border-stone-100">
                              <TableCell className="font-bold text-stone-900 max-w-[180px] truncate">
                                <div>{retreat.title}</div>
                                {(retreat.retreatCode || retreat.RetreatCode) && (
                                  <div className="text-[10px] text-stone-400 font-normal mt-0.5">
                                    Mã: <span className="font-bold text-primary">{retreat.retreatCode || retreat.RetreatCode}</span>
                                  </div>
                                )}
                              </TableCell>
                              <TableCell className="text-xs text-stone-500 text-center">{new Date(retreat.startDate).toLocaleDateString("vi-VN")}</TableCell>
                              <TableCell className="text-xs font-semibold text-stone-700 text-center">
                                {retreat.cost === 0 ? "Miễn phí" : `${retreat.cost.toLocaleString("vi-VN")} đ`}
                              </TableCell>
                              <TableCell className="text-xs text-center">
                                <Button
                                  variant="link"
                                  className="p-0 h-auto font-bold text-emerald-700 hover:underline text-xs"
                                  onClick={() => {
                                    setSelectedRetreat(retreat);
                                    fetchRegistrations(retreat.id);
                                  }}
                                >
                                  {retreat.registeredCount} / {retreat.quantity}
                                </Button>
                              </TableCell>
                              <TableCell className="text-xs text-center">
                                <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold border ${statusClass}`}>{statusLabel}</span>
                              </TableCell>
                              <TableCell className="text-xs text-center">
                                {hasPermission("ManageRetreats", "update") ? (
                                  <button
                                    type="button"
                                    onClick={() => handleToggleRegistrationOpen(retreat)}
                                    title={retreat.isActive !== false ? "Bấm để chốt danh sách (đóng link đăng ký)" : "Bấm để mở lại link đăng ký trực tuyến"}
                                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold border transition-all hover:scale-105 active:scale-95 cursor-pointer shadow-2xs ${
                                      retreat.isActive !== false
                                        ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                                        : "bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100"
                                    }`}
                                  >
                                    <span className={`w-1.5 h-1.5 rounded-full ${retreat.isActive !== false ? "bg-emerald-500 animate-pulse" : "bg-amber-500"}`} />
                                    {retreat.isActive !== false ? "Mở ĐK" : "Chốt ĐK"}
                                  </button>
                                ) : (
                                  <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${retreat.isActive !== false ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-amber-50 text-amber-800 border-amber-200"}`}>
                                    <span className={`w-1.5 h-1.5 rounded-full ${retreat.isActive !== false ? "bg-emerald-500" : "bg-amber-500"}`} />
                                    {retreat.isActive !== false ? "Mở ĐK" : "Chốt ĐK"}
                                  </span>
                                )}
                              </TableCell>
                              <TableCell className="text-right">
                                <div className="flex gap-1 justify-end">
                                  {hasPermission("ManageRetreats", "update") && (
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => handleEdit(retreat)}
                                      className="h-7 px-2.5 bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100 rounded-lg text-xs font-bold"
                                    >
                                      <Edit2 className="h-3 w-3 mr-1" /> Sửa
                                    </Button>
                                  )}
                                  {hasPermission("ManageRetreats", "delete") && (
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => handleDelete(retreat.id)}
                                      className="h-7 px-2.5 bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100 rounded-lg text-xs font-bold"
                                    >
                                      <Trash2 className="h-3 w-3 mr-1" /> Xóa
                                    </Button>
                                  )}
                                </div>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* Full Edit Registration Modal */}
      {editingReg && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="p-4 sm:p-5 border-b border-stone-100 flex items-center justify-between bg-stone-50">
              <div>
                <h3 className="text-base font-bold text-stone-850 flex items-center gap-2">
                  <Edit2 className="h-5 w-5 text-primary" />
                  Sửa Thông Tin Đăng Ký - #{editingReg.registrationNumber}
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  Cập nhật thông tin cá nhân tu sinh và phương án di chuyển / mượn áo
                </p>
              </div>
              <button onClick={() => setEditingReg(null)} className="text-stone-400 hover:text-stone-600 p-1.5 rounded-lg">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveRegEdit} className="flex-1 overflow-y-auto p-5 space-y-4">
              <div className="space-y-3 bg-stone-50/70 p-4 rounded-xl border border-stone-200/80">
                <h4 className="text-xs font-bold text-stone-700 uppercase tracking-wider flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-primary" /> Thông Tin Tu Sinh
                </h4>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs">
                      Họ và tên <span className="text-rose-500">*</span>
                    </Label>
                    <Input
                      value={editingRegForm.fullName}
                      onChange={(e) => setEditingRegForm({ ...editingRegForm, fullName: e.target.value })}
                      required
                      className="h-8 text-xs bg-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Pháp danh</Label>
                    <Input
                      value={editingRegForm.dharmaName}
                      onChange={(e) => setEditingRegForm({ ...editingRegForm, dharmaName: e.target.value })}
                      placeholder="VD: Nguyện Huệ..."
                      className="h-8 text-xs bg-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs">
                      Số điện thoại <span className="text-rose-500">*</span>
                    </Label>
                    <Input
                      value={editingRegForm.phoneNumber}
                      onChange={(e) => setEditingRegForm({ ...editingRegForm, phoneNumber: e.target.value })}
                      required
                      className="h-8 text-xs bg-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">SĐT khẩn cấp (người thân)</Label>
                    <Input
                      value={editingRegForm.emergencyPhone}
                      onChange={(e) => setEditingRegForm({ ...editingRegForm, emergencyPhone: e.target.value })}
                      placeholder="SĐT người thân..."
                      className="h-8 text-xs bg-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs">Số CCCD / CMND</Label>
                    <Input
                      value={editingRegForm.identityCard}
                      onChange={(e) => setEditingRegForm({ ...editingRegForm, identityCard: e.target.value })}
                      className="h-8 text-xs bg-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Giới tính</Label>
                    <select
                      value={editingRegForm.gender}
                      onChange={(e) => setEditingRegForm({ ...editingRegForm, gender: e.target.value })}
                      className="w-full h-8 px-2 border border-stone-200 rounded-md text-xs bg-white"
                    >
                      <option value="Nam">Nam</option>
                      <option value="Nữ">Nữ</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Năm sinh</Label>
                    <Input
                      type="number"
                      value={editingRegForm.birthYear}
                      onChange={(e) => setEditingRegForm({ ...editingRegForm, birthYear: parseInt(e.target.value) || 2000 })}
                      className="h-8 text-xs bg-white"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-3 bg-stone-50/70 p-4 rounded-xl border border-stone-200/80">
                <h4 className="text-xs font-bold text-stone-700 uppercase tracking-wider flex items-center gap-1.5">
                  <Bus className="h-4 w-4 text-amber-600" /> Di Chuyển & Đăng Ký
                </h4>

                <div className="space-y-1">
                  <Label className="text-xs">
                    Điểm đón / Hình thức di chuyển <span className="text-rose-500">*</span>
                  </Label>
                  <select
                    value={editingRegForm.pickupPoint}
                    onChange={(e) => setEditingRegForm({ ...editingRegForm, pickupPoint: e.target.value })}
                    className="w-full h-8 px-2 border border-stone-200 rounded-md text-xs bg-white font-medium"
                  >
                    {(() => {
                      const points = (selectedRetreat?.pickupPoints || "")
                        .split("|")
                        .map((p: string) => p.trim())
                        .filter((p: string) => p.length > 0);

                      if (!points.some((p: string) => p.toLowerCase().includes("tự túc") || p.toLowerCase().includes("tu tuc"))) {
                        points.push("Tự túc");
                      }

                      if (editingRegForm.pickupPoint && !points.includes(editingRegForm.pickupPoint)) {
                        points.unshift(editingRegForm.pickupPoint);
                      }

                      return points.map((pt: string, idx: number) => (
                        <option key={idx} value={pt}>
                          {pt}
                        </option>
                      ));
                    })()}
                  </select>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="checkbox"
                    id="edit-borrow-ao"
                    checked={editingRegForm.borrowAoTrang}
                    onChange={(e) => setEditingRegForm({ ...editingRegForm, borrowAoTrang: e.target.checked })}
                    className="rounded border-stone-300 text-primary focus:ring-primary h-4 w-4"
                  />
                  <Label htmlFor="edit-borrow-ao" className="text-xs font-medium text-stone-700 cursor-pointer">
                    Đăng ký mượn Áo Tràng của Chùa
                  </Label>
                </div>

                <div className="space-y-1 pt-1">
                  <Label className="text-xs">Ghi chú thêm</Label>
                  <textarea
                    rows={2}
                    value={editingRegForm.notes}
                    onChange={(e) => setEditingRegForm({ ...editingRegForm, notes: e.target.value })}
                    placeholder="Ghi chú đặc biệt..."
                    className="w-full p-2 border border-stone-200 rounded-md text-xs bg-white"
                  />
                </div>

                <div className="space-y-1 pt-1">
                  <Label className="text-xs">Trạng thái đăng ký</Label>
                  <select
                    value={editingRegForm.status}
                    onChange={(e) => setEditingRegForm({ ...editingRegForm, status: e.target.value })}
                    className="w-full h-8 px-2 border border-stone-200 rounded-md text-xs bg-white font-medium"
                  >
                    {selectedRetreat?.cost === 0 ? (
                      <>
                        <option value="PendingConfirmation">Chưa xác nhận</option>
                        <option value="ConfirmedAttending">Đã xác nhận tham gia</option>
                        <option value="ConfirmedNotAttending">Đã xác nhận không tham gia</option>
                        <option value="Cancelled">Đã hủy</option>
                      </>
                    ) : (
                      <>
                        <option value="Registered">Đăng ký, chưa đóng phí</option>
                        <option value="PaidRegistered">Đã đăng ký và thanh toán</option>
                        <option value="ConfirmedAttending">Đã xác nhận tham gia</option>
                        <option value="ConfirmedNotAttendingNotRefunded">Không tham gia (chưa hoàn tiền)</option>
                        <option value="ConfirmedNotAttendingRefunded">Không tham gia (đã hoàn tiền)</option>
                        <option value="Cancelled">Đã hủy</option>
                      </>
                    )}
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t">
                <Button type="button" variant="outline" size="sm" onClick={() => setEditingReg(null)}>
                  Hủy bỏ
                </Button>
                <Button type="submit" size="sm" className="bg-primary hover:bg-primary/90 text-white font-semibold">
                  Lưu Thay Đổi
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
