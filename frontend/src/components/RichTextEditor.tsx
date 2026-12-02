import React, { useRef, useEffect, useState } from "react";
import { 
  Bold, Italic, Underline, List, ListOrdered, AlignLeft, 
  AlignCenter, AlignRight, Link2, Heading1, Heading2, Quote, 
  ImagePlus, UploadCloud, Loader2, Link
} from "lucide-react";
import { api } from "@/services/api";

interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  onInsertImageClick?: () => void;
  uploadSource?: string;
}

export const RichTextEditor: React.FC<RichTextEditorProps> = ({
  value,
  onChange,
  placeholder = "Nhập nội dung bài viết ở đây...",
  onInsertImageClick,
  uploadSource = "posts",
}) => {
  const editorRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const isFirstMount = useRef(true);

  // Drag & upload states
  const [isDragOver, setIsDragOver] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{ current: number; total: number } | null>(null);

  // Sync value from props to editor innerHTML
  useEffect(() => {
    if (editorRef.current) {
      if (isFirstMount.current) {
        editorRef.current.innerHTML = value || "";
        isFirstMount.current = false;
      } else if (editorRef.current.innerHTML !== value) {
        editorRef.current.innerHTML = value || "";
      }
    }
  }, [value]);

  const handleInput = () => {
    if (editorRef.current) {
      onChange(editorRef.current.innerHTML);
    }
  };

  const executeCommand = (command: string, arg: string = "") => {
    document.execCommand(command, false, arg);
    handleInput();
  };

  const handleLink = () => {
    const url = prompt("Nhập đường dẫn liên kết (URL):", "https://");
    if (url) {
      executeCommand("createLink", url);
    }
  };

  const handleInsertImageUrlPrompt = () => {
    const url = prompt("Nhập đường dẫn hình ảnh từ internet (URL):");
    if (url) {
      insertHtmlAtCursor(
        `<figure style="margin: 16px 0; text-align: center;"><img src="${url}" alt="Hình ảnh bài viết" style="max-width: 100%; height: auto; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); display: inline-block;" /></figure><p><br></p>`
      );
    }
  };

  // Insert HTML safely at the current cursor position or append to end
  const insertHtmlAtCursor = (html: string) => {
    if (!editorRef.current) return;
    editorRef.current.focus();

    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) {
      let range = sel.getRangeAt(0);

      // Check if cursor is inside this editor
      if (!editorRef.current.contains(range.commonAncestorContainer)) {
        range = document.createRange();
        range.selectNodeContents(editorRef.current);
        range.collapse(false);
      }

      range.deleteContents();
      const tempDiv = document.createElement("div");
      tempDiv.innerHTML = html;
      const frag = document.createDocumentFragment();
      let node: ChildNode | null;
      let lastNode: Node | null = null;
      while ((node = tempDiv.firstChild)) {
        lastNode = frag.appendChild(node);
      }
      range.insertNode(frag);

      if (lastNode) {
        const newRange = document.createRange();
        newRange.setStartAfter(lastNode);
        newRange.collapse(true);
        sel.removeAllRanges();
        sel.addRange(newRange);
      }
    } else {
      editorRef.current.innerHTML += html;
    }
    handleInput();
  };

  // Upload multiple images and insert sequentially into the article
  const handleUploadFiles = async (files: FileList | File[]) => {
    const imageFiles = Array.from(files).filter((f) => f.type.startsWith("image/"));
    if (imageFiles.length === 0) return;

    setIsUploading(true);
    setUploadProgress({ current: 0, total: imageFiles.length });

    let combinedHtml = "";
    for (let i = 0; i < imageFiles.length; i++) {
      const file = imageFiles[i];
      try {
        setUploadProgress({ current: i + 1, total: imageFiles.length });
        const res = await api.media.upload(file, uploadSource);
        if (res && res.url) {
          const cleanName = file.name.replace(/\.[^/.]+$/, "");
          combinedHtml += `<figure style="margin: 16px 0; text-align: center;"><img src="${res.url}" alt="${cleanName}" style="max-width: 100%; height: auto; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); display: inline-block;" /></figure><p><br></p>`;
        }
      } catch (err) {
        console.error(`Failed to upload ${file.name}:`, err);
      }
    }

    if (combinedHtml) {
      insertHtmlAtCursor(combinedHtml);
    }

    setIsUploading(false);
    setUploadProgress(null);
  };

  // Drag & Drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragOver) setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    // Only deactivate if leaving the container boundaries
    if (e.currentTarget.contains(e.relatedTarget as Node)) return;
    setIsDragOver(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);

    if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      await handleUploadFiles(e.dataTransfer.files);
    }
  };

  // Clipboard Paste (Ctrl+V) handler for images
  const handlePaste = async (e: React.ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;

    const imageFiles: File[] = [];
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf("image") !== -1) {
        const file = items[i].getAsFile();
        if (file) imageFiles.push(file);
      }
    }

    if (imageFiles.length > 0) {
      e.preventDefault();
      await handleUploadFiles(imageFiles);
    }
  };

  return (
    <div 
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className="border border-stone-200 rounded-lg overflow-clip bg-white shadow-xs flex flex-col min-h-[380px] relative"
    >
      {/* Hidden File Input for Multiple Images */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            handleUploadFiles(e.target.files);
          }
          e.target.value = "";
        }}
      />

      {/* Drag & Drop Visual Overlay */}
      {isDragOver && (
        <div className="absolute inset-0 z-30 bg-emerald-50/95 border-2 border-dashed border-emerald-500 rounded-lg flex flex-col items-center justify-center pointer-events-none backdrop-blur-2xs transition-all animate-in fade-in duration-150">
          <div className="p-3.5 bg-white rounded-full shadow-md text-emerald-600 mb-2 animate-bounce">
            <UploadCloud className="h-8 w-8" />
          </div>
          <p className="font-bold text-emerald-800 text-sm">Thả nhiều hình ảnh vào đây</p>
          <p className="text-emerald-600 text-xs mt-1">Hệ thống sẽ tự động tải lên và chèn nối tiếp vào bài viết</p>
        </div>
      )}

      {/* Uploading Spinner Overlay */}
      {isUploading && (
        <div className="absolute inset-0 z-30 bg-white/90 backdrop-blur-2xs flex flex-col items-center justify-center">
          <Loader2 className="h-8 w-8 text-primary animate-spin mb-2" />
          <p className="text-stone-800 font-semibold text-sm">
            Đang tải lên {uploadProgress?.current}/{uploadProgress?.total} hình ảnh...
          </p>
          <p className="text-stone-500 text-xs mt-1">Đang tối ưu hóa định dạng WebP và chèn vào nội dung</p>
        </div>
      )}

      {/* Toolbar */}
      <div className="sticky top-0 z-30 flex flex-wrap items-center gap-1 p-2 bg-stone-50 border-b border-stone-200 select-none rounded-t-lg">
        <button
          type="button"
          onClick={() => executeCommand("bold")}
          className="p-2 hover:bg-stone-200 rounded text-stone-600 transition-colors"
          title="In đậm (Ctrl+B)"
        >
          <Bold className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => executeCommand("italic")}
          className="p-2 hover:bg-stone-200 rounded text-stone-600 transition-colors"
          title="In nghiêng (Ctrl+I)"
        >
          <Italic className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => executeCommand("underline")}
          className="p-2 hover:bg-stone-200 rounded text-stone-600 transition-colors"
          title="Gạch chân (Ctrl+U)"
        >
          <Underline className="h-4 w-4" />
        </button>

        <span className="w-px bg-stone-200 my-1 mx-1" />

        <button
          type="button"
          onClick={() => executeCommand("formatBlock", "h2")}
          className="p-2 hover:bg-stone-200 rounded text-stone-600 transition-colors flex items-center gap-0.5"
          title="Tiêu đề chính (H2)"
        >
          <Heading1 className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => executeCommand("formatBlock", "h3")}
          className="p-2 hover:bg-stone-200 rounded text-stone-600 transition-colors flex items-center gap-0.5"
          title="Tiêu đề phụ (H3)"
        >
          <Heading2 className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => executeCommand("formatBlock", "blockquote")}
          className="p-2 hover:bg-stone-200 rounded text-stone-600 transition-colors"
          title="Trích dẫn"
        >
          <Quote className="h-4 w-4" />
        </button>

        <span className="w-px bg-stone-200 my-1 mx-1" />

        <button
          type="button"
          onClick={() => executeCommand("insertUnorderedList")}
          className="p-2 hover:bg-stone-200 rounded text-stone-600 transition-colors"
          title="Danh sách dấu chấm"
        >
          <List className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => executeCommand("insertOrderedList")}
          className="p-2 hover:bg-stone-200 rounded text-stone-600 transition-colors"
          title="Danh sách số"
        >
          <ListOrdered className="h-4 w-4" />
        </button>

        <span className="w-px bg-stone-200 my-1 mx-1" />

        <button
          type="button"
          onClick={() => executeCommand("justifyLeft")}
          className="p-2 hover:bg-stone-200 rounded text-stone-600 transition-colors"
          title="Căn trái"
        >
          <AlignLeft className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => executeCommand("justifyCenter")}
          className="p-2 hover:bg-stone-200 rounded text-stone-600 transition-colors"
          title="Căn giữa"
        >
          <AlignCenter className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => executeCommand("justifyRight")}
          className="p-2 hover:bg-stone-200 rounded text-stone-600 transition-colors"
          title="Căn phải"
        >
          <AlignRight className="h-4 w-4" />
        </button>

        <span className="w-px bg-stone-200 my-1 mx-1" />

        <button
          type="button"
          onClick={handleLink}
          className="p-2 hover:bg-stone-200 rounded text-stone-600 transition-colors"
          title="Chèn liên kết"
        >
          <Link2 className="h-4 w-4" />
        </button>

        {/* Quick Upload Local Images Button */}
        <button
          type="button"
          onClick={() => {
            if (onInsertImageClick) {
              onInsertImageClick();
            } else {
              fileInputRef.current?.click();
            }
          }}
          className="p-2 hover:bg-stone-200 rounded text-stone-700 font-medium transition-colors flex items-center gap-1 bg-white border border-stone-200 shadow-2xs text-xs px-2.5 ml-1"
          title="Tải lên và chèn nhiều hình ảnh từ máy tính"
        >
          <ImagePlus className="h-4 w-4 text-emerald-600" />
          <span className="hidden sm:inline">Chèn ảnh</span>
        </button>

        {/* Insert Image URL button */}
        <button
          type="button"
          onClick={handleInsertImageUrlPrompt}
          className="p-2 hover:bg-stone-200 rounded text-stone-600 transition-colors"
          title="Chèn ảnh qua đường dẫn URL"
        >
          <Link className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Editor Content Area */}
      <div className="flex-1 p-4 relative">
        <div
          ref={editorRef}
          contentEditable
          onInput={handleInput}
          onPaste={handlePaste}
          className="w-full h-full min-h-[280px] focus:outline-none prose max-w-none text-stone-850 text-sm overflow-y-auto"
          style={{
            minHeight: "280px"
          }}
        />
        {(!value || value === "<br>") && (
          <div className="absolute top-4 left-4 text-stone-400 text-sm pointer-events-none select-none">
            {placeholder}
          </div>
        )}
      </div>

      {/* Bottom Multi-Image Quick Drop Strip */}
      <div className="bg-stone-50 border-t border-stone-200 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white hover:bg-stone-100 text-stone-700 font-medium rounded border border-stone-200 shadow-2xs transition-all active:scale-95 disabled:opacity-50"
          >
            <ImagePlus className="h-3.5 w-3.5 text-emerald-600" />
            <span>+ Chọn nhiều ảnh từ máy</span>
          </button>
          <span className="text-stone-300 hidden sm:inline">|</span>
          <span className="text-stone-500 text-[11px] hidden sm:inline">
            Kéo thả nhiều ảnh vào khung soạn thảo hoặc dán trực tiếp (Ctrl+V)
          </span>
        </div>
        <div className="text-[11px] text-stone-400">
          Tự động nén WebP
        </div>
      </div>
    </div>
  );
};
