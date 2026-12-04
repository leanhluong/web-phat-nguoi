import Link from "next/link";
import Image from "next/image";
import type { BlogPost } from "@/lib/mock-data";

export function BlogCard({ post }: { post: BlogPost }) {
  return (
    <article className="blog-card">
      <Image src={post.thumbnailUrl} alt={post.title} width={900} height={520} />
      <p className="eyebrow">{post.category}</p>
      <h3>
        <Link href={`/blog/${post.slug}`}>{post.title}</Link>
      </h3>
      <p className="muted">{post.excerpt}</p>
      <p className="muted">
        {post.publishedAt} · {post.readingTime} phút đọc
      </p>
    </article>
  );
}
