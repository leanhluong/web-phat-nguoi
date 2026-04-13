import type { Metadata } from "next";
import Link from "next/link";
import { AuthMockForm } from "@/components/auth/AuthMockForm";

export const metadata: Metadata = {
  title: "Đăng nhập",
  robots: { index: false, follow: false }
};

export default function LoginPage() {
  return (
    <main className="section">
      <div className="section-inner grid two">
        <AuthMockForm mode="login" />
        <div className="panel">
          <h2>Mock auth flow</h2>
          <p className="muted">Tài liệu yêu cầu access token ngắn hạn và refresh token trong httpOnly cookie.</p>
          <p>
            <Link href="/dang-ky">Tạo tài khoản</Link> · <Link href="/quen-mat-khau">Quên mật khẩu</Link>
          </p>
        </div>
      </div>
    </main>
  );
}
