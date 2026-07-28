import React from "react";
import { ExternalLink, Image as ImageIcon } from "lucide-react";

interface AdvertisementWidgetProps {
  imageUrl?: string | null;
  linkUrl?: string | null;
}

export const AdvertisementWidget: React.FC<AdvertisementWidgetProps> = ({ imageUrl, linkUrl }) => {
  const content = (
    <div className="w-full aspect-[3/4] bg-stone-100 rounded-2xl overflow-hidden relative group border border-stone-200 shadow-sm">
      {imageUrl ? (
        <img 
          src={imageUrl} 
          alt="Quảng cáo" 
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-in-out"
        />
      ) : (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-stone-300 gap-3 p-6 text-center">
          <ImageIcon className="w-12 h-12" />
          <p className="text-xs font-semibold uppercase tracking-wider text-stone-400">Không gian Quảng cáo</p>
          <p className="text-[10px] text-stone-400/80">Có thể thiết lập hình ảnh tại Cấu hình giao diện</p>
        </div>
      )}
      
      {/* Overlay gradient for text readability if needed, and hover effect */}
      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors duration-300 flex items-end justify-end p-4">
        {linkUrl && (
          <div className="bg-white/90 backdrop-blur-sm p-2 rounded-full opacity-0 group-hover:opacity-100 transition-opacity translate-y-2 group-hover:translate-y-0 duration-300 shadow-lg">
            <ExternalLink className="w-4 h-4 text-zinc-900" />
          </div>
        )}
      </div>
      
      {/* Tiny badge */}
      <div className="absolute top-3 left-3 bg-white/90 backdrop-blur-sm px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-widest text-stone-500 shadow-sm">
        Tài trợ
      </div>
    </div>
  );

  if (linkUrl) {
    return (
      <a href={linkUrl} target="_blank" rel="noreferrer" className="block w-full">
        {content}
      </a>
    );
  }

  return content;
};
