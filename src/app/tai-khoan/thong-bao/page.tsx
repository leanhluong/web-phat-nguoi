import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Cài đặt thông báo",
  robots: { index: false, follow: false }
};

export default function AccountNotificationsPage() {
  return (
    <main className="section">
      <div className="section-inner">
        <p className="eyebrow">Notification settings</p>
        <h1 className="page-title">Cài đặt tần suất và kênh nhận</h1>
        <div className="grid three" style={{ marginTop: 26 }}>
          {["Email hàng ngày", "SMS/Zalo premium", "Tạm dừng 7 ngày"].map((item) => (
            <div className="panel" key={item}>
              <h2>{item}</h2>
              <p className="muted">Mock toggle cho preference người dùng.</p>
              <button className="button secondary">Bật/Tắt mock</button>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
