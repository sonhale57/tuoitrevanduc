import React from "react";
import { Button } from "@/components/ui/button";
import { RefreshCw } from "lucide-react";

interface AdminPageHeaderProps {
  title: string;
  description?: string;
  icon?: React.ComponentType<{ className?: string }>;
  badge?: React.ReactNode;
  actions?: React.ReactNode;
  onRefresh?: () => void;
  refreshing?: boolean;
  className?: string;
  children?: React.ReactNode;
}

export const AdminPageHeader: React.FC<AdminPageHeaderProps> = ({
  title,
  description,
  icon: Icon,
  badge,
  actions,
  onRefresh,
  refreshing = false,
  className = "",
  children,
}) => {
  return (
    <div className={`flex flex-col gap-3 shrink-0 ${className}`}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {/* Title & Description */}
        <div className="flex items-center gap-3 min-w-0">
          {Icon && (
            <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200/80 flex items-center justify-center shrink-0 shadow-xs">
              <Icon className="h-5 w-5" />
            </div>
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="font-heading text-xl sm:text-2xl font-bold text-stone-900 tracking-tight leading-none">
                {title}
              </h1>
              {badge}
            </div>
            {description && (
              <p className="text-stone-500 text-xs mt-1 truncate">
                {description}
              </p>
            )}
          </div>
        </div>

        {/* Action Buttons Cluster */}
        <div className="flex items-center gap-2 shrink-0 flex-wrap sm:flex-nowrap justify-start sm:justify-end">
          {actions}
          {onRefresh && (
            <Button
              variant="outline"
              size="sm"
              onClick={onRefresh}
              disabled={refreshing}
              className="h-9 px-3 text-xs font-bold border-stone-300 text-stone-700 hover:bg-stone-100 rounded-lg flex items-center gap-1.5 shadow-xs"
              title="Tải lại dữ liệu"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin text-emerald-600" : ""}`} />
              <span className="hidden sm:inline">Tải lại</span>
            </Button>
          )}
        </div>
      </div>

      {children && <div className="mt-1">{children}</div>}
    </div>
  );
};
