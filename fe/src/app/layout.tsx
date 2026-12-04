import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://tracuuphatnguoi.vn"),
  title: {
    default: "Tra Cứu Phạt Nguội - Nhanh, chính xác, miễn phí",
    template: "%s | Tra Cứu Phạt Nguội"
  },
  description:
    "Tra cứu phạt nguội xe ô tô, xe máy theo biển số. Prototype FE dùng mock data theo tài liệu dự án.",
  openGraph: {
    title: "Tra Cứu Phạt Nguội",
    description: "Kiểm tra biển số, xem kết quả, đăng ký thông báo và khám phá các kênh dịch vụ xe.",
    locale: "vi_VN",
    type: "website",
    images: ["/og-image.jpg"]
  },
  twitter: {
    card: "summary_large_image"
  }
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body>
        <Header />
        {children}
        <Footer />
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
