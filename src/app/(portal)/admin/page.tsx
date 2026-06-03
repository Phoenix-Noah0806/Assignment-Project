import Link from "next/link";

import { createProductAction, deleteProductAction } from "@/app/actions/admin";
import { requireUser } from "@/lib/auth";
import { formatDecimal, formatInr } from "@/lib/currency";
import { prisma } from "@/lib/db";
import { baseUnits, dimensionLabels, unitLabels, unitsByDimension } from "@/lib/measurement";

type AdminPageProps = {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

export default async function AdminPage({ searchParams }: AdminPageProps) {
  await requireUser("ADMIN");
  const params = (await searchParams) ?? {};
  const message = typeof params.message === "string" ? params.message : undefined;
  const error = typeof params.error === "string" ? params.error : undefined;

  const [products, documentCount] = await Promise.all([
    prisma.product.findMany({
      include: {
        unitOptions: true,
        _count: {
          select: { orderLines: true },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.document.count(),
  ]);

  const inventoryValue = products.reduce((sum, product) => {
    return sum + Number(product.inventoryBaseQuantity) * Number(product.pricePerBaseUnit);
  }, 0);

  return (
    <main className="content-grid">
      <section className="stats-grid">
        <article className="panel stat-card">
          <span>Total products</span>
          <strong>{products.length}</strong>
        </article>
        <article className="panel stat-card">
          <span>Inventory valuation</span>
          <strong>{formatInr(inventoryValue.toFixed(2))}</strong>
        </article>
        <article className="panel stat-card">
          <span>Documents in system</span>
          <strong>{documentCount}</strong>
        </article>
      </section>

      {message ? <p className="flash flash-success">{message}</p> : null}
      {error ? <p className="flash flash-error">{error}</p> : null}

      <section className="admin-grid">
        <article className="panel form-panel">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Product setup</p>
              <h2>Create a product</h2>
            </div>
          </div>

          <form action={createProductAction} className="stack-form">
            <div className="field-grid">
              <label>
                Product name
                <input name="name" placeholder="Citric Acid" required />
              </label>
              <label>
                SKU
                <input name="sku" placeholder="CHEM-CA-001" required />
              </label>
              <label>
                Category
                <input name="category" placeholder="Acids" />
              </label>
              <label>
                Dimension
                <select name="dimension" defaultValue="WEIGHT">
                  <option value="WEIGHT">Weight</option>
                  <option value="VOLUME">Volume</option>
                  <option value="COUNT">Count</option>
                </select>
              </label>
              <label>
                Inventory quantity
                <input min="0" name="inventoryQuantity" placeholder="250" required step="0.001" type="number" />
              </label>
              <label>
                Inventory unit
                <select name="inventoryUnit" defaultValue="GRAM">
                  <option value="GRAM">g</option>
                  <option value="KILOGRAM">kg</option>
                  <option value="MILLILITER">mL</option>
                  <option value="LITER">L</option>
                  <option value="ITEM">item</option>
                </select>
              </label>
              <label>
                Rate amount
                <input min="0" name="rateAmount" placeholder="420" required step="0.001" type="number" />
              </label>
              <label>
                Rate unit
                <select name="rateUnit" defaultValue="KILOGRAM">
                  <option value="GRAM">per g</option>
                  <option value="KILOGRAM">per kg</option>
                  <option value="MILLILITER">per mL</option>
                  <option value="LITER">per L</option>
                  <option value="ITEM">per item</option>
                </select>
              </label>
            </div>

            <label>
              Description
              <textarea name="description" placeholder="Optional product notes, formulation context, or packaging detail." rows={4} />
            </label>

            <p className="helper-copy">
              Internal storage uses base units: weight in g, volume in mL, and count in items. Admin inputs are
              converted before saving.
            </p>

            <button className="button button-primary" type="submit">
              Create product
            </button>
          </form>
        </article>

        <article className="panel">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Inventory overview</p>
              <h2>Current products</h2>
            </div>
            <Link className="button button-secondary" href="/admin/orders">
              Review orders
            </Link>
          </div>

          <div className="card-list">
            {products.map((product) => (
              <div className="inventory-card" key={product.id}>
                <div>
                  <h3>{product.name}</h3>
                  <p className="muted">
                    {product.sku} {product.category ? `• ${product.category}` : ""}
                  </p>
                  <p className="muted">
                    Base unit: {unitLabels[baseUnits[product.dimension]]} • Stored stock:{" "}
                    {formatDecimal(product.inventoryBaseQuantity.toString(), 3)} {unitLabels[baseUnits[product.dimension]]}
                  </p>
                  <p className="muted">
                    Stored rate: {formatInr(product.pricePerBaseUnit.toString())} / {unitLabels[baseUnits[product.dimension]]}
                  </p>
                  <div className="unit-chip-row">
                    {unitsByDimension[product.dimension].map((unit) => {
                      const unitRate =
                        Number(product.pricePerBaseUnit.toString()) *
                        (unit === "KILOGRAM" || unit === "LITER" ? 1000 : 1);

                      return (
                        <span className="unit-chip" key={unit}>
                          {unitLabels[unit]}: {formatInr(unitRate.toFixed(2))}
                        </span>
                      );
                    })}
                  </div>
                </div>

                <div className="inventory-card-actions">
                  <span className="badge badge-neutral">
                    {dimensionLabels[product.dimension]} • {product._count.orderLines} order lines
                  </span>
                  <div className="inline-actions">
                    <Link className="button button-secondary" href={`/admin/products/${product.id}`}>
                      Edit
                    </Link>
                    <form action={deleteProductAction}>
                      <input name="productId" type="hidden" value={product.id} />
                      <button className="button button-danger" type="submit">
                        Delete
                      </button>
                    </form>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </article>
      </section>
    </main>
  );
}
