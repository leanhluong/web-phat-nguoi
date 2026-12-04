import type { Metadata } from "next";
import { MockForm } from "@/components/forms/MockForms";

export const metadata: Metadata = {
  title: "Đăng ký thông báo phạt nguội",
  description: "Landing page mock cho email, SMS và Zalo notification theo tài liệu."
};

type NotificationPageProps = {
  searchParams?: { bienso?: string };
};

export default function NotificationPage({ searchParams }: NotificationPageProps) {
  return (
    <main className="section">
      <div className="section-inner">
        <p className="eyebrow">Notification subscription</p>
        <h1 className="page-title">Không bao giờ bỏ lỡ thông báo phạt nguội</h1>
        <p className="lead dark">Form mock mô phỏng đăng ký miễn phí qua email và gói premium qua SMS/Zalo.</p>
        <div className="grid two" style={{ marginTop: 28 }}>
          <MockForm kind="notification" defaultPlate={searchParams?.bienso} />
          <div className="panel">
            <h2>Free vs Premium</h2>
            <table className="table">
              <tbody>
                <tr>
                  <th>Tính năng</th>
                  <th>Free</th>
                  <th>Premium</th>
                </tr>
                <tr>
                  <td>Số biển số</td>
                  <td>1 xe</td>
                  <td>Không giới hạn</td>
                </tr>
                <tr>
                  <td>Kênh</td>
                  <td>Email</td>
                  <td>Email + SMS + Zalo</td>
                </tr>
                <tr>
                  <td>Tần suất</td>
                  <td>Hàng ngày</td>
                  <td>Ngay lập tức</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </main>
  );
}
