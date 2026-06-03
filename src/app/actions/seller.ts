"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { requireUser } from "@/lib/auth";
import { decimal, pricePerUnitDecimal, toBaseDecimal } from "@/lib/decimal-utils";
import { prisma } from "@/lib/db";
import { type UnitValue, UNITS, unitsByDimension } from "@/lib/measurement";

const lineSchema = z.object({
  productId: z.string().min(1),
  quantity: z.number().positive(),
  unit: z.enum(UNITS),
});

const payloadSchema = z.object({
  type: z.enum(["QUOTATION", "ORDER"]),
  notes: z.string().trim().max(500).optional(),
  lines: z.array(lineSchema).min(1),
});

export async function createDocumentAction(formData: FormData) {
  const user = await requireUser("SELLER");
  const payloadText = formData.get("cartPayload");

  if (typeof payloadText !== "string") {
    redirect("/seller?error=Missing cart payload.");
  }

  let rawPayload: unknown;

  try {
    rawPayload = JSON.parse(payloadText);
  } catch {
    redirect("/seller?error=The submitted cart payload was invalid.");
  }

  const payload = payloadSchema.safeParse(rawPayload);

  if (!payload.success) {
    redirect("/seller?error=Please add at least one valid line item.");
  }

  const productIds = payload.data.lines.map((line) => line.productId);
  const products = await prisma.product.findMany({
    where: { id: { in: productIds } },
    include: {
      unitOptions: true,
    },
  });

  const productMap = new Map(products.map((product) => [product.id, product]));

  const lines = payload.data.lines.map((line) => {
    const product = productMap.get(line.productId);

    if (!product) {
      throw new Error("A selected product no longer exists.");
    }

    if (!unitsByDimension[product.dimension].includes(line.unit as UnitValue)) {
      throw new Error("The submitted unit is incompatible with the chosen product.");
    }

    const enteredQuantity = decimal(line.quantity).toFixed(6);
    const baseQuantity = toBaseDecimal(product.dimension, line.unit as UnitValue, line.quantity).toFixed(6);
    const unitPriceAtOrder = pricePerUnitDecimal(product.dimension, line.unit as UnitValue, product.pricePerBaseUnit).toFixed(6);
    const lineTotal = decimal(unitPriceAtOrder).mul(line.quantity).toFixed(6);

    return {
      productId: product.id,
      enteredUnit: line.unit,
      enteredQuantity,
      baseQuantity,
      unitPriceAtOrder,
      lineTotal,
    };
  });

  const totalAmount = lines.reduce((sum, line) => sum.add(line.lineTotal), decimal(0)).toFixed(6);

  await prisma.document.create({
    data: {
      type: payload.data.type,
      notes: payload.data.notes || null,
      createdById: user.id,
      totalAmount,
      lines: {
        create: lines,
      },
    },
  });

  revalidatePath("/seller");
  revalidatePath("/admin/orders");
  redirect(`/seller?message=${encodeURIComponent(`${payload.data.type} submitted successfully.`)}`);
}
