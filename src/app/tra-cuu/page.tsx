import type { Metadata } from "next";
import Link from "next/link";
import { SearchBox } from "@/components/search/SearchBox";

export const metadata: Metadata = {
  title: "Tra cứu phạt nguội biển số xe",
  description: "Trang tra cứu mở rộng với ví dụ biển số có vi phạm, biển sạch và biển xe máy."
};

export default function SearchPage() {
  return (
    <main className="section">
      <div className="section-inner">
        <p className="eyebrow">Tra cứu</p>
        <h1 className="page-title">Kiểm tra phạt nguội theo biển số</h1>
        <p className="lead dark">
          Form dùng mock provider trong FE. Các biển mẫu giúp xem đầy đủ trạng thái có vi phạm, không vi phạm và xe máy.
        </p>
        <div className="panel" style={{ marginTop: 26 }}>
          <SearchBox size="lg" />
        </div>
        <div className="grid three" style={{ marginTop: 26 }}>
          {["51A-12345", "30K-56789", "51A1-23456"].map((plate) => (
            <Link className="panel" key={plate} href={`/ket-qua/${plate}`}>
              <h3>{plate}</h3>
              <p className="muted">Mở kết quả mock</p>
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
}
