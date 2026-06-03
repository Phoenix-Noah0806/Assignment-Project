"use client";

import { useState } from "react";

import { createDocumentAction } from "@/app/actions/seller";
import { formatInr } from "@/lib/currency";
import {
  type DimensionValue,
  type UnitValue,
  dimensionLabels,
  toBaseUnits,
  unitLabels,
  unitPriceForDisplay,
} from "@/lib/measurement";

type CatalogProduct = {
  id: string;
  name: string;
  sku: string;
  category: string | null;
  description: string | null;
  dimension: DimensionValue;
  inventoryBaseQuantity: string;
  pricePerBaseUnit: string;
  unitOptions: UnitValue[];
};

type CartLine = {
  productId: string;
  quantity: number;
  unit: UnitValue;
};

type SellerCatalogProps = {
  products: CatalogProduct[];
};

export function SellerCatalog({ products }: SellerCatalogProps) {
  const [search, setSearch] = useState("");
  const [dimensionFilter, setDimensionFilter] = useState<DimensionValue | "ALL">("ALL");
  const [documentType, setDocumentType] = useState<"QUOTATION" | "ORDER">("QUOTATION");
  const [notes, setNotes] = useState("");
  const [draftQuantities, setDraftQuantities] = useState<Record<string, string>>({});
  const [draftUnits, setDraftUnits] = useState<Record<string, UnitValue>>(
    Object.fromEntries(products.map((product) => [product.id, product.unitOptions[0]])),
  );
  const [cart, setCart] = useState<Record<string, CartLine>>({});

  const filteredProducts = products.filter((product) => {
    const matchesSearch =
      !search || `${product.name} ${product.sku} ${product.category ?? ""}`.toLowerCase().includes(search.toLowerCase());
    const matchesDimension = dimensionFilter === "ALL" || product.dimension === dimensionFilter;
    return matchesSearch && matchesDimension;
  });

  const cartItems = Object.values(cart);

  const cartSummary = cartItems.reduce(
    (summary, line) => {
      const product = products.find((item) => item.id === line.productId);
      if (!product) {
        return summary;
      }

      const unitPrice = unitPriceForDisplay(Number(product.pricePerBaseUnit), product.dimension, line.unit);
      const lineTotal = unitPrice * line.quantity;
      return {
        total: summary.total + lineTotal,
        baseQuantity: summary.baseQuantity + toBaseUnits(product.dimension, line.unit, line.quantity),
      };
    },
    { total: 0, baseQuantity: 0 },
  );

  function addToCart(product: CatalogProduct) {
    const rawQuantity = draftQuantities[product.id];
    const quantity = Number(rawQuantity);

    if (!rawQuantity || Number.isNaN(quantity) || quantity <= 0) {
      return;
    }

    setCart((current) => ({
      ...current,
      [product.id]: {
        productId: product.id,
        quantity,
        unit: draftUnits[product.id] ?? product.unitOptions[0],
      },
    }));
  }

  const payload = JSON.stringify({
    type: documentType,
    notes,
    lines: cartItems.map((line) => ({
      productId: line.productId,
      quantity: line.quantity,
      unit: line.unit,
    })),
  });

  return (
    <div className="seller-layout">
      <div className="catalog-column">
        <div className="toolbar">
          <input
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by product, SKU, or category"
            value={search}
          />
          <select onChange={(event) => setDimensionFilter(event.target.value as DimensionValue | "ALL")} value={dimensionFilter}>
            <option value="ALL">All dimensions</option>
            <option value="WEIGHT">Weight</option>
            <option value="VOLUME">Volume</option>
            <option value="COUNT">Count</option>
          </select>
        </div>

        <div className="card-list">
          {filteredProducts.map((product) => {
            const chosenUnit = draftUnits[product.id] ?? product.unitOptions[0];
            const quantity = Number(draftQuantities[product.id] ?? 0);
            const unitPrice = unitPriceForDisplay(Number(product.pricePerBaseUnit), product.dimension, chosenUnit);
            const previewTotal = quantity > 0 ? unitPrice * quantity : 0;

            return (
              <article className="inventory-card" key={product.id}>
                <div>
                  <h3>{product.name}</h3>
                  <p className="muted">
                    {product.sku} {product.category ? `• ${product.category}` : ""}
                  </p>
                  <p className="muted">{product.description}</p>
                  <div className="badge-row">
                    <span className="badge badge-neutral">{dimensionLabels[product.dimension]}</span>
                    <span className="badge badge-success">
                      Base price {formatInr(product.pricePerBaseUnit)} / {unitLabels[product.dimension === "WEIGHT" ? "GRAM" : product.dimension === "VOLUME" ? "MILLILITER" : "ITEM"]}
                    </span>
                  </div>
                </div>

                <div className="field-grid compact-grid">
                  <label>
                    Quantity
                    <input
                      min="0"
                      onChange={(event) =>
                        setDraftQuantities((current) => ({
                          ...current,
                          [product.id]: event.target.value,
                        }))
                      }
                      step="0.001"
                      type="number"
                      value={draftQuantities[product.id] ?? ""}
                    />
                  </label>
                  <label>
                    Unit
                    <select
                      onChange={(event) =>
                        setDraftUnits((current) => ({
                          ...current,
                          [product.id]: event.target.value as UnitValue,
                        }))
                      }
                      value={chosenUnit}
                    >
                      {product.unitOptions.map((unit) => (
                        <option key={unit} value={unit}>
                          {unitLabels[unit]}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="inventory-card-actions">
                  <div>
                    <p className="muted">
                      Unit price: {formatInr(unitPrice.toFixed(2))} / {unitLabels[chosenUnit]}
                    </p>
                    <p className="muted">Preview total: {formatInr(previewTotal.toFixed(2))}</p>
                  </div>
                  <button className="button button-primary" onClick={() => addToCart(product)} type="button">
                    Add or update
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      <form action={createDocumentAction} className="panel order-builder">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Builder</p>
            <h3>Selected line items</h3>
          </div>
        </div>

        <label>
          Submission type
          <select onChange={(event) => setDocumentType(event.target.value as "QUOTATION" | "ORDER")} value={documentType}>
            <option value="QUOTATION">Quotation</option>
            <option value="ORDER">Order</option>
          </select>
        </label>

        <label>
          Notes
          <textarea onChange={(event) => setNotes(event.target.value)} rows={4} value={notes} />
        </label>

        <div className="card-list">
          {cartItems.length === 0 ? (
            <p className="muted">Add products from the catalog to build a quotation or order.</p>
          ) : null}

          {cartItems.map((line) => {
            const product = products.find((item) => item.id === line.productId);

            if (!product) {
              return null;
            }

            const unitPrice = unitPriceForDisplay(Number(product.pricePerBaseUnit), product.dimension, line.unit);
            const lineTotal = unitPrice * line.quantity;

            return (
              <article className="cart-line" key={line.productId}>
                <div>
                  <strong>{product.name}</strong>
                  <p className="muted">
                    {line.quantity} {unitLabels[line.unit]} • {formatInr(unitPrice.toFixed(2))} each
                  </p>
                  <p className="muted">Base quantity: {toBaseUnits(product.dimension, line.unit, line.quantity).toFixed(3)}</p>
                </div>
                <div className="inline-actions">
                  <span className="badge badge-success">{formatInr(lineTotal.toFixed(2))}</span>
                  <button
                    className="button button-secondary"
                    onClick={() =>
                      setCart((current) => {
                        const next = { ...current };
                        delete next[line.productId];
                        return next;
                      })
                    }
                    type="button"
                  >
                    Remove
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        <div className="detail-list">
          <div>
            <span>Line count</span>
            <strong>{cartItems.length}</strong>
          </div>
          <div>
            <span>Combined base quantity</span>
            <strong>{cartSummary.baseQuantity.toFixed(3)}</strong>
          </div>
          <div>
            <span>Projected total</span>
            <strong>{formatInr(cartSummary.total.toFixed(2))}</strong>
          </div>
        </div>

        <input name="cartPayload" type="hidden" value={payload} />
        <button className="button button-primary" disabled={cartItems.length === 0} type="submit">
          Submit {documentType.toLowerCase()}
        </button>
      </form>
    </div>
  );
}
