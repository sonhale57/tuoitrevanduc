import React, { useState, useMemo, useEffect } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Loader2 } from "lucide-react";

export interface DataTableColumn<T> {
  key: string;
  header: React.ReactNode;
  headerClassName?: string;
  cellClassName?: string;
  render: (row: T, globalIndex: number) => React.ReactNode;
}

interface DataTableProps<T> {
  data: T[];
  columns: DataTableColumn<T>[];
  loading?: boolean;
  loadingMessage?: string;
  emptyMessage?: string;
  defaultPageSize?: number;
  pageSizeOptions?: number[];
  rowKey?: (row: T, index: number) => string | number;
  rowClassName?: (row: T, index: number) => string;
}

export function DataTable<T>({
  data,
  columns,
  loading = false,
  loadingMessage = "Đang tải dữ liệu...",
  emptyMessage = "Không có dữ liệu phù hợp.",
  defaultPageSize = 15,
  pageSizeOptions = [10, 15, 25, 50, 100],
  rowKey,
  rowClassName,
}: DataTableProps<T>) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(defaultPageSize);

  const totalItems = data.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));

  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages);
    }
  }, [page, totalPages]);

  const paginatedData = useMemo(() => {
    const start = (page - 1) * pageSize;
    return data.slice(start, start + pageSize);
  }, [data, page, pageSize]);

  const startItem = totalItems === 0 ? 0 : (page - 1) * pageSize + 1;
  const endItem = Math.min(page * pageSize, totalItems);

  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center py-16 text-stone-400 text-xs border border-stone-200 rounded-lg bg-white">
        <Loader2 className="h-6 w-6 animate-spin mb-2 text-emerald-600" />
        <span>{loadingMessage}</span>
      </div>
    );
  }

  if (totalItems === 0) {
    return (
      <div className="flex-1 flex items-center justify-center py-16 text-stone-400 text-xs border border-stone-200 rounded-lg bg-white">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col min-h-0 gap-3">
      {/* Scrollable Table with Fixed Header */}
      <div className="flex-1 min-h-0 overflow-auto border border-stone-200 rounded-lg relative bg-white">
        <Table>
          <TableHeader className="sticky top-0 bg-stone-100/95 backdrop-blur-xs z-20 border-b border-stone-200 shadow-xs">
            <TableRow className="h-10 hover:bg-transparent">
              {columns.map((col) => (
                <TableHead
                  key={col.key}
                  className={`text-[11px] font-extrabold text-stone-700 uppercase tracking-wider whitespace-nowrap ${col.headerClassName || ""}`}
                >
                  {col.header}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedData.map((row, idx) => {
              const globalIdx = (page - 1) * pageSize + idx;
              const key = rowKey ? rowKey(row, globalIdx) : globalIdx;
              return (
                <TableRow
                  key={key}
                  className={`hover:bg-emerald-50/40 text-xs transition-colors border-b border-stone-100 ${
                    rowClassName ? rowClassName(row, globalIdx) : ""
                  }`}
                >
                  {columns.map((col) => (
                    <TableCell key={col.key} className={col.cellClassName || ""}>
                      {col.render(row, globalIdx)}
                    </TableCell>
                  ))}
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      {/* Pagination Bar */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-stone-600">
        <div className="flex items-center gap-2">
          <span>Hiển thị</span>
          <select
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setPage(1);
            }}
            className="h-8 px-2 text-xs font-medium border border-stone-300 rounded-lg bg-white text-stone-800 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
          >
            {pageSizeOptions.map((size) => (
              <option key={size} value={size}>
                {size} / trang
              </option>
            ))}
          </select>
          <span className="text-stone-500">
            ({startItem}–{endItem} / {totalItems} bản ghi)
          </span>
        </div>

        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setPage(1)}
            disabled={page <= 1}
            className="h-8 w-8 p-0 rounded-lg border-stone-300"
            title="Trang đầu"
          >
            <ChevronsLeft className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page <= 1}
            className="h-8 w-8 p-0 rounded-lg border-stone-300"
            title="Trang trước"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </Button>
          <span className="px-2.5 font-semibold text-stone-700">
            Trang {page} / {totalPages}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page >= totalPages}
            className="h-8 w-8 p-0 rounded-lg border-stone-300"
            title="Trang sau"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setPage(totalPages)}
            disabled={page >= totalPages}
            className="h-8 w-8 p-0 rounded-lg border-stone-300"
            title="Trang cuối"
          >
            <ChevronsRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
