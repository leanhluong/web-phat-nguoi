import type { Metadata } from "next";
import { searchHistory } from "@/lib/mock-data";

export const metadata: Metadata = {
  title: "Lịch sử tra cứu",
  robots: { index: false, follow: false }
};

export default function AccountHistoryPage() {
  return (
    <main className="section">
      <div className="section-inner">
        <p className="eyebrow">Search history</p>
        <h1 className="page-title">Lịch sử tra cứu mock</h1>
        <div className="table-shell">
          <table className="table">
            <thead>
              <tr>
                <th>Biển số</th>
                <th>Thời gian</th>
                <th>Số vi phạm</th>
                <th>Nguồn</th>
              </tr>
            </thead>
            <tbody>
              {searchHistory.map((item) => (
                <tr key={`${item.plateNumber}-${item.searchedAt}`}>
                  <td>{item.plateNumber}</td>
                  <td>{item.searchedAt}</td>
                  <td>{item.totalViolations}</td>
                  <td>{item.source}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}
