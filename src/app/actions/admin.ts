"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { requireUser } from "@/lib/auth";
import { decimal, toBaseDecimal } from "@/lib/decimal-utils";
import { prisma } from "@/lib/db";
import { DIMENSIONS, type DimensionValue, UNITS, type UnitValue, unitsByDimension } from "@/lib/measurement";

const productSchema = z.object({
  name: z.string().trim().min(2),
  sku: z.string().trim().min(3),
  category: z.string().trim().optional(),
  description: z.string().trim().optional(),
  dimension: z.enum(DIMENSIONS),
  inventoryQuantity: z.string().trim().min(1),
  inventoryUnit: z.enum(UNITS),
  rateAmount: z.string().trim().min(1),
  rateUnit: z.enum(UNITS),
});

type NormalizedProductData = {
  name: string;
  sku: string;
  category: string | null;
  description: string | null;
  dimension: DimensionValue;
  inventoryBaseQuantity: string;
  pricePerBaseUnit: string;
  unitOptions: Array<{ unit: UnitValue }>;
};

type NormalizedProductResult =
  | { error: string }
  | {
      data: NormalizedProductData;
    };

function normalizeProductPayload(formData: FormData): NormalizedProductResult {
  const parsed = productSchema.safeParse({
    name: formData.get("name"),
    sku: formData.get("sku"),
    category: formData.get("category"),
    description: formData.get("description"),
    dimension: formData.get("dimension"),
    inventoryQuantity: formData.get("inventoryQuantity"),
    inventoryUnit: formData.get("inventoryUnit"),
    rateAmount: formData.get("rateAmount"),
    rateUnit: formData.get("rateUnit"),
  });

  if (!parsed.success) {
    return { error: "Fill every product field with a valid value." };
  }

  const { dimension, inventoryUnit, rateUnit } = parsed.data;

  if (!unitsByDimension[dimension].includes(inventoryUnit) || !unitsByDimension[dimension].includes(rateUnit)) {
    return { error: "Inventory and pricing units must match the selected dimension." };
  }

  const inventoryBaseQuantity = toBaseDecimal(
    dimension,
    inventoryUnit,
    parsed.data.inventoryQuantity,
  ).toFixed(6);

  const pricePerBaseUnit = decimal(parsed.data.rateAmount)
    .div(toBaseDecimal(dimension, rateUnit, 1))
    .toFixed(6);

  return {
    data: {
      name: parsed.data.name,
      sku: parsed.data.sku.toUpperCase(),
      category: parsed.data.category || null,
      description: parsed.data.description || null,
      dimension,
      inventoryBaseQuantity,
      pricePerBaseUnit,
      unitOptions: unitsByDimension[dimension].map((unit) => ({ unit })),
    },
  };
}

function redirectWithMessage(path: string, message: string): never {
  redirect(`${path}?message=${encodeURIComponent(message)}`);
}

function redirectWithError(path: string, error: string): never {
  redirect(`${path}?error=${encodeURIComponent(error)}`);
}

export async function createProductAction(formData: FormData) {
  await requireUser("ADMIN");

  const normalized = normalizeProductPayload(formData);

  const productData = "data" in normalized ? normalized.data : redirectWithError("/admin", normalized.error);

  try {
    await prisma.product.create({
      data: {
        name: productData.name,
        sku: productData.sku,
        category: productData.category,
        description: productData.description,
        dimension: productData.dimension,
        inventoryBaseQuantity: productData.inventoryBaseQuantity,
        pricePerBaseUnit: productData.pricePerBaseUnit,
        unitOptions: {
          create: productData.unitOptions,
        },
      },
    });
  } catch {
    redirectWithError("/admin", "Unable to create product. SKU values must stay unique.");
  }

  revalidatePath("/admin");
  redirectWithMessage("/admin", "Product created successfully.");
}

export async function updateProductAction(formData: FormData) {
  await requireUser("ADMIN");

  const productId = z.string().min(1).safeParse(formData.get("productId"));

  if (!productId.success) {
    redirectWithError("/admin", "Missing product id.");
  }

  const normalized = normalizeProductPayload(formData);

  const productData =
    "data" in normalized
      ? normalized.data
      : redirectWithError(`/admin/products/${productId.data}`, normalized.error);

  try {
    await prisma.product.update({
      where: { id: productId.data },
      data: {
        name: productData.name,
        sku: productData.sku,
        category: productData.category,
        description: productData.description,
        dimension: productData.dimension,
        inventoryBaseQuantity: productData.inventoryBaseQuantity,
        pricePerBaseUnit: productData.pricePerBaseUnit,
        unitOptions: {
          deleteMany: {},
          create: productData.unitOptions,
        },
      },
    });
  } catch {
    redirectWithError(`/admin/products/${productId.data}`, "Unable to update the product.");
  }

  revalidatePath("/admin");
  revalidatePath(`/admin/products/${productId.data}`);
  redirectWithMessage(`/admin/products/${productId.data}`, "Product updated successfully.");
}

export async function deleteProductAction(formData: FormData) {
  await requireUser("ADMIN");

  const productId = z.string().min(1).safeParse(formData.get("productId"));

  if (!productId.success) {
    redirectWithError("/admin", "Missing product id.");
  }

  try {
    await prisma.product.delete({
      where: { id: productId.data },
    });
  } catch {
    redirectWithError("/admin", "This product is already referenced by a quotation or order.");
  }

  revalidatePath("/admin");
  redirectWithMessage("/admin", "Product deleted.");
}

export async function updateDocumentStatusAction(formData: FormData) {
  await requireUser("ADMIN");

  const parsed = z
    .object({
      documentId: z.string().min(1),
      status: z.enum(["SUBMITTED", "APPROVED", "REJECTED", "FULFILLED"]),
    })
    .safeParse({
      documentId: formData.get("documentId"),
      status: formData.get("status"),
    });

  if (!parsed.success) {
    redirectWithError("/admin/orders", "Pick a valid status.");
  }

  await prisma.document.update({
    where: { id: parsed.data.documentId },
    data: { status: parsed.data.status },
  });

  revalidatePath("/admin/orders");
  redirectWithMessage("/admin/orders", "Order status updated.");
}
