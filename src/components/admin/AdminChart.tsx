import { adminMetrics } from "@/lib/mock-data";
import { formatNumber, formatVnd } from "@/lib/format";

export function AdminMetricGrid() {
  return (
    <div className="grid four">
      <div className="metric">
        <strong>{formatNumber(adminMetrics.dailySearches)}</strong>
        <span>Lượt tra cứu hôm nay</span>
      </div>
      <div className="metric">
        <strong>{formatNumber(adminMetrics.activeUsers)}</strong>
        <span>Đăng ký thông báo</span>
      </div>
      <div className="metric">
        <strong>{formatNumber(adminMetrics.affiliateClicks)}</strong>
        <span>Affiliate clicks</span>
      </div>
      <div className="metric">
        <strong>{formatVnd(adminMetrics.estimatedRevenue)}</strong>
        <span>Doanh thu ước tính</span>
      </div>
    </div>
  );
}

export function SearchVolumeChart() {
  const max = Math.max(...adminMetrics.searchSeries.map((item) => item.searches));

  return (
    <section className="panel">
      <h2>Search volume 7 ngày</h2>
      <div className="bar-chart" aria-label="Biểu đồ lượt tra cứu 7 ngày">
        {adminMetrics.searchSeries.map((item) => (
          <div key={item.day} style={{ flex: 1 }}>
            <div className="bar" style={{ height: `${(item.searches / max) * 190}px` }} />
            <p className="muted">{item.day}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
