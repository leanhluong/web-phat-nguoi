import type { Metadata } from "next";
import { AuthMockForm } from "@/components/auth/AuthMockForm";

export const metadata: Metadata = {
  title: "Đăng ký tài khoản",
  robots: { index: false, follow: false }
};

export default function RegisterPage() {
  return (
    <main className="section">
      <div className="section-inner grid two">
        <AuthMockForm mode="register" />
        <div className="panel">
          <h2>Lợi ích tài khoản</h2>
          <p className="muted">Lưu tối đa 5 biển số, xem lịch sử tra cứu và quản lý kênh thông báo.</p>
        </div>
      </div>
    </main>
  );
}
