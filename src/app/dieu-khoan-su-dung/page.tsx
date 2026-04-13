import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Điều khoản sử dụng",
  description: "Điều khoản sử dụng mock cho website tra cứu phạt nguội."
};

export default function TermsPage() {
  return (
    <main className="section">
      <div className="section-inner panel">
        <h1>Điều khoản sử dụng</h1>
        <p className="muted">
          Kết quả trong bản FE là dữ liệu mô phỏng. Bản production cần đối chiếu với nguồn chính thức trước khi nộp phạt.
        </p>
        <h2>Trách nhiệm người dùng</h2>
        <p>Người dùng tự kiểm tra thông tin quyết định xử phạt và không sử dụng dịch vụ để spam hoặc khai thác quá mức.</p>
        <h2>Affiliate và quảng cáo</h2>
        <p>Một số liên kết có thể là affiliate link và được gắn UTM để đo hiệu quả chiến dịch.</p>
      </div>
    </main>
  );
}
