import { updateDocumentStatusAction } from "@/app/actions/admin";
import { requireUser } from "@/lib/auth";
import { formatDecimal, formatInr } from "@/lib/currency";
import { prisma } from "@/lib/db";
import { baseUnits, unitLabels } from "@/lib/measurement";

type OrdersPageProps = {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

export default async function AdminOrdersPage({ searchParams }: OrdersPageProps) {
  await requireUser("ADMIN");
  const params = (await searchParams) ?? {};
  const message = typeof params.message === "string" ? params.message : undefined;
  const error = typeof params.error === "string" ? params.error : undefined;

  const documents = await prisma.document.findMany({
    include: {
      createdBy: true,
      lines: {
        include: {
          product: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <main className="content-grid">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Incoming pipeline</p>
          <h2>Quotations and orders</h2>
        </div>
      </div>

      {message ? <p className="flash flash-success">{message}</p> : null}
      {error ? <p className="flash flash-error">{error}</p> : null}

      <section className="card-list">
        {documents.map((document) => (
          <article className="panel order-card" key={document.id}>
            <div className="order-card-header">
              <div>
                <h3>
                  {document.type} • {document.id.slice(-6).toUpperCase()}
                </h3>
                <p className="muted">
                  Submitted by {document.createdBy.name} ({document.createdBy.email})
                </p>
                <p className="muted">
                  {new Intl.DateTimeFormat("en-IN", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  }).format(document.createdAt)}
                </p>
              </div>

              <form action={updateDocumentStatusAction} className="status-form">
                <input name="documentId" type="hidden" value={document.id} />
                <select defaultValue={document.status} name="status">
                  <option value="SUBMITTED">Submitted</option>
                  <option value="APPROVED">Approved</option>
                  <option value="REJECTED">Rejected</option>
                  <option value="FULFILLED">Fulfilled</option>
                </select>
                <button className="button button-secondary" type="submit">
                  Update
                </button>
              </form>
            </div>

            <div className="badge-row">
              <span className="badge badge-neutral">{document.status}</span>
              <span className="badge badge-success">Total {formatInr(document.totalAmount.toString())}</span>
            </div>

            {document.notes ? <p className="muted">{document.notes}</p> : null}

            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Entered qty</th>
                    <th>Base qty</th>
                    <th>Unit price</th>
                    <th>Line total</th>
                  </tr>
                </thead>
                <tbody>
                  {document.lines.map((line) => (
                    <tr key={line.id}>
                      <td>
                        <strong>{line.product.name}</strong>
                        <div className="table-subcopy">{line.product.sku}</div>
                      </td>
                      <td>
                        {formatDecimal(line.enteredQuantity.toString(), 3)} {unitLabels[line.enteredUnit]}
                      </td>
                      <td>
                        {formatDecimal(line.baseQuantity.toString(), 3)} {unitLabels[baseUnits[line.product.dimension]]}
                      </td>
                      <td>{formatInr(line.unitPriceAtOrder.toString())}</td>
                      <td>{formatInr(line.lineTotal.toString())}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </article>
        ))}
      </section>
    </main>
  );
}
