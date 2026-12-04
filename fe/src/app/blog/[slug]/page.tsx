import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { BlogSidebar } from "@/components/blog/BlogSidebar";
import { blogPosts, getBlogPost } from "@/lib/mock-data";

type BlogDetailProps = {
  params: { slug: string };
};

export function generateStaticParams() {
  return blogPosts.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: BlogDetailProps): Promise<Metadata> {
  const post = getBlogPost(params.slug);
  if (!post) {
    return {};
  }
  return {
    title: post.title,
    description: post.excerpt
  };
}

export default function BlogDetailPage({ params }: BlogDetailProps) {
  const post = getBlogPost(params.slug);

  if (!post) {
    notFound();
  }

  return (
    <main className="page-shell">
      <div className="breadcrumb">Trang chủ / Blog / {post.title}</div>
      <div className="layout-with-sidebar">
        <article className="panel">
          <Image
            src={post.thumbnailUrl}
            alt={post.title}
            width={1200}
            height={560}
            style={{ width: "100%", maxHeight: 360, objectFit: "cover" }}
            priority
          />
          <p className="eyebrow">{post.category}</p>
          <h1 className="page-title">{post.title}</h1>
          <p className="muted">
            {post.author} · {post.publishedAt} · {post.readingTime} phút đọc
          </p>
          <div
            className="lead dark"
            style={{ maxWidth: "100%" }}
            dangerouslySetInnerHTML={{ __html: post.content }}
          />
        </article>
        <BlogSidebar />
      </div>
    </main>
  );
}
