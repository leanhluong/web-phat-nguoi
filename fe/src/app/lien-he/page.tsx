import type { Metadata } from "next";
import { MockForm } from "@/components/forms/MockForms";

export const metadata: Metadata = {
  title: "Liên hệ",
  description: "Form liên hệ mock cho đối tác, người dùng và yêu cầu hỗ trợ."
};

export default function ContactPage() {
  return (
    <main className="section">
      <div className="section-inner grid two">
        <section>
          <p className="eyebrow">Liên hệ</p>
          <h1 className="page-title">Gửi yêu cầu hỗ trợ hoặc hợp tác</h1>
          <p className="lead dark">Form mock để xem UI. Backend thật sẽ gửi email và lưu CRM.</p>
        </section>
        <MockForm kind="contact" />
      </div>
    </main>
  );
}
