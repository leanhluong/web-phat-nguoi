import Link from "next/link";
import { blogPosts } from "@/lib/mock-data";
import { SearchBox } from "@/components/search/SearchBox";
import { AdBanner } from "@/components/ads/AdBanner";

export function BlogSidebar() {
  return (
    <aside className="sidebar">
      <div className="panel">
        <h3>Tra cứu nhanh</h3>
        <SearchBox size="sm" />
      </div>
      <AdBanner slot="blog-sidebar" format="rectangle" />
      <div className="panel">
        <h3>Bài liên quan</h3>
        {blogPosts.slice(0, 3).map((post) => (
          <p key={post.slug}>
            <Link href={`/blog/${post.slug}`}>{post.title}</Link>
          </p>
        ))}
      </div>
    </aside>
  );
}
