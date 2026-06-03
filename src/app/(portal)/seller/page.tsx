import { SellerCatalog } from "@/components/seller-catalog";
import { requireUser } from "@/lib/auth";
import { formatDecimal, formatInr } from "@/lib/currency";
import { prisma } from "@/lib/db";
import { baseUnits, unitLabels } from "@/lib/measurement";

type SellerPageProps = {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

export default async function SellerPage({ searchParams }: SellerPageProps) {
  const user = await requireUser("SELLER");
  const params = (await searchParams) ?? {};
  const message = typeof params.message === "string" ? params.message : undefined;
  const error = typeof params.error === "string" ? params.error : undefined;

  const [products, documents] = await Promise.all([
    prisma.product.findMany({
      include: {
        unitOptions: true,
      },
      orderBy: [{ category: "asc" }, { name: "asc" }],
    }),
    prisma.document.findMany({
      where: { createdById: user.id },
      include: {
        lines: {
          include: {
            product: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
  ]);

  const serializedProducts = products.map((product) => ({
    id: product.id,
    name: product.name,
    sku: product.sku,
    category: product.category,
    description: product.description,
    dimension: product.dimension,
    inventoryBaseQuantity: product.inventoryBaseQuantity.toString(),
    pricePerBaseUnit: product.pricePerBaseUnit.toString(),
    unitOptions: product.unitOptions.map((option) => option.unit),
  }));

  return (
    <main className="content-grid">
      {message ? <p className="flash flash-success">{message}</p> : null}
      {error ? <p className="flash flash-error">{error}</p> : null}

      <section className="panel">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Catalog and ordering</p>
            <h2>Build a quotation or order</h2>
            <p className="muted">Search products, choose a supported unit, and the system calculates totals immediately.</p>
          </div>
        </div>
        <SellerCatalog products={serializedProducts} />
      </section>

      <section className="panel">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Recent submissions</p>
            <h2>Your latest documents</h2>
          </div>
        </div>

        <div className="card-list">
          {documents.map((document) => (
            <article className="inventory-card" key={document.id}>
              <div>
                <h3>
                  {document.type} • {document.status}
                </h3>
                <p className="muted">
                  {new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(document.createdAt)}
                </p>
                <p className="muted">Total: {formatInr(document.totalAmount.toString())}</p>
                <div className="unit-chip-row">
                  {document.lines.map((line) => (
                    <span className="unit-chip" key={line.id}>
                      {line.product.name}: {formatDecimal(line.enteredQuantity.toString(), 2)} {unitLabels[line.enteredUnit]} (
                      {formatDecimal(line.baseQuantity.toString(), 2)} {unitLabels[baseUnits[line.product.dimension]]})
                    </span>
                  ))}
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
