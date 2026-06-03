import Link from "next/link";

import { logoutAction } from "@/app/actions/auth";
import { requireUser } from "@/lib/auth";

const linksByRole = {
  ADMIN: [
    { href: "/admin", label: "Products" },
    { href: "/admin/orders", label: "Orders" },
  ],
  SELLER: [{ href: "/seller", label: "Catalog" }],
};

export default async function PortalLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const user = await requireUser();

  return (
    <div className="portal-shell">
      <header className="topbar">
        <div>
          <p className="eyebrow">AasaMedChem Assignment</p>
          <h1>{user.role === "ADMIN" ? "Admin Workspace" : "Seller Workspace"}</h1>
        </div>
        <div className="topbar-actions">
          <nav className="pill-nav">
            {linksByRole[user.role].map((link) => (
              <Link key={link.href} href={link.href}>
                {link.label}
              </Link>
            ))}
          </nav>
          <form action={logoutAction}>
            <button className="button button-secondary" type="submit">
              Log out
            </button>
          </form>
        </div>
      </header>
      {children}
    </div>
  );
}
