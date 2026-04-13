import type { MetadataRoute } from "next";
import { blogPosts } from "@/lib/mock-data";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = "https://tracuuphatnguoi.vn";
  const staticPages = ["", "/tra-cuu", "/dang-ky-thong-bao", "/bao-hiem", "/bao-duong", "/blog", "/gioi-thieu"];

  return [
    ...staticPages.map((path) => ({
      url: `${baseUrl}${path}`,
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority: path === "" ? 1 : 0.8
    })),
    ...blogPosts.map((post) => ({
      url: `${baseUrl}/blog/${post.slug}`,
      lastModified: new Date(post.updatedAt),
      changeFrequency: "monthly" as const,
      priority: 0.8
    }))
  ];
}
