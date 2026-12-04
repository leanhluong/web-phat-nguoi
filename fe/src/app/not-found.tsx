import Link from "next/link";

export default function NotFoundPage() {
  return (
    <main className="section">
      <div className="section-inner panel">
        <h1>Không tìm thấy trang</h1>
        <p className="muted">Route này chưa nằm trong sitemap mock.</p>
        <Link className="button" href="/">
          Về trang chủ
        </Link>
      </div>
    </main>
  );
}
