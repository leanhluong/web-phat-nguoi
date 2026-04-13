import type { Metadata } from "next";
import { PlateManager } from "@/components/account/PlateManager";

export const metadata: Metadata = {
  title: "Quản lý biển số",
  robots: { index: false, follow: false }
};

export default function AccountPlatesPage() {
  return (
    <main className="section">
      <div className="section-inner">
        <p className="eyebrow">Saved plates</p>
        <h1 className="page-title">Quản lý biển số theo dõi</h1>
        <PlateManager />
      </div>
    </main>
  );
}
