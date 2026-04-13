import type { Metadata } from "next";
import { BlogCard } from "@/components/blog/BlogCard";
import { BlogSidebar } from "@/components/blog/BlogSidebar";
import { blogPosts } from "@/lib/mock-data";

export const metadata: Metadata = {
  title: "Blog luật giao thông và phạt nguội",
  description: "Danh sách bài viết SEO mock theo chiến lược content trong tài liệu."
};

export default function BlogPage() {
  return (
    <main className="page-shell">
      <div className="breadcrumb">Trang chủ / Blog</div>
      <div className="layout-with-sidebar">
        <section>
          <p className="eyebrow">SEO content hub</p>
          <h1 className="page-title">Kiến thức phạt nguội, luật giao thông và dịch vụ xe</h1>
          <div className="grid two" style={{ marginTop: 26 }}>
            {blogPosts.map((post) => (
              <BlogCard key={post.slug} post={post} />
            ))}
          </div>
        </section>
        <BlogSidebar />
      </div>
    </main>
  );
}
