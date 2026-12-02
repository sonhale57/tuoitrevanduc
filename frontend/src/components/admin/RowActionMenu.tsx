import React from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { MoreHorizontal } from "lucide-react";

export interface RowAction {
  label: string;
  icon?: React.ReactNode;
  onClick: () => void;
  variant?: "default" | "danger";
  hidden?: boolean;
  disabled?: boolean;
}

interface RowActionMenuProps {
  actions: RowAction[];
}

export const RowActionMenu: React.FC<RowActionMenuProps> = ({ actions }) => {
  const visibleActions = actions.filter((a) => !a.hidden);
  if (visibleActions.length === 0) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 w-8 p-0 rounded-lg text-stone-500 hover:text-stone-900 hover:bg-stone-100"
            title="Thao tác"
          />
        }
      >
        <MoreHorizontal className="h-4 w-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44 rounded-lg">
        {visibleActions.map((action, idx) => (
          <DropdownMenuItem
            key={idx}
            disabled={action.disabled}
            onClick={action.onClick}
            className={`gap-2 text-xs font-medium cursor-pointer rounded-md ${
              action.variant === "danger"
                ? "text-rose-600 focus:text-rose-700 focus:bg-rose-50"
                : "text-stone-700"
            }`}
          >
            {action.icon && <span className="shrink-0">{action.icon}</span>}
            <span>{action.label}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
