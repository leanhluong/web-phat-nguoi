import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Chính sách bảo mật",
  description: "Trang chính sách bảo mật mock phục vụ AdSense, analytics và niềm tin người dùng."
};

export default function PrivacyPage() {
  return (
    <main className="section">
      <div className="section-inner panel">
        <h1>Chính sách bảo mật</h1>
        <p className="muted">
          Prototype này chỉ dùng dữ liệu mock. Bản production sẽ không gửi biển số đầy đủ lên GA4,
          không lưu email/SĐT trong analytics event và dùng token an toàn cho unsubscribe.
        </p>
        <h2>Dữ liệu thu thập</h2>
        <p>Biển số tra cứu, trạng thái kết quả, email đăng ký thông báo và tương tác affiliate khi người dùng đồng ý.</p>
        <h2>Bảo vệ dữ liệu</h2>
        <p>Thông tin nhạy cảm được validate, mask và lưu theo quyền truy cập phù hợp.</p>
      </div>
    </main>
  );
}
