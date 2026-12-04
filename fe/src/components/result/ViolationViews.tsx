import { formatVnd } from "@/lib/format";
import type { LookupResult, Violation, ViolationStatus } from "@/lib/mock-data";

const statusMap: Record<ViolationStatus, { label: string; className: string }> = {
  chua_nop: { label: "Chưa nộp phạt", className: "red" },
  da_nop: { label: "Đã nộp phạt", className: "green" },
  da_xu_ly: { label: "Đã xử lý", className: "blue" }
};

export function ViolationSummary({ result }: { result: LookupResult }) {
  return (
    <section className="result-summary">
      <p className="eyebrow">Kết quả tra cứu</p>
      <h1 className="page-heading">{result.vehicleInfo.plateNumber}</h1>
      <div className="grid three" style={{ marginTop: 18 }}>
        <div className="metric">
          <strong>{result.totalViolations}</strong>
          <span>Tổng vi phạm</span>
        </div>
        <div className="metric">
          <strong>{result.totalUnpaid}</strong>
          <span>Chưa nộp phạt</span>
        </div>
        <div className="metric">
          <strong>{result.fromCache ? "Cache" : "Mock"}</strong>
          <span>Nguồn dữ liệu</span>
        </div>
      </div>
      <p className="muted">
        {result.vehicleInfo.vehicleType === "oto" ? "Ô tô" : "Xe máy"} · {result.vehicleInfo.province} · Kiểm tra lần cuối{" "}
        {result.lastChecked}
      </p>
    </section>
  );
}

export function ViolationList({ violations }: { violations: Violation[] }) {
  return (
    <section className="violation-list">
      {violations.map((violation) => (
        <ViolationItem key={violation.id} violation={violation} />
      ))}
    </section>
  );
}

function ViolationItem({ violation }: { violation: Violation }) {
  const status = statusMap[violation.status];

  return (
    <article className="violation-item">
      <div className="section-header" style={{ marginBottom: 12 }}>
        <div>
          <h2>{violation.type}</h2>
          <p className="muted">
            {violation.date} {violation.time ? `· ${violation.time}` : ""}
          </p>
        </div>
        <span className={`status-badge ${status.className}`}>{status.label}</span>
      </div>
      <div className="violation-meta">
        <div>
          <strong>Mức phạt</strong>
          <p>{formatVnd(violation.fine)}</p>
        </div>
        <div>
          <strong>Số quyết định</strong>
          <p>{violation.decisionNumber}</p>
        </div>
        <div>
          <strong>Địa điểm</strong>
          <p>{violation.location}</p>
        </div>
        <div>
          <strong>Đơn vị xử lý</strong>
          <p>{violation.agency}</p>
        </div>
      </div>
    </article>
  );
}

export function NoViolationBanner({ plateNumber }: { plateNumber: string }) {
  return (
    <section className="panel" style={{ borderColor: "#bde5c8", background: "#effaf3" }}>
      <p className="eyebrow">Không có vi phạm</p>
      <h2>{plateNumber} chưa có dữ liệu phạt nguội trong mock provider</h2>
      <p className="muted">
        Có thể đăng ký theo dõi để nhận cảnh báo khi backend thật phát hiện vi phạm mới.
      </p>
    </section>
  );
}
