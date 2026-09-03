import React, { useState, useEffect, useMemo, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "@/services/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent } from "@/components/ui/card";
import {
  Shirt,
  Loader2,
  CheckCircle2,
  Search,
  Bus,
  Phone,
  X,
  Check,
  ChevronDown,
  RotateCcw
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Toast, type ToastMessage } from "@/components/ui/Toast";
import { AdminTabs } from "@/components/admin/AdminTabs";
import { useAuth } from "@/context/AuthContext";

export const RetreatAoTrang: React.FC = () => {
  const { hasPermission } = useAuth();
  const canUpdate = hasPermission("ManageAoTrang", "update");
  const [searchParams, setSearchParams] = useSearchParams();
  const initialRetreatIdFromUrl = searchParams.get("retreatId");

  // Data state
  const [allRetreats, setAllRetreats] = useState<any[]>([]);
  const [showAllRetreats, setShowAllRetreats] = useState(false);
  const [loadingRetreats, setLoadingRetreats] = useState(true);
  const [selectedRetreatId, setSelectedRetreatId] = useState<string | null>(initialRetreatIdFromUrl);

  const [registrations, setRegistrations] = useState<any[]>([]);
  const [loadingRegistrations, setLoadingRegistrations] = useState(false);

  // Helper to determine if retreat is ended
  const isRetreatEnded = (r: any) => {
    if (!r.endDate) return false;
    const end = new Date(r.endDate);
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    return end.getTime() < todayStart.getTime();
  };

  // Displayed retreats list based on filter
  const displayedRetreats = useMemo(() => {
    if (showAllRetreats) return allRetreats;
    return allRetreats.filter((r) => !isRetreatEnded(r));
  }, [allRetreats, showAllRetreats]);

  // Selected participant for review
  const [selectedParticipant, setSelectedParticipant] = useState<any | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Custom Searchable Select2 state
  const [isSelectOpen, setIsSelectOpen] = useState(false);
  const [selectSearchQuery, setSelectSearchQuery] = useState("");
  const selectRef = useRef<HTMLDivElement>(null);

  // Table filter and search
  const [tableTab, setTableTab] = useState<"all" | "registeredBorrow" | "notBorrowed" | "borrowed" | "returned">("all");
  const [tableSearch, setTableSearch] = useState("");

  // Alert Toast state
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = (message: string, type: "success" | "error" | "info" = "success") => {
    setToast({ id: Date.now().toString(), message, type });
    setTimeout(() => setToast(null), 4000);
  };

  // Close custom select dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (selectRef.current && !selectRef.current.contains(event.target as Node)) {
        setIsSelectOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Fetch retreats (does NOT exclude retreats with closed registration link!)
  const fetchRetreats = async () => {
    setLoadingRetreats(true);
    try {
      const data = await api.retreats.getAll();
      setAllRetreats(data);

      const activeOnly = data.filter((r: any) => !isRetreatEnded(r));

      // Auto select default retreat if not set from URL
      const candidateList = activeOnly.length > 0 ? activeOnly : data;
      if (candidateList.length > 0 && !selectedRetreatId) {
        const now = new Date().getTime();
        const sorted = [...candidateList].sort((a, b) => {
          const timeA = new Date(a.startDate).getTime();
          const timeB = new Date(b.startDate).getTime();
          const diffA = timeA - now;
          const diffB = timeB - now;
          if (diffA >= 0 && diffB >= 0) return diffA - diffB;
          if (diffA >= 0) return -1;
          if (diffB >= 0) return 1;
          return diffB - diffA;
        });
        setSelectedRetreatId(sorted[0].id);
      }
    } catch (err) {
      console.error("Error loading retreats", err);
      showToast("Lỗi khi tải danh sách khóa tu!", "error");
    } finally {
      setLoadingRetreats(false);
    }
  };

  // Fetch registrations for selected retreat
  const fetchRegistrations = async (retreatId: string) => {
    setLoadingRegistrations(true);
    try {
      const data = await api.retreats.getRegistrations(retreatId);
      setRegistrations(data);
    } catch (err) {
      console.error("Error loading registrations", err);
      showToast("Lỗi khi tải danh sách tu sinh!", "error");
    } finally {
      setLoadingRegistrations(false);
    }
  };

  useEffect(() => {
    fetchRetreats();
  }, []);

  useEffect(() => {
    if (selectedRetreatId) {
      fetchRegistrations(selectedRetreatId);
      setSelectedParticipant(null);
      setSelectSearchQuery("");
      setIsSelectOpen(false);
      setSearchParams({ retreatId: selectedRetreatId });
    }
  }, [selectedRetreatId]);

  // Active (non-cancelled) registrations
  const activeRegistrations = useMemo(() => {
    return registrations.filter((r) => r.status !== "Cancelled");
  }, [registrations]);

  // Options for searchable Select2 tu sinh dropdown
  const filteredParticipantOptions = useMemo(() => {
    const sorted = [...activeRegistrations].sort(
      (a, b) => (a.registrationNumber || 0) - (b.registrationNumber || 0)
    );
    if (!selectSearchQuery.trim()) {
      return sorted;
    }
    const q = selectSearchQuery.trim().toLowerCase();
    return sorted.filter((reg) => {
      const stt = (reg.registrationNumber || "").toString();
      const name = (reg.member?.fullName || reg.fullName || "").toLowerCase();
      const dharma = (reg.member?.dharmaName || reg.dharmaName || "").toLowerCase();
      const phone = (reg.member?.phoneNumber || reg.phoneNumber || "").toLowerCase();
      const cccd = (reg.member?.identityCard || reg.identityCard || "").toLowerCase();
      return stt.includes(q) || name.includes(q) || dharma.includes(q) || phone.includes(q) || cccd.includes(q);
    });
  }, [activeRegistrations, selectSearchQuery]);

  // Statistics count
  const aoTrangStats = useMemo(() => {
    const total = activeRegistrations.length;
    const registeredBorrowCount = activeRegistrations.filter((r) => r.borrowAoTrang).length;
    const borrowedCount = activeRegistrations.filter((r) => r.aoTrangStatus === "Borrowed").length;
    const returnedCount = activeRegistrations.filter((r) => r.aoTrangStatus === "Returned").length;
    const notBorrowedCount = total - borrowedCount - returnedCount;

    return {
      total,
      registeredBorrowCount,
      borrowedCount,
      returnedCount,
      notBorrowedCount,
    };
  }, [activeRegistrations]);

  // Filtered registrations for Table
  const filteredTableRegistrations = useMemo(() => {
    let list = [...activeRegistrations];

    if (tableTab === "registeredBorrow") {
      list = list.filter((r) => r.borrowAoTrang);
    } else if (tableTab === "borrowed") {
      list = list.filter((r) => r.aoTrangStatus === "Borrowed");
    } else if (tableTab === "returned") {
      list = list.filter((r) => r.aoTrangStatus === "Returned");
    } else if (tableTab === "notBorrowed") {
      list = list.filter((r) => !r.aoTrangStatus || r.aoTrangStatus === "NotBorrowed");
    }

    if (tableSearch.trim()) {
      const q = tableSearch.trim().toLowerCase();
      list = list.filter((reg) => {
        const stt = (reg.registrationNumber || "").toString();
        const name = (reg.member?.fullName || reg.fullName || "").toLowerCase();
        const dharma = (reg.member?.dharmaName || reg.dharmaName || "").toLowerCase();
        const phone = (reg.member?.phoneNumber || reg.phoneNumber || "").toLowerCase();
        const cccd = (reg.member?.identityCard || reg.identityCard || "").toLowerCase();
        return stt.includes(q) || name.includes(q) || dharma.includes(q) || phone.includes(q) || cccd.includes(q);
      });
    }

    return list.sort((a, b) => (a.registrationNumber || 0) - (b.registrationNumber || 0));
  }, [activeRegistrations, tableTab, tableSearch]);

  // Perform Borrow / Return Áo Tràng
  const handlePerformAoTrangAction = async (regId: string, status: string) => {
    setSubmitting(true);
    try {
      const res = await api.retreats.borrowReturnAoTrang(regId, status);
      let msg = "";
      if (status === "Borrowed") {
        msg = `✓ Đã xác nhận mượn Áo Tràng cho STT #${res.registrationNumber} - ${res.member?.fullName || res.fullName}!`;
      } else if (status === "Returned") {
        msg = `✓ Đã xác nhận trả Áo Tràng cho STT #${res.registrationNumber} - ${res.member?.fullName || res.fullName}!`;
      } else {
        msg = `Đã đặt lại trạng thái Áo Tràng cho STT #${res.registrationNumber}!`;
      }
      showToast(msg, "success");

      if (selectedRetreatId) {
        await fetchRegistrations(selectedRetreatId);
      }

      if (selectedParticipant?.id === regId) {
        setSelectedParticipant(res);
      }
    } catch (err: any) {
      showToast(err.message || "Lỗi khi cập nhật trạng thái áo tràng!", "error");
    } finally {
      setSubmitting(false);
    }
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
      return `${hours}:${minutes} ${day}/${month}/${year}`;
    } catch {
      return dStr;
    }
  };

  const renderAoTrangStatusBadge = (status?: string, borrowAoTrang?: boolean) => {
    if (status === "Borrowed") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
          <Shirt className="h-3 w-3 text-amber-700" /> Đang mượn
        </span>
      );
    }
    if (status === "Returned") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
          <CheckCircle2 className="h-3 w-3 text-emerald-600" /> Đã trả
        </span>
      );
    }
    return (
      <span className={cn(
        "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold border",
        borrowAoTrang ? "bg-sky-50 text-sky-700 border-sky-200" : "bg-stone-100 text-stone-500 border-stone-200"
      )}>
        {borrowAoTrang ? "Đăng ký mượn (Chưa mượn)" : "Chưa mượn"}
      </span>
    );
  };

  return (
    <div className="flex-1 min-h-0 overflow-y-auto font-sans space-y-4 pb-8 pr-1">
      {/* Toast Alert */}
      <Toast toast={toast} onClose={() => setToast(null)} />

      {/* TOP ROW: SELECT KHÓA TU & SELECT TU SINH */}
      <Card className="border border-stone-200 bg-white shadow-xs rounded-2xl overflow-visible z-20">
        <CardContent className="p-3.5 sm:p-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
            {/* SELECT KHÓA TU */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="aotrang-select-retreat" className="text-xs font-bold text-stone-700 flex items-center gap-1.5">
                  <Bus className="h-4 w-4 text-amber-600" /> Chọn Khóa Tu <span className="text-rose-500">*</span>
                </label>
                <button
                  type="button"
                  onClick={() => setShowAllRetreats(!showAllRetreats)}
                  className="text-[11px] font-semibold text-amber-700 hover:text-amber-800 hover:underline"
                >
                  {showAllRetreats ? "Chỉ khóa tu đang hoạt động" : "Xem tất cả (gồm đã kết thúc)"}
                </button>
              </div>
              <select
                id="aotrang-select-retreat"
                value={selectedRetreatId || ""}
                onChange={(e) => setSelectedRetreatId(e.target.value)}
                className="w-full h-11 px-3 border border-stone-300 rounded-xl text-xs font-bold text-stone-850 bg-white focus:outline-none focus:ring-2 focus:ring-amber-500 shadow-sm cursor-pointer"
              >
                {loadingRetreats ? (
                  <option value="">Đang tải các khóa tu...</option>
                ) : displayedRetreats.length === 0 ? (
                  <option value="">Không có khóa tu nào đang hoạt động</option>
                ) : (
                  displayedRetreats.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.title} {isRetreatEnded(r) ? "— [Đã kết thúc]" : r.isActive === false ? "— [Đã chốt ĐK]" : "— [Đang mở ĐK]"}
                    </option>
                  ))
                )}
              </select>
            </div>

            {/* SELECT TU SINH (SELECT2 / COMBOBOX STYLED WITH FAST INLINE SEARCH) */}
            <div className="space-y-1.5 relative" ref={selectRef}>
              <label className="text-xs font-bold text-stone-700 flex items-center gap-1.5">
                <Search className="h-4 w-4 text-amber-600" /> Chọn Hoặc Tìm Tu Sinh mượn/trả áo <span className="text-rose-500">*</span>
              </label>

              {/* Select Trigger Box */}
              <div
                onClick={() => setIsSelectOpen(!isSelectOpen)}
                className={cn(
                  "w-full h-11 px-3.5 border rounded-xl bg-white flex items-center justify-between cursor-pointer transition-all shadow-sm text-xs font-semibold",
                  isSelectOpen ? "border-amber-500 ring-2 ring-amber-500/20" : "border-stone-300 hover:border-stone-400"
                )}
              >
                <div className="truncate flex items-center gap-2 pr-2">
                  {selectedParticipant ? (
                    <>
                      <span className="bg-amber-600 text-white font-extrabold px-2 py-0.5 rounded text-[11px] shrink-0">
                        #{selectedParticipant.registrationNumber}
                      </span>
                      <span className="font-bold text-stone-900 truncate">
                        {selectedParticipant.member?.fullName || selectedParticipant.fullName}
                      </span>
                      {(selectedParticipant.member?.dharmaName || selectedParticipant.dharmaName) && (
                        <span className="text-amber-700 text-[11px] truncate">
                          ({selectedParticipant.member?.dharmaName || selectedParticipant.dharmaName})
                        </span>
                      )}
                      <span className="text-stone-400 text-[11px] truncate hidden sm:inline">
                        — SĐT: {selectedParticipant.member?.phoneNumber || selectedParticipant.phoneNumber}
                      </span>
                    </>
                  ) : (
                    <span className="text-stone-400 font-normal">
                      Tìm kiếm theo Tên, Pháp danh hoặc SĐT...
                    </span>
                  )}
                </div>
                <ChevronDown className={cn("h-4 w-4 text-stone-400 shrink-0 transition-transform", isSelectOpen ? "rotate-180 text-amber-600" : "")} />
              </div>

              {/* Dropdown Menu (Select2 Box) */}
              {isSelectOpen && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-stone-200 rounded-xl shadow-2xl z-50 overflow-hidden animate-in fade-in duration-150">
                  {/* Search Input Inside Select2 */}
                  <div className="p-2 border-b border-stone-100 bg-stone-50/70 relative">
                    <Input
                      type="text"
                      placeholder="Tìm kiếm theo Tên, Pháp danh hoặc SĐT..."
                      value={selectSearchQuery}
                      onChange={(e) => setSelectSearchQuery(e.target.value)}
                      autoFocus
                      className="h-9 text-xs pl-8 bg-white border-stone-200 rounded-lg"
                    />
                    <Search className="h-3.5 w-3.5 text-stone-400 absolute left-4 top-1/2 -translate-y-1/2" />
                    {selectSearchQuery && (
                      <button
                        onClick={() => setSelectSearchQuery("")}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  {/* List Options */}
                  <div className="max-h-64 overflow-y-auto divide-y divide-stone-100">
                    {loadingRegistrations ? (
                      <div className="p-4 text-center text-xs text-stone-400 flex items-center justify-center gap-2">
                        <Loader2 className="h-4 w-4 animate-spin text-amber-600" /> Đang tải danh sách...
                      </div>
                    ) : filteredParticipantOptions.length === 0 ? (
                      <div className="p-4 text-center text-xs text-stone-400">
                        Không tìm thấy tu sinh nào phù hợp từ khóa.
                      </div>
                    ) : (
                      filteredParticipantOptions.map((reg) => {
                        const isSelected = selectedParticipant?.id === reg.id;
                        const name = reg.member?.fullName || reg.fullName;
                        const dharma = reg.member?.dharmaName || reg.dharmaName;
                        const phone = reg.member?.phoneNumber || reg.phoneNumber;

                        return (
                          <div
                            key={reg.id}
                            onClick={() => {
                              setSelectedParticipant(reg);
                              setIsSelectOpen(false);
                            }}
                            className={cn(
                              "p-2.5 flex items-center justify-between cursor-pointer transition-colors text-xs hover:bg-amber-50",
                              isSelected ? "bg-amber-100/70 border-l-4 border-amber-600 font-bold" : ""
                            )}
                          >
                            <div className="flex items-center gap-2.5 overflow-hidden">
                              <span className="font-extrabold text-stone-850 bg-stone-100 px-2 py-0.5 rounded text-[11px] shrink-0">
                                #{reg.registrationNumber}
                              </span>
                              <div className="overflow-hidden">
                                <p className="font-bold text-stone-850 truncate">{name}</p>
                                <p className="text-[10px] text-stone-500 truncate">
                                  {dharma ? `PD: ${dharma} • ` : ""}SĐT: {phone}
                                </p>
                              </div>
                            </div>

                            <div className="shrink-0 ml-2">
                              {renderAoTrangStatusBadge(reg.aoTrangStatus, reg.borrowAoTrang)}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* REVIEW THÔNG TIN NGẮN GỌN VÀ NÚT XÁC NHẬN MƯỢN / TRẢ ÁO */}
          {selectedParticipant && (
            <div className="mt-3 pt-3 border-t border-amber-100 animate-in fade-in zoom-in duration-150">
              <div className="bg-amber-50/60 rounded-2xl p-4 border border-amber-200/90 shadow-sm space-y-3">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                  <div className="flex items-center gap-3">
                    <span className="bg-amber-600 text-white font-extrabold text-base px-4 py-2 rounded-xl shadow-sm">
                      #{selectedParticipant.registrationNumber}
                    </span>
                    <div>
                      <h3 className="font-bold text-base text-stone-900 flex items-center gap-2">
                        {selectedParticipant.member?.fullName || selectedParticipant.fullName}
                        {(selectedParticipant.member?.dharmaName || selectedParticipant.dharmaName) && (
                          <span className="font-medium text-stone-500">
                            • Pháp danh: {selectedParticipant.member?.dharmaName || selectedParticipant.dharmaName}
                          </span>
                        )}
                      </h3>
                      <p className="text-xs text-stone-600 mt-0.5 flex items-center gap-3">
                        <span>SĐT: <strong className="text-stone-850 font-bold">{selectedParticipant.member?.phoneNumber || selectedParticipant.phoneNumber}</strong></span>
                        •
                        <span>Đăng ký mượn: <strong>{selectedParticipant.borrowAoTrang ? "Có" : "Không"}</strong></span>
                        •
                        {renderAoTrangStatusBadge(selectedParticipant.aoTrangStatus, selectedParticipant.borrowAoTrang)}
                      </p>
                    </div>
                  </div>

                  {/* Action Confirm Buttons */}
                  <div className="pt-1 flex flex-wrap items-center justify-end gap-2 shrink-0 w-full sm:w-auto">
                    {selectedParticipant.aoTrangStatus !== "Borrowed" ? (
                      <Button
                        type="button"
                        disabled={submitting}
                        onClick={() => handlePerformAoTrangAction(selectedParticipant.id, "Borrowed")}
                        className="h-10 px-6 bg-amber-600 hover:bg-amber-700 text-white font-extrabold text-xs rounded-xl shadow-md flex items-center gap-1.5"
                      >
                        {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Shirt className="h-4 w-4" />}
                        <span>Xác nhận Mượn Áo</span>
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        disabled={submitting}
                        onClick={() => handlePerformAoTrangAction(selectedParticipant.id, "Returned")}
                        className="h-10 px-6 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-xl shadow-md flex items-center gap-1.5"
                      >
                        {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                        <span>Xác nhận Trả Áo</span>
                      </Button>
                    )}

                    {selectedParticipant.aoTrangStatus && (
                      <Button
                        type="button"
                        variant="outline"
                        disabled={submitting}
                        onClick={() => handlePerformAoTrangAction(selectedParticipant.id, "NotBorrowed")}
                        className="h-10 px-3 text-xs font-bold text-stone-600 border-stone-200 hover:bg-stone-100 rounded-xl flex items-center gap-1"
                        title="Đặt lại trạng thái mượn áo"
                      >
                        <RotateCcw className="h-3.5 w-3.5" /> Đặt lại
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* DANH SÁCH MƯỢN ÁO TRÀNG TABLE */}
      <Card className="border border-stone-200 bg-white shadow-xs rounded-2xl overflow-hidden flex flex-col flex-1 min-h-0">
        <CardContent className="p-0 flex flex-col h-full">
          {/* Tabs Filter & Table Search */}
          <div className="p-3 border-b border-stone-100 bg-stone-50/50 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 shrink-0">
            <AdminTabs
              tabs={[
                { id: "all", label: "Tất cả", count: aoTrangStats.total },
                { id: "registeredBorrow", label: "Đăng ký mượn áo", count: aoTrangStats.registeredBorrowCount },
                { id: "borrowed", label: "Đang mượn - Chưa trả", count: aoTrangStats.borrowedCount },
                { id: "returned", label: "Đã trả", count: aoTrangStats.returnedCount },
              ]}
              activeTab={tableTab}
              onChange={(tab) => setTableTab(tab as any)}
            />

            <div className="relative w-full sm:w-64">
              <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
              <Input
                type="text"
                placeholder="Lọc tên, pháp danh, CCCD, SĐT..."
                value={tableSearch}
                onChange={(e) => setTableSearch(e.target.value)}
                className="pl-9 h-9 text-xs bg-white border-stone-300 rounded-xl font-medium"
              />
            </div>
          </div>

          <div className="flex-1 overflow-hidden p-0 px-4 pb-3 flex flex-col pt-2">
            {loadingRegistrations ? (
              <div className="py-20 text-center text-stone-400 text-sm animate-pulse flex-1 flex items-center justify-center">
                Đang tải danh sách tu sinh...
              </div>
            ) : filteredTableRegistrations.length === 0 ? (
              <div className="py-16 text-center text-stone-400 text-sm flex-1 flex items-center justify-center">
                Không tìm thấy tu sinh nào phù hợp bộ lọc này.
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto border border-stone-100 rounded-xl relative">
                <Table wrapperClassName="overflow-visible">
                  <TableHeader className="sticky top-0 bg-stone-100/90 z-10 border-b border-stone-200">
                    <TableRow className="h-10">
                      <TableHead className="text-[11px] font-extrabold text-stone-700 uppercase tracking-wider text-center w-16">STT</TableHead>
                      <TableHead className="text-[11px] font-extrabold text-stone-700 uppercase tracking-wider">Họ tên</TableHead>
                      <TableHead className="text-[11px] font-extrabold text-stone-700 uppercase tracking-wider">Số điện thoại</TableHead>
                      <TableHead className="text-[11px] font-extrabold text-stone-700 uppercase tracking-wider text-center">Đăng ký mượn</TableHead>
                      <TableHead className="text-[11px] font-extrabold text-stone-700 uppercase tracking-wider">Thời gian mượn</TableHead>
                      <TableHead className="text-[11px] font-extrabold text-stone-700 uppercase tracking-wider">Thời gian trả</TableHead>
                      <TableHead className="text-[11px] font-extrabold text-stone-700 uppercase tracking-wider">Trạng thái</TableHead>
                      <TableHead className="text-[11px] font-extrabold text-stone-700 uppercase tracking-wider text-right">Thao tác</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredTableRegistrations.map((reg) => {
                      const isSelected = selectedParticipant?.id === reg.id;
                      const name = reg.member?.fullName || reg.fullName;
                      const dharma = reg.member?.dharmaName || reg.dharmaName;
                      const phone = reg.member?.phoneNumber || reg.phoneNumber;
                      const status = reg.aoTrangStatus;

                      return (
                        <TableRow key={reg.id} className={cn(isSelected ? "bg-amber-50/80 font-semibold" : "")}>
                          <TableCell className="text-center font-extrabold text-stone-850 bg-stone-50/50">
                            #{reg.registrationNumber}
                          </TableCell>

                          <TableCell className="font-bold text-sm text-stone-900">
                            <div>{name}</div>
                            <div className="text-[11px] text-stone-400 font-normal">{dharma || "-"}</div>
                          </TableCell>

                          <TableCell className="text-xs text-stone-600">
                            <div className="flex items-center gap-1 font-bold text-stone-850">
                              <Phone className="h-3 w-3 text-amber-600" />
                              {phone}
                            </div>
                          </TableCell>

                          <TableCell className="text-center">
                            {reg.borrowAoTrang ? (
                              <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                                Có mượn
                              </span>
                            ) : (
                              <span className="text-stone-400 text-xs">Không</span>
                            )}
                          </TableCell>

                          <TableCell className="text-xs text-stone-600 font-medium">
                            {formatDateTime(reg.borrowAoTrangTime)}
                          </TableCell>

                          <TableCell className="text-xs text-stone-600 font-medium">
                            {formatDateTime(reg.returnAoTrangTime)}
                          </TableCell>

                          <TableCell>
                            {renderAoTrangStatusBadge(status, reg.borrowAoTrang)}
                          </TableCell>

                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {canUpdate ? (
                                status !== "Borrowed" ? (
                                  <Button
                                    size="sm"
                                    onClick={() => handlePerformAoTrangAction(reg.id, "Borrowed")}
                                    className="h-8 text-xs px-3 bg-amber-600 hover:bg-amber-700 text-white rounded-md flex items-center gap-1 shadow-sm font-bold"
                                  >
                                    <Shirt className="h-3.5 w-3.5" /> Mượn áo
                                  </Button>
                                ) : (
                                  <Button
                                    size="sm"
                                    onClick={() => handlePerformAoTrangAction(reg.id, "Returned")}
                                    className="h-8 text-xs px-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-md flex items-center gap-1 shadow-sm"
                                  >
                                    <Check className="h-3.5 w-3.5" /> Trả áo
                                  </Button>
                                )
                              ) : (
                                <span className="text-[11px] text-stone-400 italic">Chỉ xem</span>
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
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
