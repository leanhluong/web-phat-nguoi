import Link from "next/link";

const columns = [
  {
    title: "Sản phẩm",
    links: [
      { href: "/tra-cuu", label: "Tra cứu biển số" },
      { href: "/dang-ky-thong-bao", label: "Đăng ký thông báo" },
      { href: "/tai-khoan", label: "Dashboard cá nhân" }
    ]
  },
  {
    title: "Dịch vụ xe",
    links: [
      { href: "/bao-hiem", label: "So sánh bảo hiểm" },
      { href: "/bao-duong", label: "Bảo dưỡng, đăng kiểm" },
      { href: "/blog", label: "Kiến thức giao thông" }
    ]
  },
  {
    title: "Pháp lý",
    links: [
      { href: "/gioi-thieu", label: "Giới thiệu" },
      { href: "/lien-he", label: "Liên hệ" },
      { href: "/chinh-sach-bao-mat", label: "Chính sách bảo mật" },
      { href: "/dieu-khoan-su-dung", label: "Điều khoản sử dụng" }
    ]
  }
];

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="section-inner footer-grid">
        <div>
          <div className="brand">
            <span className="brand-mark">PN</span>
            <span>Tra Cứu Phạt Nguội</span>
          </div>
          <p>
            Dữ liệu trong bản FE này là mock để xem tổng quan luồng tra cứu, thông báo,
            blog, affiliate, bảo hiểm, bảo dưỡng và admin analytics.
          </p>
        </div>
        {columns.map((column) => (
          <div key={column.title}>
            <h3>{column.title}</h3>
            {column.links.map((link) => (
              <p key={link.href}>
                <Link href={link.href}>{link.label}</Link>
              </p>
            ))}
          </div>
        ))}
      </div>
    </footer>
  );
}
