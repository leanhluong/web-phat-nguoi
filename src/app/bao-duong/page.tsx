import type { Metadata } from "next";
import { MockForm } from "@/components/forms/MockForms";

export const metadata: Metadata = {
  title: "Bảo dưỡng và đăng kiểm",
  description: "Trang đặt lịch bảo dưỡng, đăng kiểm mock theo tài liệu affiliate đối tác."
};

const partners = [
  ["Garage ô tô", "Referral 50K-200K/booking", "Bảo dưỡng, kiểm tra trước đăng kiểm"],
  ["Trung tâm đăng kiểm", "Referral 20K-30K/booking", "Đặt lịch đăng kiểm gần nhất"],
  ["Chuỗi sửa xe máy", "CPA 20K-50K/booking", "Bảo dưỡng xe máy định kỳ"]
];

export default function MaintenancePage() {
  return (
    <main className="section">
      <div className="section-inner">
        <p className="eyebrow">Bảo dưỡng & đăng kiểm</p>
        <h1 className="page-title">Đặt lịch chăm sóc xe sau khi tra cứu</h1>
        <p className="lead dark">Lead form mock cho garage, đăng kiểm và dịch vụ kiểm tra xe cũ.</p>
        <div className="grid two" style={{ marginTop: 26 }}>
          <MockForm kind="maintenance" />
          <div className="grid">
            {partners.map(([title, fee, body]) => (
              <article className="panel" key={title}>
                <p className="eyebrow">{fee}</p>
                <h2>{title}</h2>
                <p className="muted">{body}</p>
              </article>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
