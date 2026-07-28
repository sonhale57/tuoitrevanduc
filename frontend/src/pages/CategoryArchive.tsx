import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { api } from "@/services/api";
import { ChevronRight, Calendar, User, BookOpen } from "lucide-react";

export const CategoryArchive: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const [category, setCategory] = useState<any>(null);
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchCategoryAndPosts = async () => {
      if (!slug) return;
      setLoading(true);
      setError(null);
      try {
        // Fetch Category by slug
        const categoryData = await api.categories.getBySlug(slug);
        setCategory(categoryData);

        // Fetch Posts by Category ID
        const postsData = await api.contents.getAll("Post", categoryData.id);
        setPosts(postsData);
      } catch (err: any) {
        console.error("Error fetching category archive", err);
        setError("Không thể tải chuyên mục hoặc bài viết.");
      } finally {
        setLoading(false);
      }
    };

    fetchCategoryAndPosts();
  }, [slug]);

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-20 text-center">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-stone-200 rounded w-1/3 mx-auto"></div>
          <div className="h-4 bg-stone-200 rounded w-1/2 mx-auto"></div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 pt-12">
            {[1, 2, 3].map((n) => (
              <div key={n} className="border border-stone-100 rounded-xl p-4 space-y-3">
                <div className="aspect-video bg-stone-200 rounded-lg"></div>
                <div className="h-6 bg-stone-200 rounded w-3/4"></div>
                <div className="h-4 bg-stone-200 rounded w-full"></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error || !category) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-20 text-center">
        <h2 className="text-xl font-bold text-stone-800">Đã xảy ra lỗi</h2>
        <p className="text-stone-500 mt-2">{error || "Không tìm thấy chuyên mục yêu cầu."}</p>
        <Link to="/" className="inline-block mt-6 px-4 py-2 bg-primary text-white rounded-lg text-sm font-semibold hover:bg-primary/95">
          Quay lại Trang chủ
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-10 font-sans">
      {/* Breadcrumbs */}
      <div className="flex items-center gap-1 text-xs text-stone-500 mb-6 bg-stone-50 py-2 px-3 rounded-lg w-fit">
        <Link to="/" className="hover:text-primary transition-colors">Trang chủ</Link>
        <ChevronRight className="h-3 w-3" />
        <span className="text-stone-800 font-semibold">{category.name}</span>
      </div>

      {/* Category Banner */}
      <div className="border-b border-stone-200 pb-8 mb-10">
        <h1 className="text-3xl font-bold font-heading text-stone-900 flex items-center gap-2">
          <BookOpen className="h-7 w-7 text-primary" />
          Chuyên mục: {category.name}
        </h1>
        {category.description ? (
          <p className="text-stone-600 mt-3 text-base leading-relaxed max-w-3xl">{category.description}</p>
        ) : (
          <p className="text-stone-400 mt-2 text-sm italic">Không có mô tả cho chuyên mục này.</p>
        )}
      </div>

      {/* Posts List */}
      {posts.length === 0 ? (
        <div className="text-center py-20 border-2 border-dashed border-stone-200 rounded-2xl bg-stone-50">
          <p className="text-stone-500 text-sm">Chưa có bài viết nào được đăng tải trong chuyên mục này.</p>
          <Link to="/" className="inline-block mt-4 text-xs font-bold text-primary hover:underline">
            Quay lại trang chủ
          </Link>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {posts.map((post) => (
            <article key={post.id} className="group bg-white border border-stone-200 rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all duration-300 flex flex-col h-full">
              {post.imageUrl && (
                <Link to={`/post/${post.slug}`} className="block overflow-hidden aspect-video relative">
                  <img
                    src={post.imageUrl}
                    alt={post.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </Link>
              )}
              <div className="p-5 flex-1 flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="flex items-center gap-3 text-[10px] text-stone-500">
                    <span className="flex items-center gap-1 font-semibold">
                      <User className="h-3 w-3" />
                      {post.authorName || "Ban Biên Tập"}
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      {new Date(post.createdAt).toLocaleDateString("vi-VN", {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      })}
                    </span>
                  </div>
                  <h3 className="font-heading font-bold text-stone-900 group-hover:text-primary transition-colors text-base line-clamp-2 leading-snug">
                    <Link to={`/post/${post.slug}`}>{post.title}</Link>
                  </h3>
                  {post.sapo && (
                    <p className="text-stone-600 text-xs line-clamp-3 leading-relaxed">
                      {post.sapo}
                    </p>
                  )}
                </div>
                <div className="pt-4 mt-4 border-t border-stone-100 flex items-center justify-between">
                  <Link to={`/post/${post.slug}`} className="text-xs font-bold text-primary hover:underline inline-flex items-center gap-1">
                    Đọc tiếp
                    <ChevronRight className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
