import Link from "next/link";
import { redirect } from "next/navigation";

import { getCurrentUser } from "@/lib/session";

export default async function HomePage() {
  const user = await getCurrentUser();

  if (user) {
    redirect(user.role === "ADMIN" ? "/admin" : "/seller");
  }

  return (
    <main className="marketing-shell">
      <section className="hero-card">
        <p className="eyebrow">Hackathon Delivery</p>
        <h1>A unit-aware inventory and ordering system for AasaMedChem.</h1>
        <p className="hero-copy">
          This build focuses on reliable unit conversion, role-based workflows, and clean admin visibility into
          pricing decisions.
        </p>
        <div className="hero-actions">
          <Link className="button button-primary" href="/login">
            Log in
          </Link>
          <a className="button button-secondary" href="#overview">
            Explore features
          </a>
        </div>
      </section>

      <section className="feature-grid" id="overview">
        <article className="panel">
          <h2>Admin control</h2>
          <p>Create, update, and review products with base-unit storage and conversion-aware pricing inputs.</p>
        </article>
        <article className="panel">
          <h2>Seller flow</h2>
          <p>Search products, pick a supported unit, watch totals update instantly, then submit quotations or orders.</p>
        </article>
        <article className="panel">
          <h2>Traceable math</h2>
          <p>Every order line stores entered quantity, converted base quantity, unit price at order time, and totals.</p>
        </article>
      </section>

      <section className="panel credentials-panel">
        <h2>Seeded demo accounts</h2>
        <p>Run the seed script, then log in with these test accounts.</p>
        <div className="credential-grid">
          <div>
            <strong>Admin</strong>
            <span>admin@aasamedchem.local</span>
            <span>Admin@123</span>
          </div>
          <div>
            <strong>Seller</strong>
            <span>seller@aasamedchem.local</span>
            <span>Seller@123</span>
          </div>
        </div>
      </section>
    </main>
  );
}
