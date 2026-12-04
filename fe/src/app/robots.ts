import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin/", "/tai-khoan/", "/api/", "/dang-nhap", "/dang-ky"]
      }
    ],
    sitemap: "https://tracuuphatnguoi.vn/sitemap.xml"
  };
}
