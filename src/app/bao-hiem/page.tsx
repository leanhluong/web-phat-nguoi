import type { Metadata } from "next";
import { MockForm } from "@/components/forms/MockForms";
import { formatVnd } from "@/lib/format";
import { insurancePlans } from "@/lib/mock-data";

export const metadata: Metadata = {
  title: "So sánh bảo hiểm xe",
  description: "Trang affiliate bảo hiểm xe ô tô, xe máy dùng mock plan và lead form."
};

export default function InsurancePage() {
  return (
    <main className="section">
      <div className="section-inner">
        <p className="eyebrow">Affiliate bảo hiểm</p>
        <h1 className="page-title">So sánh & mua bảo hiểm xe tốt nhất</h1>
        <p className="lead dark">Mock bảng giá PTI, MIC, Bảo Việt và form lead theo tài liệu monetization.</p>
        <div className="table-shell" style={{ marginTop: 26 }}>
          <table className="table">
            <thead>
              <tr>
                <th>Đối tác</th>
                <th>Gói</th>
                <th>Giá tham khảo</th>
                <th>Quyền lợi</th>
                <th>Hoa hồng</th>
              </tr>
            </thead>
            <tbody>
              {insurancePlans.map((plan) => (
                <tr key={plan.id}>
                  <td>{plan.provider}</td>
                  <td>{plan.planName}</td>
                  <td>{formatVnd(plan.price)}</td>
                  <td>{plan.benefits.join(", ")}</td>
                  <td>{plan.commissionHint}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="grid two" style={{ marginTop: 26 }}>
          <MockForm kind="insurance" />
          <div className="panel">
            <h2>Vị trí CTA trong funnel</h2>
            <p className="muted">
              Trang kết quả phạt nguội dẫn sang bảo hiểm khi người dùng đã có pain point rõ ràng về phương tiện.
            </p>
            <p className="muted">GA4 event mô phỏng: insurance_click, affiliate_click, cta_click.</p>
          </div>
        </div>
      </div>
    </main>
  );
}
