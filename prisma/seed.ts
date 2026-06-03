import { type InventoryUnit, PrismaClient } from "@prisma/client";

import { hashPassword } from "../src/lib/password";
import { baseUnits, unitsByDimension } from "../src/lib/measurement";

const prisma = new PrismaClient();

async function main() {
  await prisma.orderLine.deleteMany();
  await prisma.document.deleteMany();
  await prisma.productUnitOption.deleteMany();
  await prisma.product.deleteMany();
  await prisma.user.deleteMany();

  const [adminPassword, sellerPassword] = [hashPassword("Admin@123"), hashPassword("Seller@123")];

  const admin = await prisma.user.create({
    data: {
      name: "Aasa Admin",
      email: "admin@aasamedchem.local",
      passwordHash: adminPassword,
      role: "ADMIN",
    },
  });

  const seller = await prisma.user.create({
    data: {
      name: "Demo Seller",
      email: "seller@aasamedchem.local",
      passwordHash: sellerPassword,
      role: "SELLER",
    },
  });

  const products = [
    {
      name: "Citric Acid",
      sku: "CHEM-CA-001",
      category: "Acids",
      description: "Food-grade citric acid for compounding and lab trials.",
      dimension: "WEIGHT" as const,
      inventoryBaseQuantity: "250000.000000",
      pricePerBaseUnit: "0.42",
    },
    {
      name: "Purified Water",
      sku: "CHEM-PW-010",
      category: "Solvents",
      description: "Pharma-grade purified water.",
      dimension: "VOLUME" as const,
      inventoryBaseQuantity: "500000.000000",
      pricePerBaseUnit: "0.09",
    },
    {
      name: "Amber Bottles",
      sku: "PACK-AB-050",
      category: "Packaging",
      description: "100 mL amber bottles supplied as countable items.",
      dimension: "COUNT" as const,
      inventoryBaseQuantity: "1200.000000",
      pricePerBaseUnit: "18.50",
    },
  ];

  for (const product of products) {
    await prisma.product.create({
      data: {
        ...product,
        unitOptions: {
          create: unitsByDimension[product.dimension].map((unit) => ({ unit })),
        },
      },
    });
  }

  const seededProducts = await prisma.product.findMany({
    orderBy: { name: "asc" },
  });

  const quotationLines = seededProducts.slice(0, 2).map((product) => {
    const enteredUnit: InventoryUnit = product.dimension === "WEIGHT" ? "KILOGRAM" : "LITER";
    const enteredQuantity = product.dimension === "WEIGHT" ? "2.500000" : "3.000000";
    const unitPriceAtOrder = product.dimension === "WEIGHT" ? "420.000000" : "90.000000";
    const baseQuantity = product.dimension === "WEIGHT" ? "2500.000000" : "3000.000000";
    const lineTotal = product.dimension === "WEIGHT" ? "1050.000000" : "270.000000";

    return {
      product: {
        connect: {
          id: product.id,
        },
      },
      enteredUnit,
      enteredQuantity,
      baseQuantity,
      unitPriceAtOrder,
      lineTotal,
    };
  });

  const quotationTotal = quotationLines.reduce((sum, line) => sum + Number(line.lineTotal), 0);

  await prisma.document.create({
    data: {
      type: "QUOTATION",
      status: "SUBMITTED",
      createdById: seller.id,
      notes: "Initial seeded quotation to show admin visibility.",
      totalAmount: quotationTotal.toFixed(6),
      lines: {
        create: quotationLines,
      },
    },
  });

  console.log("Seeded users:");
  console.log(`- Admin: admin@aasamedchem.local / Admin@123 (${baseUnits.WEIGHT} base for weight)`);
  console.log(`- Seller: seller@aasamedchem.local / Seller@123`);
  console.log(`- Admin user id: ${admin.id}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
