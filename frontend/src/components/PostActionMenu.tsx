import React from "react";
import { Pin, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface PostActionMenuProps {
  post: any;
  isPinned?: boolean;
  onTogglePin?: (e: React.MouseEvent) => void;
  onEdit?: (post: any) => void;
  onDelete?: (post: any) => void;
  className?: string;
}

export const PostActionMenu: React.FC<PostActionMenuProps> = ({
  post,
  isPinned = false,
  onTogglePin,
  onEdit,
  onDelete,
  className,
}) => {
  const { user, isAdmin } = useAuth();

  // Check if current user is the author of this post
  const isAuthor = Boolean(
    user?.id &&
    post?.authorId &&
    String(user.id).toLowerCase() === String(post.authorId).toLowerCase()
  );

  const canPin = Boolean(isAdmin && onTogglePin);
  const canEdit = Boolean(isAuthor && onEdit);
  const canDelete = Boolean(isAuthor && onDelete);

  const hasAnyAction = canPin || canEdit || canDelete;

  // If user has no action privileges, only display pin indicator if post is pinned
  if (!hasAnyAction) {
    if (isPinned) {
      return (
        <div
          title="Bài viết được ghim"
          className={cn(
            "p-1.5 rounded-full border border-amber-200 bg-amber-50 text-amber-600 shadow-2xs flex items-center justify-center shrink-0",
            className
          )}
        >
          <Pin className="h-3.5 w-3.5 fill-amber-500 text-amber-600" />
        </div>
      );
    }
    return null;
  }

  return (
    <div
      className={cn("flex items-center gap-1.5 shrink-0", className)}
      onClick={(e) => e.stopPropagation()}
    >
      {/* Pinned visual indicator if post is pinned */}
      {isPinned && (
        <div
          title="Bài viết được ghim"
          className="p-1 sm:p-1.5 rounded-full border border-amber-200 bg-amber-50 text-amber-600 shadow-2xs flex items-center justify-center"
        >
          <Pin className="h-3 w-3 sm:h-3.5 sm:w-3.5 fill-amber-500 text-amber-600" />
        </div>
      )}

      {/* Dots action trigger */}
      <DropdownMenu>
        <DropdownMenuTrigger
          type="button"
          onClick={(e) => e.stopPropagation()}
          className="p-1 sm:p-1.5 rounded-full border border-transparent hover:border-stone-200 text-stone-400 hover:text-stone-700 hover:bg-stone-100/80 transition-colors flex items-center justify-center outline-none cursor-pointer"
          title="Tùy chọn bài viết"
        >
          <MoreHorizontal className="h-4 w-4" />
        </DropdownMenuTrigger>

        <DropdownMenuContent
          align="end"
          sideOffset={5}
          className="min-w-44 p-1.5 bg-white rounded-xl shadow-lg border border-stone-200/80 z-50 animate-in fade-in zoom-in-95 duration-100"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Admin: Pin / Unpin */}
          {canPin && (
            <DropdownMenuItem
              onClick={(e) => {
                e.stopPropagation();
                onTogglePin?.(e);
              }}
              className="flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-stone-700 hover:text-amber-700 hover:bg-amber-50/80 rounded-lg cursor-pointer transition-colors"
            >
              <Pin className={cn("h-3.5 w-3.5", isPinned ? "fill-amber-500 text-amber-600" : "text-stone-500")} />
              <span>{isPinned ? "Bỏ ghim bài viết" : "Ghim bài viết lên đầu"}</span>
            </DropdownMenuItem>
          )}

          {/* Author: Edit */}
          {canEdit && (
            <DropdownMenuItem
              onClick={(e) => {
                e.stopPropagation();
                onEdit?.(post);
              }}
              className="flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-stone-700 hover:text-emerald-700 hover:bg-emerald-50/80 rounded-lg cursor-pointer transition-colors"
            >
              <Pencil className="h-3.5 w-3.5 text-stone-500" />
              <span>Chỉnh sửa bài viết</span>
            </DropdownMenuItem>
          )}

          {/* Author: Delete */}
          {canDelete && (
            <DropdownMenuItem
              onClick={(e) => {
                e.stopPropagation();
                onDelete?.(post);
              }}
              className="flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-lg cursor-pointer transition-colors"
            >
              <Trash2 className="h-3.5 w-3.5 text-rose-500" />
              <span>Xóa bài viết</span>
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
};
