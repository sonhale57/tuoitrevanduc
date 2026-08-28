import React, { useCallback } from "react";
import { Link } from "react-router-dom";
import { Calendar, ChevronLeft, ChevronRight, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import useEmblaCarousel from "embla-carousel-react";
import Autoplay from "embla-carousel-autoplay";

// Common interface for the component props
interface CategoryTemplateProps {
  categoryName: string;
  categoryId: string;
  posts: any[];
}

export const CategoryGrid: React.FC<CategoryTemplateProps> = ({ categoryName, posts }) => {
  if (!posts || posts.length === 0) return null;
  const categorySlug = posts.find((p) => p.category?.slug)?.category?.slug || "";
  const displayedPosts = posts.slice(0, 6);

  return (
    <section className="w-full flex flex-col gap-6 sm:gap-8">
      <div className="flex justify-between items-end border-b border-stone-200 pb-2">
        <div>
          <h2 className="font-heading text-2xl sm:text-3xl font-bold flex items-center gap-2">
            <span className="w-1.5 h-6 bg-primary rounded-full"></span>
            {categoryName}
          </h2>
        </div>
        {categorySlug && (
          <Link 
            to={`/category/${categorySlug}`} 
            className="text-xs sm:text-sm font-bold text-primary hover:underline hover:text-primary/80 transition-colors shrink-0"
          >
            Xem tất cả &rarr;
          </Link>
        )}
      </div>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
        {displayedPosts.map((post) => (
          <Link key={post.id} to={`/post/${post.slug || post.id}`} className="group flex flex-col gap-3">
            <div className="w-full aspect-[4/3] rounded-xl overflow-hidden bg-stone-100 relative">
              {post.imageUrl ? (
                <img 
                  src={post.imageUrl} 
                  alt={post.title} 
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-stone-300">
                  <BookOpen className="h-10 w-10" />
                </div>
              )}
            </div>
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-primary/80 uppercase tracking-wide">{categoryName}</span>
              <h3 className="font-heading text-base font-bold text-neutral-800 line-clamp-2 group-hover:text-primary transition-colors">
                {post.title}
              </h3>
              <p className="text-xs text-stone-500 line-clamp-2">{post.excerpt || post.body?.replace(/<[^>]+>/g, '').substring(0, 100)}</p>
              <span className="text-[11px] text-stone-400 mt-1 flex items-center gap-1">
                <Calendar className="h-3 w-3" />
                {new Date(post.createdAt).toLocaleDateString("vi-VN")}
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
};

export const CategoryCard: React.FC<CategoryTemplateProps> = ({ categoryName, posts }) => {
  if (!posts || posts.length === 0) return null;
  const categorySlug = posts.find((p) => p.category?.slug)?.category?.slug || "";
  const mainPost = posts[0];
  const sidePosts = posts.slice(1, 4); // Take up to 3 more posts

  return (
    <section className="w-full flex flex-col gap-6 sm:gap-8">
      <div className="flex justify-between items-end border-b border-stone-200 pb-2">
        <div>
          <h2 className="font-heading text-2xl sm:text-3xl font-bold flex items-center gap-2">
            <span className="w-1.5 h-6 bg-accent rounded-full"></span>
            {categoryName}
          </h2>
        </div>
        {categorySlug && (
          <Link 
            to={`/category/${categorySlug}`} 
            className="text-xs sm:text-sm font-bold text-primary hover:underline hover:text-primary/80 transition-colors shrink-0"
          >
            Xem tất cả &rarr;
          </Link>
        )}
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        {/* Main large card */}
        <div className="md:col-span-7 lg:col-span-8">
          <Link to={`/post/${mainPost.slug || mainPost.id}`} className="group relative w-full h-[300px] md:h-full min-h-[400px] rounded-2xl overflow-hidden block">
            {mainPost.imageUrl ? (
              <img 
                src={mainPost.imageUrl} 
                alt={mainPost.title} 
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
              />
            ) : (
              <div className="w-full h-full bg-stone-200 flex items-center justify-center text-stone-400">
                <BookOpen className="h-16 w-16" />
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent flex flex-col justify-end p-6 md:p-8">
              <span className="w-fit bg-primary text-white text-[10px] font-bold px-2.5 py-1 rounded-sm uppercase tracking-widest mb-3">
                {categoryName}
              </span>
              <h3 className="font-heading text-2xl md:text-3xl font-bold text-white leading-tight mb-2 group-hover:text-primary/90 transition-colors">
                {mainPost.title}
              </h3>
              <p className="text-stone-300 text-sm line-clamp-2 mb-3 max-w-xl">
                {mainPost.excerpt || mainPost.body?.replace(/<[^>]+>/g, '').substring(0, 150)}
              </p>
              <span className="text-xs text-stone-400 flex items-center gap-1.5 font-medium">
                <Calendar className="h-3.5 w-3.5" />
                {new Date(mainPost.createdAt).toLocaleDateString("vi-VN")}
              </span>
            </div>
          </Link>
        </div>

        {/* Side smaller cards */}
        <div className="md:col-span-5 lg:col-span-4 flex flex-col gap-4">
          {sidePosts.map((post) => (
            <Link key={post.id} to={`/post/${post.slug || post.id}`} className="group flex gap-4 bg-white p-3 rounded-xl border border-stone-100 shadow-sm hover:shadow-md hover:border-primary/20 transition-all">
              <div className="w-24 h-24 rounded-lg overflow-hidden shrink-0 bg-stone-100 relative">
                {post.imageUrl ? (
                  <img 
                    src={post.imageUrl} 
                    alt={post.title} 
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-stone-300">
                    <BookOpen className="h-6 w-6" />
                  </div>
                )}
              </div>
              <div className="flex flex-col justify-center">
                <h4 className="font-heading text-sm font-bold text-neutral-800 line-clamp-2 group-hover:text-primary transition-colors leading-snug">
                  {post.title}
                </h4>
                <span className="text-[10px] text-stone-400 mt-2 flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  {new Date(post.createdAt).toLocaleDateString("vi-VN")}
                </span>
              </div>
            </Link>
          ))}
          {sidePosts.length === 0 && (
            <div className="flex-1 rounded-xl border border-dashed border-stone-200 flex flex-col items-center justify-center p-6 text-center">
              <BookOpen className="h-8 w-8 text-stone-300 mb-2" />
              <p className="text-sm text-stone-400">Đang cập nhật thêm bài viết...</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export const CategoryCarousel: React.FC<CategoryTemplateProps> = ({ categoryName, posts }) => {
  if (!posts || posts.length === 0) return null;

  const [emblaRef, emblaApi] = useEmblaCarousel(
    { loop: true, align: 'start', dragFree: true }, 
    [Autoplay({ delay: 3500, stopOnInteraction: true })]
  );

  const handlePrev = useCallback(() => {
    if (emblaApi) emblaApi.scrollPrev();
  }, [emblaApi]);

  const handleNext = useCallback(() => {
    if (emblaApi) emblaApi.scrollNext();
  }, [emblaApi]);

  return (
    <section className="w-full flex flex-col gap-6 sm:gap-8">
      <div className="flex justify-between items-end border-b border-stone-200 pb-2">
        <div>
          <h2 className="font-heading text-2xl sm:text-3xl font-bold flex items-center gap-2">
            <span className="w-1.5 h-6 bg-rose-500 rounded-full"></span>
            {categoryName}
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handlePrev}
            className="h-8 w-8 p-0 rounded-full border-stone-200 hover:bg-stone-50"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleNext}
            className="h-8 w-8 p-0 rounded-full border-stone-200 hover:bg-stone-50"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="relative w-full">
        <div className="overflow-hidden -mx-4 px-4 py-2" ref={emblaRef}>
          <div className="flex gap-4 sm:gap-6 touch-pan-y">
            {posts.map((post) => (
              <div key={post.id} className="relative flex-[0_0_280px] sm:flex-[0_0_320px]">
                <Link to={`/post/${post.slug || post.id}`} className="group flex flex-col h-full bg-white rounded-xl overflow-hidden border border-stone-100 shadow-sm hover:shadow-md transition-all">
                  <div className="w-full aspect-video bg-stone-100 overflow-hidden relative">
                    {post.imageUrl ? (
                      <img 
                        src={post.imageUrl} 
                        alt={post.title} 
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-stone-300">
                        <BookOpen className="h-8 w-8" />
                      </div>
                    )}
                    <div className="absolute top-3 left-3 bg-white/90 backdrop-blur-sm text-[10px] font-bold px-2 py-0.5 rounded shadow-sm">
                      {new Date(post.createdAt).toLocaleDateString("vi-VN")}
                    </div>
                  </div>
                  <div className="p-4 flex flex-col justify-between flex-1 gap-2">
                    <h3 className="font-heading text-sm font-bold text-neutral-800 line-clamp-2 group-hover:text-primary transition-colors leading-snug">
                      {post.title}
                    </h3>
                    <p className="text-xs text-stone-500 line-clamp-3">
                      {post.excerpt || post.body?.replace(/<[^>]+>/g, '').substring(0, 100)}
                    </p>
                    <span className="text-xs text-primary font-semibold mt-1">Đọc tiếp &rarr;</span>
                  </div>
                </Link>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
