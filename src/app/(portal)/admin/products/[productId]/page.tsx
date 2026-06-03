import Link from "next/link";
import { notFound } from "next/navigation";

import { updateProductAction } from "@/app/actions/admin";
import { requireUser } from "@/lib/auth";
import { formatDecimal, formatInr } from "@/lib/currency";
import { prisma } from "@/lib/db";
import { baseUnits, unitLabels, unitsByDimension } from "@/lib/measurement";
import { getProductFormDefaults } from "@/lib/product-form";

type ProductPageProps = {
  params: Promise<{ productId: string }>;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

export default async function ProductDetailPage({ params, searchParams }: ProductPageProps) {
  await requireUser("ADMIN");
  const { productId } = await params;
  const query = (await searchParams) ?? {};
  const message = typeof query.message === "string" ? query.message : undefined;
  const error = typeof query.error === "string" ? query.error : undefined;

  const product = await prisma.product.findUnique({
    where: { id: productId },
    include: {
      _count: {
        select: { orderLines: true },
      },
    },
  });

  if (!product) {
    notFound();
  }

  const defaults = getProductFormDefaults(
    product.dimension,
    product.inventoryBaseQuantity.toString(),
    product.pricePerBaseUnit.toString(),
  );

  return (
    <main className="content-grid">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Product maintenance</p>
          <h2>{product.name}</h2>
          <p className="muted">
            {product.sku} • Stored in {unitLabels[baseUnits[product.dimension]]}
          </p>
        </div>
        <Link className="button button-secondary" href="/admin">
          Back to products
        </Link>
      </div>

      {message ? <p className="flash flash-success">{message}</p> : null}
      {error ? <p className="flash flash-error">{error}</p> : null}

      <section className="admin-grid">
        <article className="panel form-panel">
          <form action={updateProductAction} className="stack-form">
            <input name="productId" type="hidden" value={product.id} />

            <div className="field-grid">
              <label>
                Product name
                <input defaultValue={product.name} name="name" required />
              </label>
              <label>
                SKU
                <input defaultValue={product.sku} name="sku" required />
              </label>
              <label>
                Category
                <input defaultValue={product.category ?? ""} name="category" />
              </label>
              <label>
                Dimension
                <select defaultValue={product.dimension} name="dimension">
                  <option value="WEIGHT">Weight</option>
                  <option value="VOLUME">Volume</option>
                  <option value="COUNT">Count</option>
                </select>
              </label>
              <label>
                Inventory quantity
                <input defaultValue={defaults.inventoryQuantity} min="0" name="inventoryQuantity" required step="0.001" type="number" />
              </label>
              <label>
                Inventory unit
                <select defaultValue={defaults.inventoryUnit} name="inventoryUnit">
                  <option value="GRAM">g</option>
                  <option value="KILOGRAM">kg</option>
                  <option value="MILLILITER">mL</option>
                  <option value="LITER">L</option>
                  <option value="ITEM">item</option>
                </select>
              </label>
              <label>
                Rate amount
                <input defaultValue={defaults.rateAmount} min="0" name="rateAmount" required step="0.001" type="number" />
              </label>
              <label>
                Rate unit
                <select defaultValue={defaults.rateUnit} name="rateUnit">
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
              <textarea defaultValue={product.description ?? ""} name="description" rows={5} />
            </label>

            <button className="button button-primary" type="submit">
              Save changes
            </button>
          </form>
        </article>

        <article className="panel">
          <h3>Stored values and conversion preview</h3>
          <div className="detail-list">
            <div>
              <span>Stored stock</span>
              <strong>
                {formatDecimal(product.inventoryBaseQuantity.toString(), 3)} {unitLabels[baseUnits[product.dimension]]}
              </strong>
            </div>
            <div>
              <span>Stored rate</span>
              <strong>
                {formatInr(product.pricePerBaseUnit.toString())} / {unitLabels[baseUnits[product.dimension]]}
              </strong>
            </div>
            <div>
              <span>Documents referencing this product</span>
              <strong>{product._count.orderLines}</strong>
            </div>
          </div>

          <div className="unit-chip-row">
            {unitsByDimension[product.dimension].map((unit) => {
              const multiplier = unit === "KILOGRAM" || unit === "LITER" ? 1000 : 1;
              return (
                <span className="unit-chip" key={unit}>
                  {unitLabels[unit]} rate preview:{" "}
                  {formatInr((Number(product.pricePerBaseUnit.toString()) * multiplier).toFixed(2))}
                </span>
              );
            })}
          </div>
        </article>
      </section>
    </main>
  );
}
