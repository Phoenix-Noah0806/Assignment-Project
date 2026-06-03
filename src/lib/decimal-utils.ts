import { Prisma } from "@prisma/client";

import { type DimensionValue, type UnitValue, supportsUnit, unitFactorsToBase } from "@/lib/measurement";

export function decimal(value: Prisma.Decimal | string | number) {
  return new Prisma.Decimal(value);
}

export function toBaseDecimal(dimension: DimensionValue, unit: UnitValue, quantity: Prisma.Decimal | string | number) {
  if (!supportsUnit(dimension, unit)) {
    throw new Error(`Unit ${unit} is incompatible with ${dimension}`);
  }

  return decimal(quantity).mul(unitFactorsToBase[unit]);
}

export function fromBaseDecimal(dimension: DimensionValue, unit: UnitValue, baseQuantity: Prisma.Decimal | string | number) {
  if (!supportsUnit(dimension, unit)) {
    throw new Error(`Unit ${unit} is incompatible with ${dimension}`);
  }

  return decimal(baseQuantity).div(unitFactorsToBase[unit]);
}

export function pricePerUnitDecimal(
  dimension: DimensionValue,
  unit: UnitValue,
  pricePerBaseUnit: Prisma.Decimal | string | number,
) {
  if (!supportsUnit(dimension, unit)) {
    throw new Error(`Unit ${unit} is incompatible with ${dimension}`);
  }

  return decimal(pricePerBaseUnit).mul(unitFactorsToBase[unit]);
}
