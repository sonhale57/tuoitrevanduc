import React, { useState, useEffect } from "react";
import { api } from "@/services/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { CalendarRange, Loader2, Edit2, Trash2, Users, Check, X, ArrowLeft, CheckCircle2, AlertCircle, ImagePlus } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";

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
  const [submitting, setSubmitting] = useState(false);
  const [isActive, setIsActive] = useState(true);

  // Registrations state
  const [selectedRetreat, setSelectedRetreat] = useState<any | null>(null);
  const [registrations, setRegistrations] = useState<any[]>([]);
  const [loadingRegistrations, setLoadingRegistrations] = useState(false);

  // Toast & Confirm state
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  } | null>(null);

  // Media Library state
  const [mediaList, setMediaList] = useState<any[]>([]);
  const [isMediaOpen, setIsMediaOpen] = useState(false);
  const [uploadingMedia, setUploadingMedia] = useState(false);

  const showToast = (message: string, type: "success" | "error" = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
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
      const result = await api.media.upload(file);
      showToast("Tải ảnh lên thành công!");
      fetchMedia();
      setPosterUrl(result.url); // Auto set newly uploaded image URL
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
      isActive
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
  };

  const handleDelete = (id: string) => {
    setConfirmDialog({
      isOpen: true,
      title: "Xác nhận xóa khóa tu",
      message: "Bạn có chắc chắn muốn xóa khóa tu này? Các sự kiện liên kết và toàn bộ lượt đăng ký tham gia sẽ bị xóa vĩnh viễn.",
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
      }
    });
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
    setPickupPoints("");
    setQuantity(50);
    setIsActive(true);
  };

  const handleStatusChange = async (regId: string, status: string) => {
    try {
      await api.retreats.updateRegistrationStatus(regId, status);
      showToast("Cập nhật trạng thái đăng ký thành công!");
      if (selectedRetreat) {
        fetchRegistrations(selectedRetreat.id);
        fetchRetreats();
      }
    } catch (err) {
      console.error("Error updating registration status", err);
      showToast("Lỗi khi cập nhật trạng thái!", "error");
    }
  };

  const handleDeleteRegistration = (regId: string) => {
    setConfirmDialog({
      isOpen: true,
      title: "Xác nhận xóa đăng ký",
      message: "Bạn có chắc chắn muốn xóa lượt đăng ký này của học viên?",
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
      }
    });
  };

  const showForm = hasPermission("ManageEvents", "create") || (editingId && hasPermission("ManageEvents", "update"));

  return (
    <div className="h-[calc(100vh-112px)] flex flex-col font-sans overflow-hidden">
      {/* Toast Alert */}
      {toast && (
        <div className="fixed top-4 right-4 z-50 animate-in slide-in-from-top-4 duration-300">
          <div className={cn(
            "flex items-center gap-2 px-4 py-3 rounded-lg shadow-lg text-sm font-semibold border",
            toast.type === "success"
              ? "bg-emerald-50 border-emerald-250 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-800"
          )}>
            {toast.type === "success" ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : <AlertCircle className="h-4 w-4 text-rose-600" />}
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      {/* Confirm Dialog */}
      {confirmDialog?.isOpen && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 animate-in fade-in duration-200 p-4">
          <Card className="w-full max-w-sm bg-white border border-stone-200 shadow-xl p-5">
            <CardHeader className="p-0 pb-3">
              <CardTitle className="text-base font-bold text-neutral-800">{confirmDialog.title}</CardTitle>
              <CardDescription className="text-xs mt-1 leading-relaxed">{confirmDialog.message}</CardDescription>
            </CardHeader>
            <CardContent className="p-0 pt-4 flex justify-end gap-2">
              <Button size="sm" variant="outline" onClick={() => setConfirmDialog(null)}>Hủy</Button>
              <Button size="sm" className="bg-rose-600 hover:bg-rose-700 text-white font-medium text-xs" onClick={() => {
                confirmDialog.onConfirm();
                setConfirmDialog(null);
              }}>Xác nhận</Button>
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
                <input
                  type="file"
                  id="media-file-retreat"
                  accept="image/*"
                  onChange={handleUploadFile}
                  className="hidden"
                />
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
              <Button size="sm" variant="outline" onClick={() => setIsMediaOpen(false)}>Đóng</Button>
            </CardContent>
          </Card>
        </div>
      )}

      {selectedRetreat ? (
        /* View registrations for selected retreat */
        <Card className="border border-stone-200 bg-white flex-1 min-h-0 flex flex-col overflow-hidden">
          <CardHeader className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shrink-0 pb-4">
            <div>
              <Button
                variant="ghost"
                onClick={() => setSelectedRetreat(null)}
                className="mb-2 text-stone-500 hover:text-stone-850 p-0 flex items-center gap-1 text-xs"
              >
                <ArrowLeft className="h-4 w-4" /> Quay lại danh sách khóa tu
              </Button>
              <CardTitle className="font-heading text-lg text-neutral-800 flex items-center gap-2">
                <Users className="h-5 w-5 text-primary" />
                Danh Sách Đăng Ký - {selectedRetreat.title}
              </CardTitle>
              <CardDescription className="text-xs">
                Tổng cộng: {registrations.length} lượt đăng ký | Sĩ số tối đa: {selectedRetreat.quantity}
              </CardDescription>
            </div>
          </CardHeader>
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
                  <TableHeader className="sticky top-0 bg-stone-50 z-10 shadow-[inset_0_-1px_0_rgba(0,0,0,0.05)]">
                    <TableRow>
                      <TableHead className="font-semibold text-stone-700 bg-stone-50">Họ & Tên</TableHead>
                      <TableHead className="font-semibold text-stone-700 bg-stone-50">Số điện thoại</TableHead>
                      <TableHead className="font-semibold text-stone-700 bg-stone-50">Email</TableHead>
                      <TableHead className="font-semibold text-stone-700 bg-stone-50">Điểm đón</TableHead>
                      <TableHead className="font-semibold text-stone-700 bg-stone-50">Trạng thái</TableHead>
                      <TableHead className="font-semibold text-stone-700 bg-stone-50 max-w-[200px] truncate">Ghi chú</TableHead>
                      <TableHead className="text-right font-semibold text-stone-700 bg-stone-50">Hành động</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {registrations.map((reg) => (
                      <TableRow key={reg.id}>
                        <TableCell className="font-medium text-sm text-stone-850">{reg.fullName}</TableCell>
                        <TableCell className="text-xs text-stone-500">{reg.phoneNumber}</TableCell>
                        <TableCell className="text-xs text-stone-500">{reg.email || "—"}</TableCell>
                        <TableCell className="text-xs font-semibold text-primary">{reg.pickupPoint}</TableCell>
                        <TableCell>
                          <span
                            className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold ${reg.status === "Approved"
                              ? "bg-emerald-50 text-emerald-700"
                              : reg.status === "Cancelled"
                                ? "bg-rose-50 text-rose-700"
                                : "bg-amber-50 text-amber-700"
                              }`}
                          >
                            {reg.status === "Approved" ? "Đã duyệt" : reg.status === "Cancelled" ? "Đã hủy" : "Chờ duyệt"}
                          </span>
                        </TableCell>
                        <TableCell className="text-xs text-stone-400 max-w-[200px] truncate">{reg.notes || "—"}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex gap-2 justify-end">
                            {reg.status !== "Approved" && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleStatusChange(reg.id, "Approved")}
                                className="p-1 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 h-8 w-8"
                                title="Duyệt tham gia"
                              >
                                <Check className="h-4 w-4" />
                              </Button>
                            )}
                            {reg.status !== "Cancelled" && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleStatusChange(reg.id, "Cancelled")}
                                className="p-1 text-amber-600 hover:text-amber-700 hover:bg-amber-50 h-8 w-8"
                                title="Hủy đăng ký"
                              >
                                <X className="h-4 w-4" />
                              </Button>
                            )}
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeleteRegistration(reg.id)}
                              className="p-1 text-rose-600 hover:text-rose-700 hover:bg-rose-50 h-8 w-8"
                              title="Xóa đăng ký"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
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
      ) : (
        /* Retreat CRUD List and Form */
        <div className={showForm ? "flex flex-col lg:grid lg:grid-cols-3 gap-6 flex-1 min-h-0" : "flex flex-1 min-h-0 flex flex-col"}>
          {showForm && (
            <Card className={cn(
              "border border-stone-200 bg-white flex-1 lg:h-full min-h-0 flex flex-col justify-between transition-all duration-300 overflow-hidden",
              editingId ? "ring-2 ring-inset ring-primary shadow-md" : ""
            )}>
              <div className="flex flex-col flex-1 overflow-hidden">
                <CardHeader className="shrink-0 pb-4">
                  <CardTitle className="font-heading text-lg text-neutral-800 flex items-center gap-1.5">
                    <CalendarRange className="h-5 w-5 text-primary" />
                    {editingId ? "Cập Nhật Khóa Tu" : "Tạo Khóa Tu"}
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Thiết lập khóa tu mới, khóa tu sẽ tự động khởi tạo và cho phép tu sinh đăng ký tham gia.
                  </CardDescription>
                </CardHeader>
                <form onSubmit={handleSubmit} className="flex-1 flex flex-col justify-between overflow-hidden">
                  <CardContent className="space-y-4 overflow-y-auto pb-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="r-title">Tên khóa tu</Label>
                      <Input
                        id="r-title"
                        placeholder="VD: Khóa tu vui trong ánh đạo..."
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="r-loc">Địa điểm tổ chức</Label>
                      <Input
                        id="r-loc"
                        placeholder="VD: Chùa Vạn Đức..."
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                        required
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <Label htmlFor="r-cost">Chi phí (VND)</Label>
                        <Input
                          id="r-cost"
                          type="number"
                          min={0}
                          value={cost}
                          onChange={(e) => setCost(Number(e.target.value))}
                          required
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="r-qty">Số lượng (người)</Label>
                        <Input
                          id="r-qty"
                          type="number"
                          min={1}
                          value={quantity}
                          onChange={(e) => setQuantity(Number(e.target.value))}
                          required
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <Label htmlFor="r-start">Ngày bắt đầu</Label>
                        <Input
                          id="r-start"
                          type="datetime-local"
                          value={startDate}
                          onChange={(e) => setStartDate(e.target.value)}
                          required
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="r-end">Ngày kết thúc</Label>
                        <Input
                          id="r-end"
                          type="datetime-local"
                          value={endDate}
                          onChange={(e) => setEndDate(e.target.value)}
                          required
                        />
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="r-dept">Thời gian khởi hành</Label>
                      <Input
                        id="r-dept"
                        placeholder="VD: 05:00 AM tại Chùa Vạn Đức"
                        value={departureTime}
                        onChange={(e) => setDepartureTime(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="r-pick">Danh sách điểm đón (ngăn cách bằng dấu "|" )</Label>
                      <Input
                        id="r-pick"
                        placeholder="VD: Chùa Vạn Đức | Long xuyên | Tự túc"
                        value={pickupPoints}
                        onChange={(e) => setPickupPoints(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="r-poster">Poster/Thumbnail URL (Ảnh bìa)</Label>
                      <div className="flex gap-2">
                        <Input
                          id="r-poster"
                          placeholder="https://example.com/poster.jpg"
                          value={posterUrl}
                          onChange={(e) => setPosterUrl(e.target.value)}
                          className="flex-1"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setIsMediaOpen(true)}
                          className="shrink-0 text-xs flex items-center gap-1"
                        >
                          <ImagePlus className="h-4 w-4 text-stone-500" />
                          Chọn từ Media
                        </Button>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 pt-1">
                      <input
                        type="checkbox"
                        id="r-active"
                        checked={isActive}
                        onChange={(e) => setIsActive(e.target.checked)}
                        className="h-4 w-4 rounded border-stone-300 text-primary focus:ring-primary cursor-pointer"
                      />
                      <Label htmlFor="r-active" className="text-xs font-semibold text-stone-700 cursor-pointer">
                        Cho phép đăng ký trực tuyến (Active)
                      </Label>
                    </div>
                  </CardContent>
                  <CardContent className="pt-4 border-t shrink-0 flex gap-2">
                    <Button type="submit" className="flex-1 bg-primary hover:bg-primary/90 text-white font-medium" disabled={submitting}>
                      {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : editingId ? "Cập nhật" : "Khởi tạo"}
                    </Button>
                    {editingId && (
                      <Button type="button" variant="outline" onClick={resetForm}>
                        Hủy
                      </Button>
                    )}
                  </CardContent>
                </form>
              </div>
            </Card>
          )}

          <Card className={cn(
            "border border-stone-200 bg-white flex flex-col flex-1 lg:h-full min-h-0 overflow-hidden",
            showForm ? "lg:col-span-2" : ""
          )}>
            <CardHeader className="shrink-0 pb-4">
              <CardTitle className="font-heading text-base text-neutral-800">Danh Sách Khóa Tu Học</CardTitle>
              <CardDescription className="text-xs">Quản lý và duyệt danh sách học viên đăng ký tham dự</CardDescription>
            </CardHeader>
            <CardContent className="flex-1 overflow-hidden p-0 px-4 flex flex-col">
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
                <div className="flex-1 overflow-y-auto border border-stone-100 relative mb-4">
                  <Table wrapperClassName="overflow-visible">
                    <TableHeader className="sticky top-0 bg-primary z-10 shadow-[inset_0_-1px_0_rgba(0,0,0,0.05)]">
                      <TableRow>
                        <TableHead className="font-semibold text-white">Tên khóa tu</TableHead>
                        <TableHead className="font-semibold text-white text-center">Thời gian</TableHead>
                        <TableHead className="font-semibold text-white text-center">Chi phí</TableHead>
                        <TableHead className="font-semibold text-white text-center">Tham gia</TableHead>
                        <TableHead className="font-semibold text-white text-center">Trạng thái</TableHead>
                        <TableHead className="font-semibold text-white text-center">Cổng ĐK</TableHead>
                        <TableHead className="text-right font-semibold text-white">Hành động</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {retreats.map((retreat) => {
                        // Compute live status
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
                          <TableRow key={retreat.id}>
                            <TableCell className="font-medium text-stone-850 text-sm max-w-[180px] truncate">
                              {retreat.title}
                            </TableCell>
                            <TableCell className="text-xs text-stone-500 text-center">
                              {new Date(retreat.startDate).toLocaleDateString("vi-VN")}
                            </TableCell>
                            <TableCell className="text-xs font-semibold text-stone-700 text-center">
                              {retreat.cost === 0 ? "Miễn phí" : `${retreat.cost.toLocaleString("vi-VN")} đ`}
                            </TableCell>
                            <TableCell className="text-xs text-center">
                              <Button
                                variant="link"
                                className="p-0 h-auto font-semibold text-primary hover:underline text-xs"
                                onClick={() => {
                                  setSelectedRetreat(retreat);
                                  fetchRegistrations(retreat.id);
                                }}
                              >
                                {retreat.registeredCount} / {retreat.quantity} (Xem)
                              </Button>
                            </TableCell>
                            <TableCell className="text-xs text-center">
                              <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold border ${statusClass}`}>
                                {statusLabel}
                              </span>
                            </TableCell>
                            <TableCell className="text-xs text-center">
                              <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                                retreat.isActive !== false
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-rose-50 text-rose-700"
                              }`}>
                                {retreat.isActive !== false ? "Mở" : "Đóng"}
                              </span>
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex gap-2 justify-end">
                                {hasPermission("ManageEvents", "update") && (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleEdit(retreat)}
                                    className="p-1 text-stone-500 hover:text-primary hover:bg-primary/5 h-8 w-8"
                                  >
                                    <Edit2 className="h-3.5 w-3.5" />
                                  </Button>
                                )}
                                {hasPermission("ManageEvents", "delete") && (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleDelete(retreat.id)}
                                    className="p-1 text-rose-600 hover:text-rose-700 hover:bg-rose-50 h-8 w-8"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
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
      )}
    </div>
  );
};
