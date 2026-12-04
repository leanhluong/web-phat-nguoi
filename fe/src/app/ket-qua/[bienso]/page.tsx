import type { Metadata } from "next";
import Link from "next/link";
import { AdBanner } from "@/components/ads/AdBanner";
import { SearchBox } from "@/components/search/SearchBox";
import { AffiliateWidget } from "@/components/monetize/AffiliateWidget";
import { NotificationBanner } from "@/components/monetize/NotificationBanner";
import { NoViolationBanner, ViolationList, ViolationSummary } from "@/components/result/ViolationViews";
import { getMockLookupResult, getRelatedSearches } from "@/lib/mock-data";
import { normalizePlate } from "@/lib/plate";

type ResultPageProps = {
  params: { bienso: string };
};

export async function generateMetadata({ params }: ResultPageProps): Promise<Metadata> {
  const plateNumber = normalizePlate(decodeURIComponent(params.bienso));
  return {
    title: `Tra cứu phạt nguội ${plateNumber}`,
    description: `Kết quả tra cứu phạt nguội biển số ${plateNumber} với dữ liệu mock.`
  };
}

export default function ResultPage({ params }: ResultPageProps) {
  const plateNumber = normalizePlate(decodeURIComponent(params.bienso));
  let result;

  try {
    result = getMockLookupResult(plateNumber);
  } catch {
    return (
      <main className="section">
        <div className="section-inner">
          <h1>Biển số chưa đúng định dạng</h1>
          <p className="lead dark">Vui lòng thử lại với ví dụ như 51A-12345 hoặc 51A1-23456.</p>
          <div className="panel">
            <SearchBox size="lg" defaultValue={plateNumber} />
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="page-shell">
      <div className="breadcrumb">
        <Link href="/">Trang chủ</Link> / Kết quả tra cứu / {result.vehicleInfo.plateNumber}
      </div>
      <div className="layout-with-sidebar">
        <div className="grid">
          <ViolationSummary result={result} />
          {result.violations.length > 0 ? (
            <ViolationList violations={result.violations} />
          ) : (
            <NoViolationBanner plateNumber={result.vehicleInfo.plateNumber} />
          )}
          <NotificationBanner plateNumber={result.vehicleInfo.plateNumber} />
          <AffiliateWidget vehicleType={result.vehicleInfo.vehicleType} />
          <AdBanner slot="result-bottom" format="banner" />
          <section className="panel">
            <h2>Tra cứu liên quan</h2>
            <div className="actions">
              {getRelatedSearches(plateNumber).map((plate) => (
                <Link className="button secondary" href={`/ket-qua/${plate}`} key={plate}>
                  {plate}
                </Link>
              ))}
            </div>
          </section>
        </div>
        <aside className="sidebar">
          <AdBanner slot="result-sidebar" format="rectangle" />
          <div className="panel">
            <h3>Tra biển khác</h3>
            <SearchBox size="sm" />
          </div>
          <Link className="panel" href="/bao-hiem">
            <p className="eyebrow">Bảo hiểm</p>
            <h3>So sánh gói bảo hiểm xe</h3>
            <p className="muted">CTA affiliate theo tài liệu monetization.</p>
          </Link>
        </aside>
      </div>
    </main>
  );
}
