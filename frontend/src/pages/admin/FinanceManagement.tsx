import React, { useEffect, useState } from "react";
import { api } from "@/services/api";
import { useAuth } from "@/context/AuthContext";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Wallet,
  ArrowDownLeft,
  ArrowUpRight,
  Plus,
  Minus,
  Search,
  Download,
  Banknote,
  Sparkles,
  Building2,
  Settings,
  Trash2,
  Edit2,
  Eye,
  RefreshCw,
  Phone,
  X
} from "lucide-react";

interface CashTransactionItem {
  id: string;
  transactionCode: string;
  type: string; // "Income" or "Expense"
  category: string;
  amount: number;
  transactionDate: string;
  paymentMethod: string; // "Cash" or "BankTransfer"
  source: string;
  retreatId?: string;
  retreatTitle?: string;
  retreatRegistrationId?: string;
  payerOrReceiver: string;
  phoneNumber?: string;
  description: string;
  notes?: string;
  attachmentUrl?: string;
  createdByUserName?: string;
  createdAt: string;
}

interface FundSummaryData {
  periodStart: string;
  periodEnd: string;
  openingBalance: {
    cash: number;
    bank: number;
    total: number;
  };
  periodActivity: {
    incomeCash: number;
    incomeBank: number;
    totalIncome: number;
    expenseCash: number;
    expenseBank: number;
    totalExpense: number;
    netChange: number;
  };
  closingBalance: {
    cash: number;
    bank: number;
    total: number;
  };
  monthlyTrends: Array<{
    month: string;
    monthNumber: number;
    yearNumber: number;
    income: number;
    expense: number;
    net: number;
  }>;
}

export const FinanceManagement: React.FC = () => {
  const { hasPermission } = useAuth();
  const canCreate = hasPermission("ManageFinance", "create");
  const canUpdate = hasPermission("ManageFinance", "update");
  const canDelete = hasPermission("ManageFinance", "delete");

  // Date selection state
  const currentDate = new Date();
  const [selectedMonth, setSelectedMonth] = useState<number>(currentDate.getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState<number>(currentDate.getFullYear());
  const [filterMode, setFilterMode] = useState<"month" | "range">("month");
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");

  // Data states
  const [transactions, setTransactions] = useState<CashTransactionItem[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [pageSize] = useState<number>(20);
  const [summary, setSummary] = useState<FundSummaryData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  // Filters
  const [typeFilter, setTypeFilter] = useState<string>(""); // "" (All), "Income", "Expense"
  const [sourceFilter, setSourceFilter] = useState<string>(""); // "" (All), "RetreatRegistration", "Manual"
  const [methodFilter, setMethodFilter] = useState<string>(""); // "" (All), "Cash", "BankTransfer"
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Modals
  const [isCreateOpen, setIsCreateOpen] = useState<boolean>(false);
  const [modalType, setModalType] = useState<"Income" | "Expense">("Income");
  const [editingItem, setEditingItem] = useState<CashTransactionItem | null>(null);
  const [viewingItem, setViewingItem] = useState<CashTransactionItem | null>(null);
  const [isInitialBalanceOpen, setIsInitialBalanceOpen] = useState<boolean>(false);

  // Initial balance form
  const [initCash, setInitCash] = useState<string>("0");
  const [initBank, setInitBank] = useState<string>("0");

  // Create/Edit form state
  const [formCategory, setFormCategory] = useState<string>("");
  const [formAmount, setFormAmount] = useState<string>("");
  const [formMethod, setFormMethod] = useState<"Cash" | "BankTransfer">("BankTransfer");
  const [formDate, setFormDate] = useState<string>("");
  const [formPayerReceiver, setFormPayerReceiver] = useState<string>("");
  const [formPhone, setFormPhone] = useState<string>("");
  const [formDescription, setFormDescription] = useState<string>("");
  const [formNotes, setFormNotes] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Toast message
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" | "info" } | null>(null);

  const showToast = (message: string, type: "success" | "error" | "info" = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  // Predefined categories
  const incomeCategories = [
    "Đăng ký khóa tu",
    "Góp quỹ",
    "Tài trợ",
    "Thu khác"
  ];

  const expenseCategories = [
    "In ấn",
    "Mua sắm",
    "Di chuyển",
    "Hoàn phí",
    "Chi khác"
  ];

  // Fetch summary and transactions
  const loadData = async (isManual = false) => {
    if (isManual) setRefreshing(true);
    else setLoading(true);

    try {
      const summaryParams: any = {};
      const txParams: any = { page, pageSize };

      if (filterMode === "month") {
        summaryParams.month = selectedMonth;
        summaryParams.year = selectedYear;
        txParams.month = selectedMonth;
        txParams.year = selectedYear;
      } else {
        if (startDate) {
          summaryParams.startDate = startDate;
          txParams.startDate = startDate;
        }
        if (endDate) {
          summaryParams.endDate = endDate;
          txParams.endDate = endDate;
        }
      }

      if (typeFilter) txParams.type = typeFilter;
      if (sourceFilter) txParams.source = sourceFilter;
      if (methodFilter) txParams.paymentMethod = methodFilter;
      if (searchQuery.trim()) txParams.search = searchQuery.trim();

      const [summaryRes, txRes] = await Promise.all([
        api.finance.getFundSummary(summaryParams),
        api.finance.getTransactions(txParams),
      ]);

      setSummary(summaryRes);
      setTransactions(txRes.items || []);
      setTotalCount(txRes.totalCount || 0);
    } catch (err: any) {
      console.error("Error loading finance data", err);
      showToast("Lỗi khi nạp dữ liệu thu chi & quỹ!", "error");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedMonth, selectedYear, filterMode, startDate, endDate, typeFilter, sourceFilter, methodFilter, page, pageSize]);

  // Load initial balance settings
  const handleOpenInitialBalance = async () => {
    try {
      const res = await api.finance.getInitialBalance();
      setInitCash(res.initialCash.toString());
      setInitBank(res.initialBank.toString());
      setIsInitialBalanceOpen(true);
    } catch (err) {
      showToast("Lỗi khi nạp cấu hình số dư ban đầu", "error");
    }
  };

  const handleSaveInitialBalance = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.finance.setInitialBalance({
        initialCash: parseFloat(initCash) || 0,
        initialBank: parseFloat(initBank) || 0,
      });
      showToast("Đã lưu số dư ban đầu thành công!", "success");
      setIsInitialBalanceOpen(false);
      loadData(true);
    } catch (err) {
      showToast("Lỗi khi lưu số dư ban đầu!", "error");
    }
  };

  // Open Create Dialog
  const handleOpenCreate = (type: "Income" | "Expense") => {
    setModalType(type);
    setEditingItem(null);
    setFormCategory(type === "Income" ? "Cúng dường / Công đức" : "Ẩm thực / Nấu ăn tu sinh");
    setFormAmount("");
    setFormMethod("BankTransfer");
    setFormDate(new Date().toISOString().slice(0, 10));
    setFormPayerReceiver("");
    setFormPhone("");
    setFormDescription("");
    setFormNotes("");
    setIsCreateOpen(true);
  };

  // Open Edit Dialog
  const handleOpenEdit = (item: CashTransactionItem) => {
    setEditingItem(item);
    setModalType(item.type as "Income" | "Expense");
    setFormCategory(item.category);
    setFormAmount(item.amount.toString());
    setFormMethod(item.paymentMethod as "Cash" | "BankTransfer");
    setFormDate(new Date(item.transactionDate).toISOString().slice(0, 10));
    setFormPayerReceiver(item.payerOrReceiver || "");
    setFormPhone(item.phoneNumber || "");
    setFormDescription(item.description);
    setFormNotes(item.notes || "");
    setIsCreateOpen(true);
  };

  // Submit Create / Edit
  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    const amountNum = parseFloat(formAmount.replace(/[^0-9.]/g, ""));
    if (!amountNum || amountNum <= 0) {
      showToast("Vui lòng nhập số tiền hợp lệ lớn hơn 0!", "error");
      return;
    }

    setIsSubmitting(true);
    try {
      const payload: any = {
        type: modalType,
        category: formCategory,
        amount: amountNum,
        paymentMethod: formMethod,
        transactionDate: formDate ? new Date(formDate) : new Date(),
        payerOrReceiver: formPayerReceiver,
        phoneNumber: formPhone,
        description: formDescription,
        notes: formNotes,
      };

      if (editingItem) {
        await api.finance.updateTransaction(editingItem.id, payload);
        showToast(`Đã cập nhật phiếu ${editingItem.transactionCode} thành công!`, "success");
      } else {
        await api.finance.createTransaction(payload);
        showToast(`Đã tạo phiếu ${modalType === "Income" ? "Thu" : "Chi"} thành công!`, "success");
      }

      setIsCreateOpen(false);
      loadData(true);
    } catch (err: any) {
      showToast(err.message || "Lỗi khi lưu phiếu thu chi!", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Delete transaction
  const handleDeleteTransaction = async (item: CashTransactionItem) => {
    if (!window.confirm(`Bạn có chắc chắn muốn xóa phiếu "${item.transactionCode}" (${formatCurrency(item.amount)})?`)) {
      return;
    }

    try {
      await api.finance.deleteTransaction(item.id);
      showToast(`Đã xóa phiếu ${item.transactionCode} thành công!`, "success");
      loadData(true);
    } catch (err) {
      showToast("Lỗi khi xóa phiếu thu chi!", "error");
    }
  };

  // Export Excel
  const handleExportExcel = () => {
    if (transactions.length === 0) {
      showToast("Không có dữ liệu thu chi để xuất file!", "error");
      return;
    }

    const title = `So_Quy_Thu_Chi_${filterMode === "month" ? `T${selectedMonth}_${selectedYear}` : "Tuy_Chon"}`;
    let html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta charset="utf-8" />
  <style>
    body { font-family: 'Nunito Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
    table { border-collapse: collapse; width: 100%; }
    th { background-color: #059669; color: #ffffff; font-weight: bold; border: 1px solid #d1d5db; padding: 8px; }
    td { border: 1px solid #e5e7eb; padding: 6px; }
    .income { color: #047857; font-weight: bold; }
    .expense { color: #dc2626; font-weight: bold; }
  </style>
</head>
<body>
  <h2 style="text-align: center; color: #047857;">SỔ QUỸ THU CHI — CHÙA VẠN ĐỨC</h2>
  <p style="text-align: center;">Kỳ báo cáo: ${filterMode === "month" ? `Tháng ${selectedMonth}/${selectedYear}` : `Từ ${startDate} đến ${endDate}`}</p>
  <br/>
  <table>
    <thead>
      <tr>
        <th>STT</th>
        <th>Mã Phiếu</th>
        <th>Ngày Chứng Từ</th>
        <th>Loại</th>
        <th>Danh Mục</th>
        <th>Số Tiền (VND)</th>
        <th>Hình Thức</th>
        <th>Người Nộp / Nhận</th>
        <th>Diễn Giải</th>
        <th>Nguồn Gốc</th>
      </tr>
    </thead>
    <tbody>`;

    transactions.forEach((tx, idx) => {
      html += `
      <tr>
        <td style="text-align: center;">${idx + 1}</td>
        <td><b>${tx.transactionCode}</b></td>
        <td style="text-align: center;">${new Date(tx.transactionDate).toLocaleDateString("vi-VN")}</td>
        <td style="text-align: center;" class="${tx.type === 'Income' ? 'income' : 'expense'}">${tx.type === 'Income' ? 'Thu' : 'Chi'}</td>
        <td>${tx.category}</td>
        <td style="text-align: right; font-weight: bold;">${tx.amount.toLocaleString("vi-VN")}</td>
        <td style="text-align: center;">${tx.paymentMethod === 'Cash' ? 'Tiền mặt' : 'Chuyển khoản'}</td>
        <td>${tx.payerOrReceiver || '—'}</td>
        <td>${tx.description}</td>
        <td>${tx.source === 'RetreatRegistration' ? 'Khóa tu' : 'Phiếu'}</td>
      </tr>`;
    });

    html += `</tbody></table><br/>`;

    if (summary) {
      html += `
      <table style="width: 50%;">
        <tr><td><b>Số dư đầu kỳ:</b></td><td style="text-align: right;"><b>${summary.openingBalance.total.toLocaleString("vi-VN")} đ</b></td></tr>
        <tr><td><b>Tổng phát sinh Thu:</b></td><td style="text-align: right; color: #047857;"><b>+${summary.periodActivity.totalIncome.toLocaleString("vi-VN")} đ</b></td></tr>
        <tr><td><b>Tổng phát sinh Chi:</b></td><td style="text-align: right; color: #dc2626;"><b>-${summary.periodActivity.totalExpense.toLocaleString("vi-VN")} đ</b></td></tr>
        <tr style="background-color: #f3f4f6;"><td><b>TỒN QUỸ CUỐI KỲ:</b></td><td style="text-align: right; color: #059669; font-size: 13pt;"><b>${summary.closingBalance.total.toLocaleString("vi-VN")} đ</b></td></tr>
      </table>`;
    }

    html += `</body></html>`;

    const blob = new Blob([html], { type: "application/vnd.ms-excel;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${title}.xls`;
    link.click();
    showToast("Đã xuất file Excel Sổ Quỹ thành công!", "success");
  };

  const formatCurrency = (amount: number) => {
    return `${amount.toLocaleString("vi-VN")} đ`;
  };

  return (
    <div
      className="flex-1 min-h-0 overflow-y-auto space-y-4 pr-1 pb-10"
      style={{ fontFamily: "'Nunito Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" }}
    >
      {/* Toast Alert */}
      {toast && (
        <div
          className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-xl shadow-lg border text-xs font-bold flex items-center gap-2 animate-in fade-in slide-in-from-top-3 ${toast.type === "success"
            ? "bg-emerald-50 text-emerald-800 border-emerald-200"
            : toast.type === "error"
              ? "bg-rose-50 text-rose-800 border-rose-200"
              : "bg-sky-50 text-sky-800 border-sky-200"
            }`}
        >
          <span>{toast.message}</span>
        </div>
      )}

      {/* ── TOP HEADER & ACTIONS BAR ── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-stone-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-emerald-100 text-emerald-800">
              <Wallet className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-stone-900 leading-tight">
                Quản Lý Thu Chi & Sổ Quỹ Tiền
              </h1>
              <p className="text-xs text-stone-500 mt-0.5">
                Kỳ ghi nhận:{" "}
                <span className="font-bold text-emerald-700">
                  {filterMode === "month" ? `Tháng ${selectedMonth}/${selectedYear}` : `Từ ${startDate || "—"} đến ${endDate || "—"}`}
                </span>
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="outline"
            size="sm"
            onClick={() => loadData(true)}
            disabled={refreshing || loading}
            className="h-8 px-3 text-xs font-semibold border-stone-300 text-stone-700 hover:bg-stone-50 rounded-xl flex items-center gap-1.5 shadow-2xs"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin text-emerald-600" : "text-stone-500"}`} />
            <span>Làm mới</span>
          </Button>

          {canUpdate && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleOpenInitialBalance}
              className="h-8 px-3 text-xs font-semibold border-stone-300 text-stone-700 hover:bg-stone-50 rounded-xl flex items-center gap-1.5 shadow-2xs"
            >
              <Settings className="h-3.5 w-3.5 text-stone-500" />
              <span>Số dư ban đầu</span>
            </Button>
          )}

          <Button
            variant="outline"
            size="sm"
            onClick={handleExportExcel}
            className="h-8 px-3 text-xs font-semibold border-emerald-300 text-emerald-800 hover:bg-emerald-50 rounded-xl flex items-center gap-1.5 shadow-2xs"
          >
            <Download className="h-3.5 w-3.5 text-emerald-600" />
            <span>Xuất Excel</span>
          </Button>

          {canCreate && (
            <>
              <Button
                size="sm"
                onClick={() => handleOpenCreate("Income")}
                className="h-8 px-3 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl flex items-center gap-1.5 shadow-xs"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Lập Phiếu Thu</span>
              </Button>

              <Button
                size="sm"
                onClick={() => handleOpenCreate("Expense")}
                className="h-8 px-3 text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white rounded-xl flex items-center gap-1.5 shadow-xs"
              >
                <Minus className="h-3.5 w-3.5" />
                <span>Lập Phiếu Chi</span>
              </Button>
            </>
          )}
        </div>
      </div>

      {/* ── PERIOD SELECTOR & CALCULATION STRIP ── */}
      <Card className="border border-stone-200 bg-white shadow-xs rounded-2xl overflow-hidden">
        <CardContent className="p-3.5 sm:p-4">
          <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
            {/* Filter mode and selectors */}
            <div className="flex items-center gap-3 flex-wrap">
              <div className="flex bg-stone-100 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setFilterMode("month")}
                  className={`px-3 py-1 text-xs font-bold rounded-lg transition-all ${filterMode === "month" ? "bg-white text-emerald-800 shadow-2xs" : "text-stone-600 hover:text-stone-900"
                    }`}
                >
                  Theo Tháng
                </button>
                <button
                  type="button"
                  onClick={() => setFilterMode("range")}
                  className={`px-3 py-1 text-xs font-bold rounded-lg transition-all ${filterMode === "range" ? "bg-white text-emerald-800 shadow-2xs" : "text-stone-600 hover:text-stone-900"
                    }`}
                >
                  Khoảng Ngày
                </button>
              </div>

              {filterMode === "month" ? (
                <div className="flex items-center gap-2">
                  <select
                    value={selectedMonth}
                    onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
                    className="h-8 px-2.5 bg-stone-50 border border-stone-300 rounded-xl text-xs font-bold text-stone-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((m) => (
                      <option key={m} value={m}>
                        Tháng {m}
                      </option>
                    ))}
                  </select>
                  <select
                    value={selectedYear}
                    onChange={(e) => setSelectedYear(parseInt(e.target.value))}
                    className="h-8 px-2.5 bg-stone-50 border border-stone-300 rounded-xl text-xs font-bold text-stone-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    {[2024, 2025, 2026, 2027, 2028].map((y) => (
                      <option key={y} value={y}>
                        Năm {y}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="flex items-center gap-1">
                    <span className="text-xs text-stone-500">Từ:</span>
                    <Input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="h-8 text-xs bg-stone-50 border-stone-300 rounded-xl w-36"
                    />
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="text-xs text-stone-500">Đến:</span>
                    <Input
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="h-8 text-xs bg-stone-50 border-stone-300 rounded-xl w-36"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ── 4 PRIMARY FUND OVERVIEW CARDS ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Tổng Tồn Quỹ Cuối Kỳ */}
        <Card className="border border-emerald-200 bg-gradient-to-br from-emerald-500 to-teal-700 text-white shadow-xs rounded-2xl overflow-hidden">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-wider text-emerald-100">
                Tồn Quỹ Cuối Kỳ
              </span>
              <div className="p-2 rounded-xl bg-white/15 text-white">
                <Wallet className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl tracking-tight">
                {formatCurrency(summary?.closingBalance.total || 0)}
              </div>
              <div className="mt-2 pt-2 border-t border-white/20 text-[11px] text-emerald-100 flex items-center justify-between">
                <span>Số dư đầu kỳ:</span>
                <span className="font-bold">{formatCurrency(summary?.openingBalance.total || 0)}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Card 2: Quỹ Tiền Mặt */}
        <Card className="border border-stone-200 bg-white shadow-xs rounded-2xl overflow-hidden hover:border-amber-300 transition-all">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs text-stone-500 uppercase tracking-wider">
                Quỹ Tiền Mặt (Cash)
              </span>
              <div className="p-2 rounded-xl bg-amber-50 text-amber-700 border border-amber-200">
                <Banknote className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-xl text-stone-900">
                {formatCurrency(summary?.closingBalance.cash || 0)}
              </div>
              <div className="mt-2 pt-2 border-t border-stone-100 text-[11px] text-stone-500 flex items-center justify-between">
                <span>Thu: +{formatCurrency(summary?.periodActivity.incomeCash || 0)}</span>
                <span>Chi: -{formatCurrency(summary?.periodActivity.expenseCash || 0)}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Card 3: Quỹ Tài Khoản Ngân Hàng */}
        <Card className="border border-stone-200 bg-white shadow-xs rounded-2xl overflow-hidden hover:border-sky-300 transition-all">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs text-stone-500 uppercase tracking-wider">
                Tài Khoản / Chuyển Khoản
              </span>
              <div className="p-2 rounded-xl bg-sky-50 text-sky-700 border border-sky-200">
                <Building2 className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-xl text-stone-900">
                {formatCurrency(summary?.closingBalance.bank || 0)}
              </div>
              <div className="mt-2 pt-2 border-t border-stone-100 text-[11px] text-stone-500 flex items-center justify-between">
                <span>Thu: +{formatCurrency(summary?.periodActivity.incomeBank || 0)}</span>
                <span>Chi: -{formatCurrency(summary?.periodActivity.expenseBank || 0)}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Card 4: Dòng tiền thuần trong kỳ */}
        <Card className="border border-stone-200 bg-white shadow-xs rounded-2xl overflow-hidden hover:border-emerald-300 transition-all">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs text-stone-500 uppercase tracking-wider">
                Dòng Tiền Thuần Trong Kỳ
              </span>
              <div className={`p-2 rounded-xl border ${(summary?.periodActivity.netChange || 0) >= 0
                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                : "bg-rose-50 text-rose-700 border-rose-200"
                }`}>
                {(summary?.periodActivity.netChange || 0) >= 0 ? (
                  <ArrowDownLeft className="h-4 w-4" />
                ) : (
                  <ArrowUpRight className="h-4 w-4" />
                )}
              </div>
            </div>
            <div className="mt-3">
              <div className={`text-xl ${(summary?.periodActivity.netChange || 0) >= 0 ? "text-emerald-700" : "text-rose-700"
                }`}>
                {(summary?.periodActivity.netChange || 0) >= 0 ? "+" : ""}
                {formatCurrency(summary?.periodActivity.netChange || 0)}
              </div>
              <div className="mt-2 pt-2 border-t border-stone-100 text-[11px] text-stone-500 flex items-center justify-between">
                <span className="text-emerald-700">Tổng Thu: +{formatCurrency(summary?.periodActivity.totalIncome || 0)}</span>
                <span className="text-rose-700">Tổng Chi: -{formatCurrency(summary?.periodActivity.totalExpense || 0)}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ── FILTER TABS & SEARCH BAR ── */}
      <Card className="border border-stone-200 bg-white shadow-xs rounded-2xl overflow-hidden">
        <CardContent className="p-3 sm:p-4">
          <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
            {/* Filter Tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
              <button
                type="button"
                onClick={() => { setTypeFilter(""); setSourceFilter(""); }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${typeFilter === "" && sourceFilter === ""
                  ? "bg-stone-900 text-white shadow-2xs"
                  : "bg-stone-100 text-stone-600 hover:bg-stone-200"
                  }`}
              >
                Tất cả ({totalCount})
              </button>
              <button
                type="button"
                onClick={() => { setTypeFilter("Income"); setSourceFilter(""); }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1 ${typeFilter === "Income" && sourceFilter === ""
                  ? "bg-emerald-600 text-white shadow-2xs"
                  : "bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                  }`}
              >
                <Plus className="h-3 w-3" /> Phiếu Thu
              </button>
              <button
                type="button"
                onClick={() => { setTypeFilter("Expense"); setSourceFilter(""); }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1 ${typeFilter === "Expense" && sourceFilter === ""
                  ? "bg-rose-600 text-white shadow-2xs"
                  : "bg-rose-50 text-rose-800 hover:bg-rose-100"
                  }`}
              >
                <Minus className="h-3 w-3" /> Phiếu Chi
              </button>
              <button
                type="button"
                onClick={() => { setTypeFilter(""); setSourceFilter("RetreatRegistration"); }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1 ${sourceFilter === "RetreatRegistration"
                  ? "bg-sky-600 text-white shadow-2xs"
                  : "bg-sky-50 text-sky-800 hover:bg-sky-100"
                  }`}
              >
                <Sparkles className="h-3 w-3" /> Tự động từ Khóa Tu
              </button>
              <button
                type="button"
                onClick={() => { setTypeFilter(""); setSourceFilter("Manual"); }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${sourceFilter === "Manual"
                  ? "bg-amber-600 text-white shadow-2xs"
                  : "bg-amber-50 text-amber-800 hover:bg-amber-100"
                  }`}
              >
                Lập Thủ Công
              </button>
            </div>

            {/* Payment Method Filter & Search */}
            <div className="flex items-center gap-2">
              <select
                value={methodFilter}
                onChange={(e) => setMethodFilter(e.target.value)}
                className="h-9 px-2.5 bg-stone-50 border border-stone-300 rounded-xl text-xs font-semibold text-stone-750 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="">Tất cả hình thức</option>
                <option value="Cash">Tiền mặt</option>
                <option value="BankTransfer">Chuyển khoản</option>
              </select>

              <div className="relative flex-1 sm:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-stone-400" />
                <Input
                  type="text"
                  placeholder="Tìm mã phiếu, người nộp/nhận, nội dung..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="h-9 pl-8 text-xs bg-stone-50 border-stone-300 rounded-xl"
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ── TRANSACTIONS TABLE ── */}
      <Card className="border border-stone-200 bg-white shadow-xs rounded-2xl overflow-hidden">
        <CardContent className="p-0">
          {loading ? (
            <div className="p-8 text-center text-xs text-stone-500 space-y-3">
              <RefreshCw className="h-6 w-6 animate-spin mx-auto text-emerald-600" />
              <p>Đang nạp dữ liệu sổ quỹ thu chi...</p>
            </div>
          ) : transactions.length === 0 ? (
            <div className="p-12 text-center text-xs text-stone-400 space-y-2">
              <Wallet className="h-8 w-8 mx-auto text-stone-300" />
              <p className="font-bold text-stone-600">Không có phiếu thu chi nào trong kỳ này.</p>
              <p>Bạn có thể bấm "+ Lập Phiếu Thu" hoặc "- Lập Phiếu Chi" để ghi nhận phát sinh.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-stone-50 border-b border-stone-200">
                  <TableRow className="h-10 text-[11px] font-extrabold text-stone-700 uppercase tracking-wider">
                    <TableHead className="w-12 text-center">STT</TableHead>
                    <TableHead className="w-32">Mã Phiếu</TableHead>
                    <TableHead className="w-28 text-center">Ngày</TableHead>
                    <TableHead className="w-20 text-center">Loại</TableHead>
                    <TableHead className="w-40">Danh Mục</TableHead>
                    <TableHead className="w-36 text-right">Số Tiền</TableHead>
                    <TableHead className="w-28 text-center">Hình Thức</TableHead>
                    <TableHead className="w-44">Người Nộp / Nhận</TableHead>
                    <TableHead className="min-w-[200px]">Diễn Giải / Nội Dung</TableHead>
                    <TableHead className="w-28 text-center">Nguồn Gốc</TableHead>
                    <TableHead className="w-24 text-right">Thao Tác</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {transactions.map((tx, idx) => (
                    <TableRow key={tx.id} className="hover:bg-stone-50 text-xs transition-colors border-b border-stone-100">
                      <TableCell className="text-center font-semibold text-stone-400">
                        {(page - 1) * pageSize + idx + 1}
                      </TableCell>
                      <TableCell className="font-bold text-stone-900 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setViewingItem(tx)}
                          className="hover:underline hover:text-emerald-700 text-left font-bold"
                        >
                          {tx.transactionCode}
                        </button>
                      </TableCell>
                      <TableCell className="text-center text-stone-500 whitespace-nowrap">
                        {new Date(tx.transactionDate).toLocaleDateString("vi-VN")}
                      </TableCell>
                      <TableCell className="text-center">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${tx.type === "Income"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-rose-50 text-rose-700 border-rose-200"
                            }`}
                        >
                          {tx.type === "Income" ? "+ Thu" : "- Chi"}
                        </span>
                      </TableCell>
                      <TableCell className="font-semibold text-stone-700">
                        {tx.category}
                      </TableCell>
                      <TableCell className={`text-right text-sm whitespace-nowrap ${tx.type === "Income" ? "text-emerald-700" : "text-rose-700"
                        }`}>
                        {tx.type === "Income" ? "+" : "-"}
                        {tx.amount.toLocaleString("vi-VN")} đ
                      </TableCell>
                      <TableCell className="text-center">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-stone-100 text-stone-700">
                          {tx.paymentMethod === "Cash" ? (
                            <>
                              <Banknote className="h-3 w-3 text-amber-600" /> Tiền mặt
                            </>
                          ) : (
                            <>
                              <Building2 className="h-3 w-3 text-sky-600" /> C.Khoản
                            </>
                          )}
                        </span>
                      </TableCell>
                      <TableCell>
                        <div className="font-bold text-stone-850 line-clamp-1">{tx.payerOrReceiver || "—"}</div>
                        {tx.phoneNumber && (
                          <div className="text-[10px] text-stone-400 flex items-center gap-1 mt-0.5">
                            <Phone className="h-2.5 w-2.5" /> {tx.phoneNumber}
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="text-stone-750 line-clamp-2 leading-relaxed" title={tx.description}>
                          {tx.description}
                        </div>
                        {tx.retreatTitle && (
                          <div className="text-[10px] text-emerald-700 font-bold mt-0.5">
                            Khóa tu: {tx.retreatTitle}
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="text-center">
                        <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold border ${tx.source === "RetreatRegistration"
                          ? "bg-sky-50 text-sky-700 border-sky-200"
                          : "bg-stone-50 text-stone-600 border-stone-200"
                          }`}>
                          {tx.source === "RetreatRegistration" ? "Khóa Tu (Tự động)" : "Thủ công"}
                        </span>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setViewingItem(tx)}
                            className="h-7 w-7 p-0 text-stone-500 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg"
                            title="Xem chi tiết phiếu"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </Button>
                          {canUpdate && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleOpenEdit(tx)}
                              className="h-7 w-7 p-0 text-stone-500 hover:text-amber-700 hover:bg-amber-50 rounded-lg"
                              title="Sửa phiếu"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </Button>
                          )}
                          {canDelete && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleDeleteTransaction(tx)}
                              className="h-7 w-7 p-0 text-stone-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg"
                              title="Xóa phiếu"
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

          {/* Pagination */}
          {totalCount > pageSize && (
            <div className="p-3 border-t border-stone-200 flex items-center justify-between text-xs text-stone-500">
              <span>Hiển thị {transactions.length} trên tổng số {totalCount} phiếu</span>
              <div className="flex items-center gap-1">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={page <= 1}
                  onClick={() => setPage(page - 1)}
                  className="h-7 px-2.5 rounded-lg border-stone-300 text-xs"
                >
                  Trang trước
                </Button>
                <span className="px-2 font-bold text-stone-800">
                  {page} / {Math.ceil(totalCount / pageSize)}
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={page >= Math.ceil(totalCount / pageSize)}
                  onClick={() => setPage(page + 1)}
                  className="h-7 px-2.5 rounded-lg border-stone-300 text-xs"
                >
                  Trang sau
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* ── MODAL LẬP / SỬA PHIẾU THU CHI ── */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-2xl border border-stone-200 w-full max-w-lg overflow-hidden my-8">
            <div className={`p-4 border-b flex items-center justify-between ${modalType === "Income" ? "bg-emerald-50 border-emerald-200" : "bg-rose-50 border-rose-200"
              }`}>
              <div className="flex items-center gap-2">
                <div className={`p-2 rounded-xl text-white ${modalType === "Income" ? "bg-emerald-600" : "bg-rose-600"}`}>
                  {modalType === "Income" ? <Plus className="h-4 w-4" /> : <Minus className="h-4 w-4" />}
                </div>
                <div>
                  <h3 className={`text-base font-bold ${modalType === "Income" ? "text-emerald-900" : "text-rose-900"}`}>
                    {editingItem ? `Sửa Phiếu ${editingItem.transactionCode}` : modalType === "Income" ? "Lập Phiếu Thu Mới" : "Lập Phiếu Chi Mới"}
                  </h3>
                  <p className="text-[11px] text-stone-500">
                    {modalType === "Income" ? "Ghi nhận phát sinh tăng tiền quỹ" : "Ghi nhận phát sinh giảm tiền quỹ"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsCreateOpen(false)}
                className="p-1 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitForm} className="p-5 space-y-4">
              {/* Type Switcher (only when creating) */}
              {!editingItem && (
                <div className="grid grid-cols-2 gap-2 bg-stone-100 p-1 rounded-xl">
                  <button
                    type="button"
                    onClick={() => { setModalType("Income"); setFormCategory("Cúng dường / Công đức"); }}
                    className={`py-1.5 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${modalType === "Income" ? "bg-emerald-600 text-white shadow-2xs" : "text-stone-600 hover:text-stone-900"
                      }`}
                  >
                    <Plus className="h-3.5 w-3.5" /> Phiếu Thu (+)
                  </button>
                  <button
                    type="button"
                    onClick={() => { setModalType("Expense"); setFormCategory("Ẩm thực / Nấu ăn tu sinh"); }}
                    className={`py-1.5 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${modalType === "Expense" ? "bg-rose-600 text-white shadow-2xs" : "text-stone-600 hover:text-stone-900"
                      }`}
                  >
                    <Minus className="h-3.5 w-3.5" /> Phiếu Chi (-)
                  </button>
                </div>
              )}

              {/* Amount input with VND format */}
              <div className="space-y-1">
                <Label className="text-xs font-bold text-stone-700">
                  Số Tiền (VND) <span className="text-rose-500">*</span>
                </Label>
                <div className="relative">
                  <Input
                    type="number"
                    min={1000}
                    step={1000}
                    required
                    placeholder="Nhập số tiền..."
                    value={formAmount}
                    onChange={(e) => setFormAmount(e.target.value)}
                    className="h-10 text-base font-black text-stone-900 bg-stone-50/60 border-stone-300 rounded-xl"
                  />
                  {formAmount && parseFloat(formAmount) > 0 && (
                    <div className="text-right text-xs font-bold text-emerald-700 mt-1">
                      = {parseFloat(formAmount).toLocaleString("vi-VN")} đ
                    </div>
                  )}
                </div>
              </div>

              {/* Category & Payment Method */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs font-bold text-stone-700">
                    Danh Mục <span className="text-rose-500">*</span>
                  </Label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    className="w-full h-10 px-3 bg-stone-50/60 border border-stone-300 rounded-xl text-xs font-bold text-stone-850 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    {(modalType === "Income" ? incomeCategories : expenseCategories).map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-bold text-stone-700">
                    Hình Thức Thanh Toán <span className="text-rose-500">*</span>
                  </Label>
                  <div className="grid grid-cols-2 gap-1.5 h-10 bg-stone-100 p-1 rounded-xl">
                    <button
                      type="button"
                      onClick={() => setFormMethod("BankTransfer")}
                      className={`text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1 ${formMethod === "BankTransfer" ? "bg-white text-sky-800 shadow-2xs" : "text-stone-600"
                        }`}
                    >
                      <Building2 className="h-3.5 w-3.5" /> Chuyển khoản
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormMethod("Cash")}
                      className={`text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1 ${formMethod === "Cash" ? "bg-white text-amber-800 shadow-2xs" : "text-stone-600"
                        }`}
                    >
                      <Banknote className="h-3.5 w-3.5" /> Tiền mặt
                    </button>
                  </div>
                </div>
              </div>

              {/* Date & Payer/Receiver */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs font-bold text-stone-700">
                    Ngày Chứng Từ <span className="text-rose-500">*</span>
                  </Label>
                  <Input
                    type="date"
                    required
                    value={formDate}
                    onChange={(e) => setFormDate(e.target.value)}
                    className="h-10 text-xs bg-stone-50/60 border-stone-300 rounded-xl"
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-bold text-stone-700">
                    {modalType === "Income" ? "Người Nộp Tiền" : "Người Nhận Tiền"}
                  </Label>
                  <Input
                    type="text"
                    placeholder="Họ tên / Đơn vị..."
                    value={formPayerReceiver}
                    onChange={(e) => setFormPayerReceiver(e.target.value)}
                    className="h-10 text-xs bg-stone-50/60 border-stone-300 rounded-xl"
                  />
                </div>
              </div>

              {/* Phone & Description */}
              <div className="space-y-1">
                <Label className="text-xs font-bold text-stone-700">
                  Số Điện Thoại Liên Lạc
                </Label>
                <Input
                  type="text"
                  placeholder="09xx..."
                  value={formPhone}
                  onChange={(e) => setFormPhone(e.target.value)}
                  className="h-10 text-xs bg-stone-50/60 border-stone-300 rounded-xl"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-bold text-stone-700">
                  Diễn Giải Lý Do Thu / Chi <span className="text-rose-500">*</span>
                </Label>
                <textarea
                  required
                  rows={2}
                  placeholder="Nhập nội dung diễn giải thu chi cụ thể..."
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  className="w-full p-2.5 text-xs bg-stone-50/60 border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-bold text-stone-700">
                  Ghi Chú Bổ Sung
                </Label>
                <Input
                  type="text"
                  placeholder="Thông tin nội bộ, số hóa đơn đỏ..."
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  className="h-10 text-xs bg-stone-50/60 border-stone-300 rounded-xl"
                />
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-stone-100">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsCreateOpen(false)}
                  className="h-9 px-4 text-xs font-bold rounded-xl border-stone-300"
                >
                  Hủy
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className={`h-9 px-5 text-xs font-bold text-white rounded-xl shadow-xs ${modalType === "Income" ? "bg-emerald-600 hover:bg-emerald-700" : "bg-rose-600 hover:bg-rose-700"
                    }`}
                >
                  {isSubmitting ? "Đang lưu..." : editingItem ? "Lưu Cập Nhật" : "Hoàn Tất Lập Phiếu"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL XEM CHI TIẾT PHIẾU THU CHI ── */}
      {viewingItem && (
        <div className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-2xl border border-stone-200 w-full max-w-md overflow-hidden">
            <div className={`p-4 text-center border-b ${viewingItem.type === "Income" ? "bg-emerald-50 border-emerald-200" : "bg-rose-50 border-rose-200"
              }`}>
              <span className={`text-[10px] font-extrabold uppercase tracking-widest px-2.5 py-0.5 rounded-full border ${viewingItem.type === "Income" ? "bg-emerald-100 text-emerald-800 border-emerald-200" : "bg-rose-100 text-rose-800 border-rose-200"
                }`}>
                {viewingItem.type === "Income" ? "PHIẾU THU TIỀN" : "PHIẾU CHI TIỀN"}
              </span>
              <h3 className="text-lg font-black text-stone-900 mt-2">
                {viewingItem.transactionCode}
              </h3>
              <div className={`text-2xl font-black mt-1 ${viewingItem.type === "Income" ? "text-emerald-700" : "text-rose-700"
                }`}>
                {viewingItem.type === "Income" ? "+" : "-"}
                {viewingItem.amount.toLocaleString("vi-VN")} đ
              </div>
            </div>

            <div className="p-5 space-y-3 text-xs">
              <div className="flex justify-between py-1.5 border-b border-stone-100">
                <span className="text-stone-400">Ngày chứng từ:</span>
                <span className="font-bold text-stone-800">{new Date(viewingItem.transactionDate).toLocaleDateString("vi-VN")}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-stone-100">
                <span className="text-stone-400">Danh mục:</span>
                <span className="font-bold text-stone-800">{viewingItem.category}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-stone-100">
                <span className="text-stone-400">Phương thức:</span>
                <span className="font-bold text-stone-800">
                  {viewingItem.paymentMethod === "Cash" ? "Tiền mặt" : "Chuyển khoản ngân hàng"}
                </span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-stone-100">
                <span className="text-stone-400">{viewingItem.type === "Income" ? "Người nộp:" : "Người nhận:"}</span>
                <span className="font-bold text-stone-850">{viewingItem.payerOrReceiver || "—"}</span>
              </div>
              {viewingItem.phoneNumber && (
                <div className="flex justify-between py-1.5 border-b border-stone-100">
                  <span className="text-stone-400">Số điện thoại:</span>
                  <span className="font-bold text-stone-800">{viewingItem.phoneNumber}</span>
                </div>
              )}
              <div className="py-1.5 border-b border-stone-100">
                <span className="text-stone-400 block mb-1">Nội dung diễn giải:</span>
                <p className="font-medium text-stone-800 leading-relaxed bg-stone-50 p-2.5 rounded-xl border border-stone-200">
                  {viewingItem.description}
                </p>
              </div>
              {viewingItem.retreatTitle && (
                <div className="flex justify-between py-1.5 border-b border-stone-100">
                  <span className="text-stone-400">Liên kết Khóa tu:</span>
                  <span className="font-bold text-emerald-700">{viewingItem.retreatTitle}</span>
                </div>
              )}
              <div className="flex justify-between py-1.5 border-b border-stone-100">
                <span className="text-stone-400">Nguồn gốc:</span>
                <span className="font-bold text-stone-700">
                  {viewingItem.source === "RetreatRegistration" ? "Tự động từ Đăng ký Khóa tu" : "Tạo thủ công"}
                </span>
              </div>
              {viewingItem.notes && (
                <div className="py-1.5">
                  <span className="text-stone-400 block mb-1">Ghi chú:</span>
                  <p className="text-stone-600 italic bg-amber-50/60 p-2 rounded-lg border border-amber-100">
                    {viewingItem.notes}
                  </p>
                </div>
              )}
            </div>

            <div className="p-4 bg-stone-50 border-t border-stone-200 flex justify-end">
              <Button
                type="button"
                onClick={() => setViewingItem(null)}
                className="h-8 px-4 text-xs font-bold rounded-xl bg-stone-800 hover:bg-stone-900 text-white"
              >
                Đóng
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL THIẾT LẬP SỐ DƯ BAN ĐẦU ── */}
      {isInitialBalanceOpen && (
        <div className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-2xl border border-stone-200 w-full max-w-sm overflow-hidden">
            <div className="p-4 bg-stone-50 border-b border-stone-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Settings className="h-4 w-4 text-emerald-700" />
                <h3 className="text-sm font-bold text-stone-900">
                  Cài Đặt Số Dư Ban Đầu
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsInitialBalanceOpen(false)}
                className="text-stone-400 hover:text-stone-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveInitialBalance} className="p-4 space-y-3 text-xs">
              <p className="text-stone-500 leading-relaxed">
                Số dư ban đầu là số tiền quỹ thực tế tại thời điểm bắt đầu theo dõi trên hệ thống. Số dư này sẽ được cộng lũy kế vào số dư đầu kỳ.
              </p>

              <div className="space-y-1">
                <Label className="text-xs font-bold text-stone-700 flex items-center gap-1.5">
                  <Banknote className="h-3.5 w-3.5 text-amber-600" /> Tiền Mặt Ban Đầu (VND)
                </Label>
                <Input
                  type="number"
                  min={0}
                  step={1000}
                  value={initCash}
                  onChange={(e) => setInitCash(e.target.value)}
                  className="h-9 text-xs font-bold bg-stone-50 border-stone-300 rounded-xl"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-bold text-stone-700 flex items-center gap-1.5">
                  <Building2 className="h-3.5 w-3.5 text-sky-600" /> Ngân Hàng Ban Đầu (VND)
                </Label>
                <Input
                  type="number"
                  min={0}
                  step={1000}
                  value={initBank}
                  onChange={(e) => setInitBank(e.target.value)}
                  className="h-9 text-xs font-bold bg-stone-50 border-stone-300 rounded-xl"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-stone-100">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsInitialBalanceOpen(false)}
                  className="h-8 px-3 text-xs font-bold rounded-xl border-stone-300"
                >
                  Hủy
                </Button>
                <Button
                  type="submit"
                  className="h-8 px-4 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl"
                >
                  Lưu Cài Đặt
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
