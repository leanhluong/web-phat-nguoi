import Link from "next/link";
import { AdBanner } from "@/components/ads/AdBanner";
import { BlogCard } from "@/components/blog/BlogCard";
import { NotificationBanner } from "@/components/monetize/NotificationBanner";
import { SearchBox } from "@/components/search/SearchBox";
import { blogPosts, homeStats } from "@/lib/mock-data";
import { formatNumber } from "@/lib/format";

const steps = [
  ["Nhập biển số", "Tự chuẩn hóa chữ hoa và dấu gạch ngang cho biển ô tô, xe máy."],
  ["Xem kết quả", "Hiển thị vi phạm, mức phạt, trạng thái nộp và đơn vị xử lý."],
  ["Theo dõi tự động", "Mô phỏng email, SMS/Zalo và dashboard giữ chân người dùng."]
];

export default function HomePage() {
  return (
    <main>
      <section className="hero">
        <div className="hero-content">
          <p className="eyebrow">Mock FE theo tài liệu dự án</p>
          <h1>Tra Cứu Phạt Nguội Nhanh Nhất</h1>
          <p>
            Nhập biển số để xem prototype kết quả, affiliate, thông báo, blog, dashboard người dùng và admin analytics.
          </p>
          <div className="hero-search">
            <SearchBox size="lg" />
          </div>
          <div className="hero-actions">
            <Link className="button" href="/ket-qua/51A-12345">
              Xem biển có vi phạm
            </Link>
            <Link className="button secondary" href="/ket-qua/30K-56789">
              Xem biển sạch
            </Link>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="section-inner grid four">
          <div className="metric">
            <strong>{formatNumber(homeStats.todaySearchCount)}</strong>
            <span>Lượt tra cứu hôm nay</span>
          </div>
          <div className="metric">
            <strong>{formatNumber(homeStats.totalSearchCount)}</strong>
            <span>Tổng lượt tra cứu</span>
          </div>
          <div className="metric">
            <strong>{formatNumber(homeStats.registeredAlerts)}</strong>
            <span>Đăng ký thông báo</span>
          </div>
          <div className="metric">
            <strong>{homeStats.avgResponseSeconds}s</strong>
            <span>Thời gian phản hồi mock</span>
          </div>
        </div>
      </section>

      <section className="section alt">
        <div className="section-inner">
          <div className="section-header">
            <div>
              <p className="eyebrow">Luồng chính</p>
              <h2>3 bước giống pages spec</h2>
            </div>
            <Link className="button secondary" href="/tra-cuu">
              Mở trang tra cứu
            </Link>
          </div>
          <div className="grid three">
            {steps.map(([title, body], index) => (
              <article className="panel" key={title}>
                <p className="eyebrow">Bước {index + 1}</p>
                <h3>{title}</h3>
                <p className="muted">{body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="section-inner">
          <AdBanner slot="home-mid-content" format="banner" />
        </div>
      </section>

      <section className="section alt">
        <div className="section-inner">
          <NotificationBanner />
        </div>
      </section>

      <section className="section">
        <div className="section-inner">
          <div className="section-header">
            <div>
              <p className="eyebrow">SEO content</p>
              <h2>Bài viết mẫu cho organic traffic</h2>
            </div>
            <Link className="button secondary" href="/blog">
              Xem blog
            </Link>
          </div>
          <div className="grid three">
            {blogPosts.map((post) => (
              <BlogCard key={post.slug} post={post} />
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
