import React, { useEffect, useState } from "react";
import { api } from "@/services/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import {
  Users,
  FileText,
  CalendarDays,
  ArrowUpRight,
  RefreshCw,
  CheckCircle2,
  Sparkles,
  Layers,
  MapPin,
  Shirt,
  Plus,
  ChevronRight,
  UserCheck,
  TrendingUp,
  Settings,
  Activity,
  CreditCard,
  Phone,
  BookmarkCheck,
  FileSpreadsheet,
  Wallet,
  Banknote,
  Building2,
  ExternalLink
} from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";

interface DashboardStats {
  metrics: {
    totalRetreats: number;
    activeRetreatsCount: number;
    totalRegistrations: number;
    totalMembers: number;
    totalUsers: number;
    totalContents: number;
    totalDynamicForms: number;
    totalFormSubmissions: number;
    totalEvents: number;
    totalEstimatedRevenue: number;
    statusCounts: {
      confirmedAttending: number;
      paidRegistered: number;
      pendingConfirmation: number;
      unpaidRegistered: number;
      confirmedNotAttending: number;
      cancelled: number;
      checkedInCount: number;
      borrowAoTrangCount: number;
      returnedAoTrangCount: number;
    };
  };
  activeRetreat: {
    id: string;
    title: string;
    startDate: string;
    endDate: string;
    location: string;
    quantity: number;
    cost: number;
    isActive: boolean;
    posterUrl?: string;
    registeredCount: number;
    confirmedCount: number;
    paidCount: number;
    checkedInCount: number;
    borrowAoTrangCount: number;
    unpaidCount: number;
  } | null;
  recentRegistrations: Array<{
    id: string;
    registrationNumber: number;
    fullName: string;
    dharmaName?: string;
    phoneNumber: string;
    gender?: string;
    retreatTitle: string;
    retreatId: string;
    status: string;
    borrowAoTrang: boolean;
    checkInStatus?: string;
    pickupPoint: string;
    registrationTime: string;
  }>;
  upcomingEvents: Array<{
    id: string;
    title: string;
    date: string;
    location: string;
    thumbnail?: string;
    url?: string;
    attendingCount: number;
    interestedCount: number;
  }>;
  recentAuditLogs: Array<{
    id: string;
    userFullName: string;
    action: string;
    entityName: string;
    description: string;
    timestamp: string;
  }>;
  monthlyRegistrations: Array<{
    month: string;
    year: number;
    count: number;
  }>;
}

export const Dashboard: React.FC = () => {
  const { hasPermission } = useAuth();
  const [data, setData] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Finance states
  const [financeSummary, setFinanceSummary] = useState<any | null>(null);
  const [recentTransactions, setRecentTransactions] = useState<any[]>([]);
  const [financeLoading, setFinanceLoading] = useState(false);

  const fetchStats = async (isManualRefresh = false) => {
    if (isManualRefresh) {
      setRefreshing(true);
      fetchFinance();
    }
    else setLoading(true);

    try {
      const result = await api.dashboard.getStats();
      setData(result);
    } catch (err) {
      console.error("Error loading dashboard statistics", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const fetchFinance = async () => {
    if (!hasPermission("ManageFinance", "read")) return;
    setFinanceLoading(true);
    try {
      const [sumRes, txRes] = await Promise.all([
        api.finance.getFundSummary(),
        api.finance.getTransactions({ pageSize: 5 }),
      ]);
      setFinanceSummary(sumRes);
      setRecentTransactions(txRes.items || []);
    } catch (err) {
      console.error("Error loading dashboard finance stats", err);
    } finally {
      setFinanceLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
    fetchFinance();
  }, []);

  // Format date helper
  const formatDate = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleDateString("vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      });
    } catch {
      return dateStr;
    }
  };

  // Format time helper
  const formatTimeAgo = (dateStr: string) => {
    try {
      const now = new Date();
      const date = new Date(dateStr);
      const diffMs = now.getTime() - date.getTime();
      const diffMinutes = Math.floor(diffMs / (1000 * 60));
      if (diffMinutes < 1) return "Vừa xong";
      if (diffMinutes < 60) return `${diffMinutes} phút trước`;
      const diffHours = Math.floor(diffMinutes / 60);
      if (diffHours < 24) return `${diffHours} giờ trước`;
      const diffDays = Math.floor(diffHours / 24);
      if (diffDays < 7) return `${diffDays} ngày trước`;
      return formatDate(dateStr);
    } catch {
      return dateStr;
    }
  };

  // Status badge helper
  const getStatusBadge = (status: string) => {
    switch (status) {
      case "PaidRegistered":
        return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">Đã thanh toán</span>;
      case "ConfirmedAttending":
        return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-teal-50 text-teal-700 border border-teal-200">Xác nhận tham gia</span>;
      case "PendingConfirmation":
        return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">Chờ xác nhận</span>;
      case "Registered":
        return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-sky-50 text-sky-700 border border-sky-200">Đã đăng ký (Chưa TT)</span>;
      case "ConfirmedNotAttending":
      case "ConfirmedNotAttendingNotRefunded":
      case "ConfirmedNotAttendingRefunded":
        return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">Không tham gia</span>;
      case "Cancelled":
        return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-stone-100 text-stone-500 border border-stone-200">Đã hủy</span>;
      default:
        return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-stone-50 text-stone-600 border border-stone-200">{status}</span>;
    }
  };

  const metrics = data?.metrics;
  const activeRetreat = data?.activeRetreat;
  const recentRegistrations = data?.recentRegistrations || [];
  const upcomingEvents = data?.upcomingEvents || [];
  const recentAuditLogs = data?.recentAuditLogs || [];
  const monthlyRegistrations = data?.monthlyRegistrations || [];

  // Calculate max registrations for relative chart height
  const maxMonthCount = Math.max(...monthlyRegistrations.map((m) => m.count), 1);

  // Today formatted in Vietnamese
  const todayStr = new Date().toLocaleDateString("vi-VN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  // Permission flags for layout
  const canReadRetreats = hasPermission("ManageRetreats", "read");
  const canCreateRetreats = hasPermission("ManageRetreats", "create");
  const canReadMembers = hasPermission("ManageMembers", "read");
  const canReadEvents = hasPermission("ManageEvents", "read");
  const canReadCheckIn = hasPermission("ManageCheckIn", "read");
  const canReadGroups = hasPermission("ManageGroups", "read");
  const canReadAoTrang = hasPermission("ManageAoTrang", "read");
  const canReadContent = hasPermission("ManageContent", "read");
  const canCreateContent = hasPermission("ManageContent", "create");
  const canReadForms = hasPermission("ManageForms", "read");
  const canReadSettings = hasPermission("ManageSettings", "read");
  const canReadSystem = hasPermission("ManageSystem", "read");
  const canReadAuditLogs = hasPermission("ManageAuditLogs", "read");
  const canReadFinance = hasPermission("ManageFinance", "read");
  const canCreateFinance = hasPermission("ManageFinance", "create");

  const showActiveRetreat = Boolean(
    activeRetreat && (canReadRetreats || canReadCheckIn || canReadGroups || canReadAoTrang)
  );

  const showAnyQuickOps = Boolean(
    canReadCheckIn || canReadGroups || canReadAoTrang || canReadFinance || canReadContent || canReadForms || canReadSettings || canReadSystem
  );

  const showRightColumn = Boolean(
    showAnyQuickOps || canReadEvents || (canReadAuditLogs || canReadSystem)
  );

  return (
    <div className="flex-1 min-h-0 overflow-y-auto space-y-5 font-sans pr-1 pb-8">
      {/* ── TOP HEADER & QUICK ACTION BAR ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-lg border border-stone-200/80 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <h1 className="font-heading text-lg font-bold text-stone-900 tracking-tight">
              Bảng Điều Khiển Quản Trị
            </h1>
          </div>
          <p className="text-xs text-stone-500 mt-0.5 capitalize">{todayStr}</p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="outline"
            size="sm"
            onClick={() => fetchStats(true)}
            disabled={refreshing || loading}
            className="h-8 px-3 text-xs font-semibold border-stone-300 text-stone-700 hover:bg-stone-50 rounded-lg flex items-center gap-1.5 shadow-xs"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin text-emerald-600" : "text-stone-500"}`} />
            <span>{refreshing ? "Đang cập nhật..." : "Làm mới"}</span>
          </Button>

          {canCreateRetreats && (
            <Link to="/admin/retreats">
              <Button
                size="sm"
                className="h-8 px-3 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg flex items-center gap-1.5 shadow-xs"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Tạo Khóa Tu Mới</span>
              </Button>
            </Link>
          )}

          {canCreateContent && (
            <Link to="/admin/content">
              <Button
                size="sm"
                variant="outline"
                className="h-8 px-3 text-xs font-semibold border-stone-300 text-stone-800 hover:bg-stone-50 rounded-lg flex items-center gap-1.5 shadow-xs"
              >
                <FileText className="h-3.5 w-3.5 text-stone-500" />
                <span>Viết Bài Mới</span>
              </Button>
            </Link>
          )}

          {canCreateFinance && (
            <Link to="/admin/finance">
              <Button
                size="sm"
                variant="outline"
                className="h-8 px-3 text-xs font-semibold border-emerald-300 text-emerald-800 hover:bg-emerald-50 rounded-lg flex items-center gap-1.5 shadow-xs"
              >
                <Plus className="h-3.5 w-3.5 text-emerald-600" />
                <span>Lập Phiếu Thu Chi</span>
              </Button>
            </Link>
          )}
        </div>
      </div>

      {/* ── PRIMARY KPI CARDS (Permission-gated) ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Tu sinh & Đăng ký */}
        {(canReadRetreats || canReadMembers) && (
          <Card className="border border-stone-200/80 bg-white shadow-xs rounded-lg overflow-hidden hover:border-emerald-300 transition-all">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-stone-500 uppercase tracking-wider">Tu Sinh & Đăng Ký</span>
                <div className="p-2 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-100">
                  <Users className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-3">
                {loading ? (
                  <div className="h-8 w-20 bg-stone-100 animate-pulse rounded-lg" />
                ) : (
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-black text-stone-900">{metrics?.totalRegistrations || 0}</span>
                    <span className="text-xs text-stone-500 font-medium">lượt đăng ký</span>
                  </div>
                )}
                <div className="flex items-center gap-2 mt-2 pt-2 border-t border-stone-100 text-[11px] text-stone-500">
                  <UserCheck className="h-3.5 w-3.5 text-emerald-600" />
                  <span>{metrics?.totalMembers || 0} tu sinh</span>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Card 2: Khóa Tu & Sự Kiện */}
        {(canReadRetreats || canReadEvents) && (
          <Card className="border border-stone-200/80 bg-white shadow-xs rounded-lg overflow-hidden hover:border-sky-300 transition-all">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-stone-500 uppercase tracking-wider">Khóa Tu & Sự Kiện</span>
                <div className="p-2 rounded-lg bg-sky-50 text-sky-700 border border-sky-100">
                  <CalendarDays className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-3">
                {loading ? (
                  <div className="h-8 w-20 bg-stone-100 animate-pulse rounded-lg" />
                ) : (
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-black text-stone-900">{metrics?.activeRetreatsCount || 0}</span>
                    <span className="text-xs text-stone-500 font-medium">đang mở / {metrics?.totalRetreats || 0} tổng</span>
                  </div>
                )}
                <div className="flex items-center gap-2 mt-2 pt-2 border-t border-stone-100 text-[11px] text-stone-500">
                  <Sparkles className="h-3.5 w-3.5 text-sky-600" />
                  <span>{metrics?.totalEvents || 0} sự kiện đã tổ chức</span>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Card 3: Xác nhận & Điểm danh */}
        {(canReadCheckIn || canReadRetreats) && (
          <Card className="border border-stone-200/80 bg-white shadow-xs rounded-lg overflow-hidden hover:border-amber-300 transition-all">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-stone-500 uppercase tracking-wider">Điểm Danh & Tham Gia</span>
                <div className="p-2 rounded-lg bg-amber-50 text-amber-700 border border-amber-100">
                  <CheckCircle2 className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-3">
                {loading ? (
                  <div className="h-8 w-20 bg-stone-100 animate-pulse rounded-lg" />
                ) : (
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-black text-stone-900">
                      {(metrics?.statusCounts.confirmedAttending || 0) + (metrics?.statusCounts.paidRegistered || 0)}
                    </span>
                    <span className="text-xs text-stone-500 font-medium">đã sẵn sàng</span>
                  </div>
                )}
                <div className="flex items-center gap-2 mt-2 pt-2 border-t border-stone-100 text-[11px] text-stone-500">
                  <BookmarkCheck className="h-3.5 w-3.5 text-amber-600" />
                  <span>{metrics?.statusCounts.checkedInCount || 0} tham gia</span>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Card 4: Bài viết & Biểu mẫu */}
        {(canReadContent || canReadForms) && (
          <Card className="border border-stone-200/80 bg-white shadow-xs rounded-lg overflow-hidden hover:border-purple-300 transition-all">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-stone-500 uppercase tracking-wider">Nội Dung & Biểu Mẫu</span>
                <div className="p-2 rounded-lg bg-purple-50 text-purple-700 border border-purple-100">
                  <Layers className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-3">
                {loading ? (
                  <div className="h-8 w-20 bg-stone-100 animate-pulse rounded-lg" />
                ) : (
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-black text-stone-900">{metrics?.totalContents || 0}</span>
                    <span className="text-xs text-stone-500 font-medium">bài viết & tin tức</span>
                  </div>
                )}
                <div className="flex items-center gap-2 mt-2 pt-2 border-t border-stone-100 text-[11px] text-stone-500">
                  <FileSpreadsheet className="h-3.5 w-3.5 text-purple-600" />
                  <span>{metrics?.totalDynamicForms || 0} mẫu biểu</span>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* ── ACTIVE RETREAT SPOTLIGHT (Permission-gated) ── */}
      {showActiveRetreat && activeRetreat && (
        <div className="bg-gradient-to-r from-emerald-900 via-emerald-800 to-teal-900 rounded-lg p-5 text-white shadow-md relative overflow-hidden">
          <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-emerald-600/10 blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="bg-emerald-400/20 text-emerald-200 border border-emerald-400/30 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-ping" />
                  Khóa Tu Đang Hoạt Động
                </span>
                <span className="text-emerald-200 text-xs font-semibold">
                  {formatDate(activeRetreat.startDate)} — {formatDate(activeRetreat.endDate)}
                </span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${activeRetreat.isActive ? "bg-emerald-500/30 text-emerald-200 border border-emerald-400/40" : "bg-amber-500/30 text-amber-200 border border-amber-400/40"}`}>
                  {activeRetreat.isActive ? "Đang mở ĐK" : "Đã chốt ĐK"}
                </span>
              </div>

              <h2 className="font-heading text-xl sm:text-2xl font-extrabold text-white leading-tight">
                {activeRetreat.title}
              </h2>

              <div className="flex items-center gap-4 text-xs text-emerald-100/80 flex-wrap">
                <span className="flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-emerald-300" /> {activeRetreat.location || "Chùa Vạn Đức"}
                </span>
                <span className="flex items-center gap-1">
                  <CreditCard className="h-3.5 w-3.5 text-emerald-300" />
                  {activeRetreat.cost === 0 ? "Khóa tu miễn phí" : `${activeRetreat.cost.toLocaleString("vi-VN")} đ`}
                </span>
              </div>

              {/* Progress bar */}
              <div className="pt-2 max-w-xl">
                <div className="flex justify-between text-xs text-emerald-200 font-semibold mb-1">
                  <span>Đăng ký</span>
                  <span>
                    {activeRetreat.registeredCount} / {activeRetreat.quantity} tu sinh ({Math.round((activeRetreat.registeredCount / Math.max(activeRetreat.quantity, 1)) * 100)}%)
                  </span>
                </div>
                <div className="w-full h-2 bg-emerald-950/60 rounded-full overflow-hidden border border-emerald-700/40">
                  <div
                    className="h-full bg-emerald-400 rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(100, (activeRetreat.registeredCount / Math.max(activeRetreat.quantity, 1)) * 100)}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Quick Operations Direct to this Retreat (Permission-gated) */}
            <div className="flex flex-col sm:flex-row lg:flex-col gap-2 shrink-0">
              {canReadCheckIn && (
                <Link to={`/admin/retreat-checkin?retreatId=${activeRetreat.id}`} className="w-full">
                  <Button size="sm" className="w-full bg-white text-emerald-900 hover:bg-emerald-50 font-bold text-xs rounded-lg h-9 flex items-center justify-center gap-1.5 shadow-sm">
                    <UserCheck className="h-4 w-4 text-emerald-700" />
                    <span>Điểm Danh Khóa Tu</span>
                  </Button>
                </Link>
              )}

              <div className="flex gap-2">
                {canReadGroups && (
                  <Link to={`/admin/retreat-groups?retreatId=${activeRetreat.id}`} className="flex-1">
                    <Button size="sm" variant="outline" className="w-full border-emerald-600/60 bg-emerald-800/40 hover:bg-emerald-700/60 text-white font-bold text-xs rounded-lg h-8">
                      Chia Gia Đình
                    </Button>
                  </Link>
                )}
                {canReadAoTrang && (
                  <Link to={`/admin/retreat-aotrang?retreatId=${activeRetreat.id}`} className="flex-1">
                    <Button size="sm" variant="outline" className="w-full border-emerald-600/60 bg-emerald-800/40 hover:bg-emerald-700/60 text-white font-bold text-xs rounded-lg h-8">
                      <Shirt className="h-3.5 w-3.5 mr-1" /> Áo Tràng
                    </Button>
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── MAIN CONTENT DUAL COLUMN ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Column (8 cols): Finance Management Hub, Recent Registrations & Monthly Trend */}
        {(canReadRetreats || canReadFinance) && (
          <div className={showRightColumn ? "lg:col-span-8 flex flex-col gap-5" : "lg:col-span-12 flex flex-col gap-5"}>
            {/* ── CỤM QUẢN LÝ THU CHI & SỔ QUỸ (Permission-gated by canReadFinance) ── */}
            {canReadFinance && (
              <Card className="border border-stone-200/80 bg-white shadow-xs rounded-lg overflow-hidden flex flex-col">
                <CardHeader className="bg-stone-50/70 border-b border-stone-200/80 px-4 py-3 flex flex-row items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-lg bg-emerald-100 text-emerald-800">
                      <Wallet className="h-4 w-4" />
                    </div>
                    <div>
                      <CardTitle className="font-heading text-sm font-bold text-stone-900">
                        Quản Lý Thu Chi & Sổ Quỹ Tiền
                      </CardTitle>
                      <p className="text-[11px] text-stone-500">
                        Kỳ báo cáo: Tháng {new Date().getMonth() + 1}/{new Date().getFullYear()}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {canCreateFinance && (
                      <Link to="/admin/finance">
                        <Button
                          size="sm"
                          className="h-7 px-2.5 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg flex items-center gap-1 shadow-2xs"
                        >
                          <Plus className="h-3 w-3" />
                          <span>Lập Phiếu</span>
                        </Button>
                      </Link>
                    )}
                    <Link
                      to="/admin/finance"
                      className="text-xs font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1 hover:underline ml-1"
                    >
                      <span>Xem sổ quỹ</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </CardHeader>

                <CardContent className="p-4 space-y-4">
                  {/* Mini Overview Cards: Tiền Mặt, Ngân Hàng, Dòng Tiền */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="bg-emerald-50/60 border border-emerald-200/80 p-3 rounded-lg">
                      <div className="flex items-center justify-between text-xs text-emerald-800 font-semibold mb-1">
                        <span>Tồn Quỹ Hiện Tại</span>
                        <Wallet className="h-3.5 w-3.5 text-emerald-600" />
                      </div>
                      <div className="text-lg font-black text-emerald-900">
                        {financeSummary ? `${financeSummary.closingBalance.total.toLocaleString("vi-VN")} đ` : "0 đ"}
                      </div>
                      <div className="text-[10px] text-emerald-700 mt-1 flex justify-between">
                        <span>Đầu kỳ: {financeSummary ? financeSummary.openingBalance.total.toLocaleString("vi-VN") : 0}đ</span>
                      </div>
                    </div>

                    <div className="bg-stone-50 border border-stone-200 p-3 rounded-lg">
                      <div className="flex items-center justify-between text-xs text-stone-600 font-semibold mb-1">
                        <span>Quỹ Tiền Mặt</span>
                        <Banknote className="h-3.5 w-3.5 text-amber-600" />
                      </div>
                      <div className="text-lg font-black text-stone-900">
                        {financeSummary ? `${financeSummary.closingBalance.cash.toLocaleString("vi-VN")} đ` : "0 đ"}
                      </div>
                      <div className="text-[10px] text-stone-500 mt-1 flex justify-between">
                        <span>Thu: +{financeSummary ? financeSummary.periodActivity.incomeCash.toLocaleString("vi-VN") : 0}đ</span>
                        <span>Chi: -{financeSummary ? financeSummary.periodActivity.expenseCash.toLocaleString("vi-VN") : 0}đ</span>
                      </div>
                    </div>

                    <div className="bg-stone-50 border border-stone-200 p-3 rounded-lg">
                      <div className="flex items-center justify-between text-xs text-stone-600 font-semibold mb-1">
                        <span>Tài Khoản / CK</span>
                        <Building2 className="h-3.5 w-3.5 text-sky-600" />
                      </div>
                      <div className="text-lg font-black text-stone-900">
                        {financeSummary ? `${financeSummary.closingBalance.bank.toLocaleString("vi-VN")} đ` : "0 đ"}
                      </div>
                      <div className="text-[10px] text-stone-500 mt-1 flex justify-between">
                        <span>Thu: +{financeSummary ? financeSummary.periodActivity.incomeBank.toLocaleString("vi-VN") : 0}đ</span>
                        <span>Chi: -{financeSummary ? financeSummary.periodActivity.expenseBank.toLocaleString("vi-VN") : 0}đ</span>
                      </div>
                    </div>
                  </div>

                  {/* 5 Recent Transactions */}
                  <div>
                    <div className="flex items-center justify-between text-xs font-bold text-stone-700 mb-2">
                      <span>Phiếu Thu Chi Gần Nhất</span>
                      <Link to="/admin/finance" className="text-emerald-700 hover:underline text-[11px] font-semibold">
                        Xem tất cả phiếu thu chi ➔
                      </Link>
                    </div>

                    {financeLoading ? (
                      <div className="p-4 space-y-2">
                        {[1, 2, 3].map((i) => (
                          <div key={i} className="h-8 bg-stone-100 animate-pulse rounded-lg" />
                        ))}
                      </div>
                    ) : recentTransactions.length === 0 ? (
                      <div className="text-center py-6 text-stone-400 text-xs bg-stone-50/50 rounded-lg border border-stone-200/60">
                        Chưa có phiếu thu chi nào trong kỳ này.
                      </div>
                    ) : (
                      <div className="overflow-x-auto border border-stone-200/80 rounded-lg">
                        <Table>
                          <TableHeader className="sticky top-0 bg-stone-100/95 z-10 text-[10px] font-extrabold text-stone-600 uppercase">
                            <TableRow className="h-8 border-b border-stone-200/80">
                              <TableHead className="w-28">Mã Phiếu</TableHead>
                              <TableHead className="w-20 text-center">Ngày</TableHead>
                              <TableHead className="w-16 text-center">Loại</TableHead>
                              <TableHead>Danh Mục / Diễn Giải</TableHead>
                              <TableHead className="text-right">Số Tiền</TableHead>
                              <TableHead className="text-center w-24">Hình Thức</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {recentTransactions.map((tx) => (
                              <TableRow key={tx.id} className="hover:bg-stone-50/80 transition-colors text-xs">
                                <TableCell className="font-bold text-stone-900 whitespace-nowrap">
                                  <Link to="/admin/finance" className="hover:underline hover:text-emerald-700">
                                    {tx.transactionCode}
                                  </Link>
                                </TableCell>
                                <TableCell className="text-center text-stone-500 text-[11px] whitespace-nowrap">
                                  {new Date(tx.transactionDate).toLocaleDateString("vi-VN")}
                                </TableCell>
                                <TableCell className="text-center">
                                  <span
                                    className={`inline-flex px-1.5 py-0.5 rounded text-[10px] font-extrabold border ${tx.type === "Income"
                                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                        : "bg-rose-50 text-rose-700 border-rose-200"
                                      }`}
                                  >
                                    {tx.type === "Income" ? "+ Thu" : "- Chi"}
                                  </span>
                                </TableCell>
                                <TableCell>
                                  <div className="font-bold text-stone-800 line-clamp-1">{tx.category}</div>
                                  <div className="text-[10px] text-stone-500 line-clamp-1">{tx.description}</div>
                                </TableCell>
                                <TableCell
                                  className={`text-right font-black whitespace-nowrap ${tx.type === "Income" ? "text-emerald-700" : "text-rose-700"
                                    }`}
                                >
                                  {tx.type === "Income" ? "+" : "-"}
                                  {tx.amount.toLocaleString("vi-VN")} đ
                                </TableCell>
                                <TableCell className="text-center">
                                  <span className="text-[10px] font-semibold text-stone-600">
                                    {tx.paymentMethod === "Cash" ? "Tiền mặt" : "Chuyển khoản"}
                                  </span>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Recent Registrations Table (Gated by canReadRetreats) */}
            {canReadRetreats && (
              <>
                <Card className="border border-stone-200/80 bg-white shadow-xs rounded-lg overflow-hidden flex flex-col">
                  <CardHeader className="bg-stone-50/70 border-b border-stone-200/80 px-4 py-3 flex flex-row items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4 text-emerald-600" />
                      <CardTitle className="font-heading text-sm font-bold text-stone-900">
                        Đăng Ký Khóa Tu Mới Nhất
                      </CardTitle>
                    </div>
                    <Link
                      to="/admin/retreats"
                      className="text-xs font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1 hover:underline"
                    >
                      <span>Xem tất cả ({metrics?.totalRegistrations || 0})</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  </CardHeader>
                  <CardContent className="p-0">
                    {loading ? (
                      <div className="p-4 space-y-3">
                        {[1, 2, 3, 4].map((i) => (
                          <div key={i} className="h-10 bg-stone-100 animate-pulse rounded-lg" />
                        ))}
                      </div>
                    ) : recentRegistrations.length === 0 ? (
                      <div className="text-center py-10 text-stone-400 text-xs">
                        Chưa có bản ghi đăng ký nào trên hệ thống.
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <Table>
                          <TableHeader className="sticky top-0 bg-stone-100/95 z-10 text-[11px] font-extrabold text-stone-600 uppercase">
                            <TableRow className="h-9 border-b border-stone-200/80">
                              <TableHead className="w-12 text-center">STT</TableHead>
                              <TableHead>Họ và Tên</TableHead>
                              <TableHead>Khóa Tu</TableHead>
                              <TableHead className="text-center">Áo Tràng</TableHead>
                              <TableHead className="text-center">Trạng Thái</TableHead>
                              <TableHead className="text-right">Thời Gian</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {recentRegistrations.map((reg) => (
                              <TableRow key={reg.id} className="hover:bg-stone-50/80 transition-colors text-xs">
                                <TableCell className="text-center font-black text-emerald-700">
                                  #{reg.registrationNumber}
                                </TableCell>
                                <TableCell>
                                  <div className="font-bold text-stone-900 flex items-center gap-1.5">
                                    <span>{reg.fullName}</span>
                                    {reg.dharmaName && (
                                      <span className="text-[11px] font-normal text-stone-500">
                                        ({reg.dharmaName})
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[11px] text-stone-400 flex items-center gap-1 mt-0.5">
                                    <Phone className="h-3 w-3" />
                                    <span>{reg.phoneNumber}</span>
                                  </div>
                                </TableCell>
                                <TableCell className="max-w-[180px]">
                                  <span className="font-medium text-stone-700 line-clamp-1" title={reg.retreatTitle}>
                                    {reg.retreatTitle}
                                  </span>
                                  <span className="text-[10px] text-stone-400 line-clamp-1">
                                    Điểm đón: {reg.pickupPoint || "Tự túc"}
                                  </span>
                                </TableCell>
                                <TableCell className="text-center">
                                  {reg.borrowAoTrang ? (
                                    <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                                      Mượn
                                    </span>
                                  ) : (
                                    <span className="text-[11px] text-stone-400 font-medium">Tự chuẩn bị</span>
                                  )}
                                </TableCell>
                                <TableCell className="text-center">
                                  {getStatusBadge(reg.status)}
                                </TableCell>
                                <TableCell className="text-right text-[11px] text-stone-400 font-medium whitespace-nowrap">
                                  {formatTimeAgo(reg.registrationTime)}
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Monthly Registration Volume */}
                <Card className="border border-stone-200/80 bg-white shadow-xs rounded-lg overflow-hidden">
                  <CardHeader className="bg-stone-50/70 border-b border-stone-200/80 px-4 py-3 flex flex-row items-center justify-between">
                    <div className="flex items-center gap-2">
                      <TrendingUp className="h-4 w-4 text-emerald-600" />
                      <CardTitle className="font-heading text-sm font-bold text-stone-900">
                        Xu Hướng Ghi Danh 6 Tháng Gần Nhất
                      </CardTitle>
                    </div>
                    <span className="text-xs text-stone-500 font-medium">Số lượt đăng ký theo tháng</span>
                  </CardHeader>
                  <CardContent className="p-5">
                    <div className="grid grid-cols-6 gap-3 items-end h-32 pt-4">
                      {monthlyRegistrations.map((m, idx) => {
                        const barHeightPercent = Math.max(12, Math.round((m.count / maxMonthCount) * 100));
                        return (
                          <div key={idx} className="flex flex-col items-center gap-2 h-full justify-end group">
                            <span className="text-[11px] font-bold text-stone-700 opacity-0 group-hover:opacity-100 transition-opacity">
                              {m.count}
                            </span>
                            <div className="w-full max-w-[36px] bg-stone-100 rounded-t-lg overflow-hidden flex items-end h-20">
                              <div
                                className="w-full bg-emerald-600 group-hover:bg-emerald-500 transition-all rounded-t-lg"
                                style={{ height: `${barHeightPercent}%` }}
                              />
                            </div>
                            <span className="text-[11px] font-semibold text-stone-500">{m.month}</span>
                          </div>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>
              </>
            )}
          </div>
        )}

        {/* Right Column (4 cols): Quick Ops, Upcoming Events & Recent Activity */}
        {showRightColumn && (
          <div className={(canReadRetreats || canReadFinance) ? "lg:col-span-4 flex flex-col gap-5" : "lg:col-span-12 max-w-2xl mx-auto flex flex-col gap-5 w-full"}>
            {/* Quick Operations Hub (Permission-gated) */}
            {showAnyQuickOps && (
              <Card className="border border-stone-200/80 bg-white shadow-xs rounded-lg overflow-hidden">
                <CardHeader className="bg-stone-50/70 border-b border-stone-200/80 px-4 py-3">
                  <CardTitle className="font-heading text-sm font-bold text-stone-900">
                    Thao Tác Nhanh
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-3 flex flex-col gap-1.5">
                  {canReadCheckIn && (
                    <Link
                      to="/admin/retreat-checkin"
                      className="flex items-center justify-between p-2.5 hover:bg-emerald-50/70 rounded-lg transition-colors text-stone-800 text-xs font-bold group border border-transparent hover:border-emerald-200"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="p-1.5 rounded-lg bg-emerald-100 text-emerald-800">
                          <UserCheck className="h-4 w-4" />
                        </div>
                        <span>Điểm danh tu sinh</span>
                      </div>
                      <ChevronRight className="h-4 w-4 text-stone-400 group-hover:text-emerald-700 transition-colors" />
                    </Link>
                  )}

                  {canReadGroups && (
                    <Link
                      to="/admin/retreat-groups"
                      className="flex items-center justify-between p-2.5 hover:bg-sky-50/70 rounded-lg transition-colors text-stone-800 text-xs font-bold group border border-transparent hover:border-sky-200"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="p-1.5 rounded-lg bg-sky-100 text-sky-800">
                          <Users className="h-4 w-4" />
                        </div>
                        <span>Phân nhóm & Gia đình</span>
                      </div>
                      <ChevronRight className="h-4 w-4 text-stone-400 group-hover:text-sky-700 transition-colors" />
                    </Link>
                  )}

                  {canReadAoTrang && (
                    <Link
                      to="/admin/retreat-aotrang"
                      className="flex items-center justify-between p-2.5 hover:bg-amber-50/70 rounded-lg transition-colors text-stone-800 text-xs font-bold group border border-transparent hover:border-amber-200"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="p-1.5 rounded-lg bg-amber-100 text-amber-800">
                          <Shirt className="h-4 w-4" />
                        </div>
                        <span>Mượn / Trả áo tràng</span>
                      </div>
                      <ChevronRight className="h-4 w-4 text-stone-400 group-hover:text-amber-700 transition-colors" />
                    </Link>
                  )}

                  {canReadFinance && (
                    <Link
                      to="/admin/finance"
                      className="flex items-center justify-between p-2.5 hover:bg-emerald-50/70 rounded-lg transition-colors text-stone-800 text-xs font-bold group border border-transparent hover:border-emerald-200"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="p-1.5 rounded-lg bg-emerald-100 text-emerald-800">
                          <Wallet className="h-4 w-4" />
                        </div>
                        <span>Sổ quỹ & Quản lý thu chi</span>
                      </div>
                      <ChevronRight className="h-4 w-4 text-stone-400 group-hover:text-emerald-700 transition-colors" />
                    </Link>
                  )}

                  {canReadContent && (
                    <Link
                      to="/admin/content"
                      className="flex items-center justify-between p-2.5 hover:bg-purple-50/70 rounded-lg transition-colors text-stone-800 text-xs font-bold group border border-transparent hover:border-purple-200"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="p-1.5 rounded-lg bg-purple-100 text-purple-800">
                          <FileText className="h-4 w-4" />
                        </div>
                        <span>Quản lý bài viết & tin tức</span>
                      </div>
                      <ChevronRight className="h-4 w-4 text-stone-400 group-hover:text-purple-700 transition-colors" />
                    </Link>
                  )}

                  {canReadForms && (
                    <Link
                      to="/admin/dynamic-forms"
                      className="flex items-center justify-between p-2.5 hover:bg-rose-50/70 rounded-lg transition-colors text-stone-800 text-xs font-bold group border border-transparent hover:border-rose-200"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="p-1.5 rounded-lg bg-rose-100 text-rose-800">
                          <FileSpreadsheet className="h-4 w-4" />
                        </div>
                        <span>Biểu mẫu đăng ký động</span>
                      </div>
                      <ChevronRight className="h-4 w-4 text-stone-400 group-hover:text-rose-700 transition-colors" />
                    </Link>
                  )}

                  {(canReadSettings || canReadSystem) && (
                    <Link
                      to="/admin/system-settings"
                      className="flex items-center justify-between p-2.5 hover:bg-stone-100 rounded-lg transition-colors text-stone-800 text-xs font-bold group border border-transparent hover:border-stone-300"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="p-1.5 rounded-lg bg-stone-100 text-stone-700">
                          <Settings className="h-4 w-4" />
                        </div>
                        <span>Cấu hình giao diện & Hệ thống</span>
                      </div>
                      <ChevronRight className="h-4 w-4 text-stone-400 group-hover:text-stone-700 transition-colors" />
                    </Link>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Upcoming Events (Permission-gated) */}
            {canReadEvents && (
              <Card className="border border-stone-200/80 bg-white shadow-xs rounded-lg overflow-hidden">
                <CardHeader className="bg-stone-50/70 border-b border-stone-200/80 px-4 py-3 flex flex-row items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CalendarDays className="h-4 w-4 text-sky-600" />
                    <CardTitle className="font-heading text-sm font-bold text-stone-900">
                      Sự Kiện Đạo Tràng
                    </CardTitle>
                  </div>
                  <Link to="/admin/events" className="text-xs font-bold text-sky-700 hover:underline">
                    Quản lý
                  </Link>
                </CardHeader>
                <CardContent className="p-3 flex flex-col gap-2.5">
                  {upcomingEvents.length === 0 ? (
                    <div className="text-center py-6 text-stone-400 text-xs">
                      Không có sự kiện nào sắp tới.
                    </div>
                  ) : (
                    upcomingEvents.map((evt) => (
                      <div
                        key={evt.id}
                        className="p-3 rounded-lg bg-stone-50/60 border border-stone-200/60 hover:bg-stone-50 transition-colors flex flex-col gap-1.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          {evt.url ? (
                            <a
                              href={evt.url}
                              target={evt.url.startsWith("http") ? "_blank" : undefined}
                              rel="noopener noreferrer"
                              className="text-xs font-bold text-stone-900 hover:text-emerald-700 line-clamp-1 leading-snug flex items-center gap-1 group/evt"
                              title={evt.title}
                            >
                              <span className="group-hover/evt:underline">{evt.title}</span>
                              <ExternalLink className="h-2.5 w-2.5 shrink-0 text-stone-400 group-hover/evt:text-emerald-700" />
                            </a>
                          ) : (
                            <h4 className="text-xs font-bold text-stone-900 line-clamp-1 leading-snug">
                              {evt.title}
                            </h4>
                          )}
                          <span className="text-[10px] font-bold text-sky-700 bg-sky-50 px-2 py-0.5 rounded border border-sky-100 whitespace-nowrap">
                            {formatDate(evt.date)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-stone-500">
                          <span className="truncate flex items-center gap-1">
                            <MapPin className="h-3 w-3 text-stone-400 shrink-0" />
                            {evt.location || "Chùa Vạn Đức"}
                          </span>
                          <span className="text-stone-600 font-semibold shrink-0">
                            {evt.attendingCount} tham gia
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            )}

            {/* Recent Audit Logs / System Activity (Permission-gated) */}
            {(canReadAuditLogs || canReadSystem) && recentAuditLogs.length > 0 && (
              <Card className="border border-stone-200/80 bg-white shadow-xs rounded-lg overflow-hidden">
                <CardHeader className="bg-stone-50/70 border-b border-stone-200/80 px-4 py-3 flex flex-row items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Activity className="h-4 w-4 text-emerald-600" />
                    <CardTitle className="font-heading text-sm font-bold text-stone-900">
                      Nhật Ký Thao Tác
                    </CardTitle>
                  </div>
                  <Link to="/admin/audit-logs" className="text-xs font-bold text-stone-600 hover:underline">
                    Xem nhật ký
                  </Link>
                </CardHeader>
                <CardContent className="p-3 flex flex-col gap-2">
                  {recentAuditLogs.map((log) => (
                    <div key={log.id} className="text-xs pb-2 border-b border-stone-100 last:border-0 last:pb-0">
                      <div className="flex items-center justify-between text-[10px] text-stone-400">
                        <span className="font-bold text-stone-700">{log.userFullName || "Hệ thống"}</span>
                        <span>{formatTimeAgo(log.timestamp)}</span>
                      </div>
                      <p className="text-[11px] text-stone-600 line-clamp-1 mt-0.5 font-medium">
                        {log.description || `${log.action} trên ${log.entityName}`}
                      </p>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
