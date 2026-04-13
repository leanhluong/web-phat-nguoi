import type { Metadata } from "next";
import { AdminMetricGrid, SearchVolumeChart } from "@/components/admin/AdminChart";

export const metadata: Metadata = {
  title: "Admin Dashboard",
  robots: { index: false, follow: false }
};

export default function AdminPage() {
  return (
    <>
      <p className="eyebrow">Dashboard</p>
      <h1 className="page-title">Tổng quan vận hành mock</h1>
      <AdminMetricGrid />
      <div style={{ marginTop: 26 }}>
        <SearchVolumeChart />
      </div>
    </>
  );
}
