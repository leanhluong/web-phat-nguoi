import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Giới thiệu dự án",
  description: "Tóm tắt Phat Nguoi Web, target users, mô hình kinh doanh và lộ trình."
};

export default function AboutPage() {
  return (
    <main className="section">
      <div className="section-inner">
        <p className="eyebrow">Project brief</p>
        <h1 className="page-title">Website tra cứu phạt nguội tích hợp monetization</h1>
        <div className="grid three" style={{ marginTop: 26 }}>
          <div className="panel">
            <h2>Người dùng</h2>
            <p className="muted">Chủ xe cá nhân, đội xe doanh nghiệp và traffic SEO về luật giao thông.</p>
          </div>
          <div className="panel">
            <h2>Doanh thu</h2>
            <p className="muted">Affiliate Shopee, thông báo, bảo hiểm, bảo dưỡng và quảng cáo banner.</p>
          </div>
          <div className="panel">
            <h2>Tech stack</h2>
            <p className="muted">Next.js 14 App Router, .NET 10 API, PostgreSQL, Redis, Vercel và Docker/VPS.</p>
          </div>
        </div>
      </div>
    </main>
  );
}
