import type { Metadata } from "next";
import { AdminMetricGrid, SearchVolumeChart } from "@/components/admin/AdminChart";

export const metadata: Metadata = {
  title: "Admin Analytics",
  robots: { index: false, follow: false }
};

export default function AdminAnalyticsPage() {
  return (
    <>
      <p className="eyebrow">Analytics</p>
      <h1 className="page-title">Funnel tra cứu và monetization</h1>
      <AdminMetricGrid />
      <div className="grid two" style={{ marginTop: 26 }}>
        <SearchVolumeChart />
        <section className="panel">
          <h2>Event mock</h2>
          <table className="table">
            <tbody>
              <tr>
                <td>search_plate</td>
                <td>12.847</td>
              </tr>
              <tr>
                <td>search_result</td>
                <td>12.103</td>
              </tr>
              <tr>
                <td>affiliate_click</td>
                <td>923</td>
              </tr>
              <tr>
                <td>subscription_complete</td>
                <td>186</td>
              </tr>
            </tbody>
          </table>
        </section>
      </div>
    </>
  );
}
