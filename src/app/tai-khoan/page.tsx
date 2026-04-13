import type { Metadata } from "next";
import Link from "next/link";
import { savedPlates, searchHistory } from "@/lib/mock-data";

export const metadata: Metadata = {
  title: "Dashboard cá nhân",
  robots: { index: false, follow: false }
};

export default function AccountPage() {
  return (
    <main className="section">
      <div className="section-inner">
        <p className="eyebrow">User dashboard</p>
        <h1 className="page-title">Tổng quan tài khoản mock</h1>
        <div className="grid three" style={{ marginTop: 26 }}>
          <Link className="metric" href="/tai-khoan/bien-so">
            <strong>{savedPlates.length}</strong>
            <span>Biển số đang theo dõi</span>
          </Link>
          <Link className="metric" href="/tai-khoan/lich-su">
            <strong>{searchHistory.length}</strong>
            <span>Lần tra cứu gần đây</span>
          </Link>
          <Link className="metric" href="/tai-khoan/thong-bao">
            <strong>Email</strong>
            <span>Kênh thông báo active</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
