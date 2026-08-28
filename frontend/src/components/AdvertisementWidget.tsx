import React from "react";
import { Image as ImageIcon } from "lucide-react";

interface AdItem {
  imageUrl: string;
  linkUrl: string;
}

interface AdvertisementWidgetProps {
  imageUrl?: string | null;
  linkUrl?: string | null;
  additionalAds?: string | null;
}

export const AdvertisementWidget: React.FC<AdvertisementWidgetProps> = ({ imageUrl, linkUrl, additionalAds }) => {
  const parsedAds: AdItem[] = React.useMemo(() => {
    if (!additionalAds) return [];
    try {
      return JSON.parse(additionalAds);
    } catch (e) {
      console.error("Failed to parse additional ads", e);
      return [];
    }
  }, [additionalAds]);

  const renderAdImage = (img: string, lnk: string | null | undefined, index?: number) => {
    const isPrimary = index === undefined;
    const key = isPrimary ? "primary" : `additional-${index}`;
    
    const imageElement = (
      <div className="w-full overflow-hidden rounded-xl border border-stone-200/60 bg-stone-50 transition-all duration-300 hover:shadow-sm">
        <img 
          src={img} 
          alt="Quảng cáo" 
          className="w-full h-auto object-contain block hover:scale-[1.01] transition-transform duration-500 ease-in-out"
        />
      </div>
    );

    if (lnk) {
      return (
        <a key={key} href={lnk} target="_blank" rel="noreferrer" className="block w-full">
          {imageElement}
        </a>
      );
    }

    return <div key={key} className="w-full">{imageElement}</div>;
  };

  const hasAnyAds = imageUrl || parsedAds.some(ad => ad.imageUrl);

  return (
    <div className="w-full bg-white rounded-2xl p-4 border border-stone-200 shadow-sm flex flex-col gap-4">
      <div className="flex items-center justify-between border-b border-stone-100 pb-2">
        <span className="text-[10px] font-extrabold uppercase tracking-widest text-stone-500">
          Nội dung được tài trợ
        </span>
      </div>

      {!hasAnyAds ? (
        <div className="flex flex-col items-center justify-center text-stone-300 gap-3 py-8 text-center bg-stone-50 rounded-xl border border-dashed border-stone-200">
          <ImageIcon className="w-10 h-10" />
          <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400">Không gian Quảng cáo</p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {imageUrl && renderAdImage(imageUrl, linkUrl)}
          {parsedAds.map((ad, idx) => {
            if (!ad.imageUrl) return null;
            return renderAdImage(ad.imageUrl, ad.linkUrl, idx);
          })}
        </div>
      )}
    </div>
  );
};
