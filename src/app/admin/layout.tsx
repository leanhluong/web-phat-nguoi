import Link from "next/link";

const adminLinks = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/blog", label: "Blog CMS" },
  { href: "/admin/analytics", label: "Analytics" }
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="section">
      <div className="section-inner admin-shell">
        <aside className="admin-nav panel">
          <p className="eyebrow">Admin mock</p>
          {adminLinks.map((link) => (
            <Link className="button secondary" href={link.href} key={link.href}>
              {link.label}
            </Link>
          ))}
        </aside>
        <div>{children}</div>
      </div>
    </main>
  );
}
