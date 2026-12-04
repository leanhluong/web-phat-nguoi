import type { Metadata } from "next";
import { AuthMockForm } from "@/components/auth/AuthMockForm";

export const metadata: Metadata = {
  title: "Quên mật khẩu",
  robots: { index: false, follow: false }
};

export default function ForgotPasswordPage() {
  return (
    <main className="section">
      <div className="section-inner" style={{ maxWidth: 720 }}>
        <AuthMockForm mode="forgot" />
      </div>
    </main>
  );
}
