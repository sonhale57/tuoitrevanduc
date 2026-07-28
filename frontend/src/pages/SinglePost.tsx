import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { api } from "@/services/api";
import { ChevronRight, Calendar, User, Tag, ArrowLeft } from "lucide-react";
import { ContentReactionsAndComments } from "@/components/ContentReactionsAndComments";

export const SinglePost: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const [post, setPost] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchPost = async () => {
      if (!slug) return;
      setLoading(true);
      setError(null);
      try {
        const postData = await api.contents.getBySlug(slug);
        setPost(postData);
      } catch (err: any) {
        console.error("Error fetching single post", err);
        setError("Không thể tải bài viết này. Bài viết có thể không tồn tại hoặc đã bị gỡ bỏ.");
      } finally {
        setLoading(false);
      }
    };

    fetchPost();
  }, [slug]);

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20">
        <div className="animate-pulse space-y-6">
          <div className="h-4 bg-stone-200 rounded w-1/4"></div>
          <div className="h-10 bg-stone-200 rounded w-3/4"></div>
          <div className="h-6 bg-stone-200 rounded w-1/2"></div>
          <div className="aspect-video bg-stone-200 rounded-xl"></div>
          <div className="space-y-3">
            <div className="h-4 bg-stone-200 rounded w-full"></div>
            <div className="h-4 bg-stone-200 rounded w-full"></div>
            <div className="h-4 bg-stone-200 rounded w-5/6"></div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <h2 className="text-xl font-bold text-stone-850">Đã xảy ra lỗi</h2>
        <p className="text-stone-500 mt-2">{error || "Không tìm thấy bài viết yêu cầu."}</p>
        <Link to="/" className="inline-block mt-6 px-4 py-2 bg-primary text-white rounded-lg text-sm font-semibold hover:bg-primary/95">
          Quay lại Trang chủ
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-10 font-sans">
      {/* Breadcrumbs */}
      <div className="flex items-center gap-1 text-xs text-stone-500 mb-6 bg-stone-50 py-2 px-3 rounded-lg w-fit">
        <Link to="/" className="hover:text-primary transition-colors">Trang chủ</Link>
        <ChevronRight className="h-3 w-3" />
        {post.category ? (
          <>
            <Link to={`/category/${post.category.slug}`} className="hover:text-primary transition-colors">
              {post.category.name}
            </Link>
            <ChevronRight className="h-3 w-3" />
          </>
        ) : (
          <>
            <span className="text-stone-400">Chưa phân loại</span>
            <ChevronRight className="h-3 w-3" />
          </>
        )}
        <span className="text-stone-800 font-semibold truncate max-w-[200px]">{post.title}</span>
      </div>

      {/* Article Header */}
      <header className="space-y-4 mb-8">
        <h1 className="text-2xl md:text-4xl font-extrabold font-heading text-stone-900 leading-tight md:leading-snug">
          {post.title}
        </h1>

        {/* Metadata */}
        <div className="flex flex-wrap items-center gap-4 text-xs text-stone-500 border-y border-stone-150 py-3">
          <span className="flex items-center gap-1 font-semibold text-stone-700">
            <User className="h-3.5 w-3.5 text-primary" />
            {post.authorName || "Ban Biên Tập"}
          </span>
          {post.source && (
            <span className="flex items-center gap-1 text-stone-500 italic">
              <Tag className="h-3.5 w-3.5" />
              Nguồn: {post.source}
            </span>
          )}
          <span className="flex items-center gap-1">
            <Calendar className="h-3.5 w-3.5" />
            {new Date(post.createdAt).toLocaleDateString("vi-VN", {
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </span>
        </div>
      </header>

      {/* Sapo Summary */}
      {post.sapo && (
        <div className="bg-stone-50 border-l-4 border-primary p-4 mb-8 rounded-r-lg">
          <p className="text-sm font-semibold text-stone-700 leading-relaxed italic">
            {post.sapo}
          </p>
        </div>
      )}

      {/* Main Image */}
      {post.imageUrl && (
        <div className="rounded-xl overflow-hidden mb-8 border border-stone-200 bg-stone-50 aspect-video max-h-[480px]">
          <img
            src={post.imageUrl}
            alt={post.title}
            className="w-full h-full object-cover"
          />
        </div>
      )}

      {/* Body Content */}
      <div 
        className="prose prose-stone max-w-none mb-12 text-sm leading-relaxed text-stone-800 space-y-4"
        dangerouslySetInnerHTML={{ __html: post.body }}
      />

      <ContentReactionsAndComments contentId={post.id} />

      {/* Back Actions */}
      <footer className="border-t border-stone-200 pt-6 flex justify-between items-center">
        <Link to="/" className="inline-flex items-center gap-1.5 text-xs font-bold text-stone-600 hover:text-primary transition-colors">
          <ArrowLeft className="h-4 w-4" />
          Về Trang chủ
        </Link>
        {post.category && (
          <Link to={`/category/${post.category.slug}`} className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline">
            Xem thêm trong {post.category.name}
            <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        )}
      </footer>
    </div>
  );
};
