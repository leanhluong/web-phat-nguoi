import Link from "next/link";
import { AdBanner } from "@/components/ads/AdBanner";

const navItems = [
  { href: "/tra-cuu", label: "Tra cứu" },
  { href: "/dang-ky-thong-bao", label: "Thông báo" },
  { href: "/bao-hiem", label: "Bảo hiểm" },
  { href: "/bao-duong", label: "Bảo dưỡng" },
  { href: "/blog", label: "Blog" },
  { href: "/admin", label: "Admin" }
];

export function Header() {
  return (
    <header className="site-header">
      <div className="nav-shell">
        <Link href="/" className="brand" aria-label="Trang chủ tra cứu phạt nguội">
          <span className="brand-mark">PN</span>
          <span>Tra Cứu Phạt Nguội</span>
        </Link>
        <nav className="nav-links" aria-label="Điều hướng chính">
          {navItems.map((item) => (
            <Link key={item.href} href={item.href}>
              {item.label}
            </Link>
          ))}
        </nav>
        <Link href="/dang-nhap" className="nav-cta">
          Đăng nhập
        </Link>
      </div>
      <div className="section-inner" style={{ paddingBottom: 10 }}>
        <AdBanner slot="header-leaderboard" format="leaderboard" />
      </div>
    </header>
  );
}
