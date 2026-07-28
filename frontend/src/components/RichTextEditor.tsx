import React, { useRef, useEffect } from "react";
import { 
  Bold, Italic, Underline, List, ListOrdered, AlignLeft, 
  AlignCenter, AlignRight, Link2, Heading1, Heading2, Quote, Image
} from "lucide-react";

interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  onInsertImageClick?: () => void; // Call this to trigger Media library selection
}

export const RichTextEditor: React.FC<RichTextEditorProps> = ({
  value,
  onChange,
  placeholder = "Nhập nội dung bài viết ở đây...",
  onInsertImageClick
}) => {
  const editorRef = useRef<HTMLDivElement>(null);
  const isFirstMount = useRef(true);

  // Sync value from props to editor innerHTML (only on mount or if out of sync)
  useEffect(() => {
    if (editorRef.current) {
      if (isFirstMount.current) {
        editorRef.current.innerHTML = value || "";
        isFirstMount.current = false;
      } else if (editorRef.current.innerHTML !== value) {
        // Only update if value is different to avoid cursor jumps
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

  const handleImage = () => {
    if (onInsertImageClick) {
      // Trigger media library popup if available
      onInsertImageClick();
    } else {
      const url = prompt("Nhập đường dẫn hình ảnh (URL):");
      if (url) {
        executeCommand("insertImage", url);
      }
    }
  };



  return (
    <div className="border border-stone-200 rounded-lg overflow-hidden bg-white shadow-sm flex flex-col min-h-[350px]">
      {/* Toolbar */}
      <div className="flex flex-wrap gap-1 p-2 bg-stone-50 border-b border-stone-200 select-none">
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
          title="Tiêu đề chính"
        >
          <Heading1 className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => executeCommand("formatBlock", "h3")}
          className="p-2 hover:bg-stone-200 rounded text-stone-600 transition-colors flex items-center gap-0.5"
          title="Tiêu đề phụ"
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
        <button
          type="button"
          onClick={handleImage}
          className="p-2 hover:bg-stone-200 rounded text-stone-600 transition-colors"
          title="Chèn hình ảnh"
        >
          <Image className="h-4 w-4" />
        </button>
      </div>

      {/* Editor Content Area */}
      <div className="flex-1 p-4 relative">
        <div
          ref={editorRef}
          contentEditable
          onInput={handleInput}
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
    </div>
  );
};
