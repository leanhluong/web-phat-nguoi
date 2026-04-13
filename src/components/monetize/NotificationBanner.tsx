import Link from "next/link";

type NotificationBannerProps = {
  plateNumber?: string;
};

export function NotificationBanner({ plateNumber }: NotificationBannerProps) {
  const href = plateNumber
    ? `/dang-ky-thong-bao?bienso=${encodeURIComponent(plateNumber)}`
    : "/dang-ky-thong-bao";

  return (
    <section className="panel" style={{ background: "var(--surface-strong)" }}>
      <p className="eyebrow">Thông báo tự động</p>
      <h2>Không bỏ lỡ vi phạm mới của xe</h2>
      <p className="muted">
        Đăng ký email miễn phí cho 1 biển số. Bản premium mô phỏng SMS/Zalo và nhiều xe.
      </p>
      <div className="actions">
        <Link className="button teal" href={href}>
          Đăng ký nhận thông báo
        </Link>
        <Link className="button secondary" href="/tai-khoan/thong-bao">
          Xem cài đặt mẫu
        </Link>
      </div>
    </section>
  );
}
