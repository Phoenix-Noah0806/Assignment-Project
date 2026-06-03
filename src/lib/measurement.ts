export const DIMENSIONS = ["WEIGHT", "VOLUME", "COUNT"] as const;
export const UNITS = ["GRAM", "KILOGRAM", "MILLILITER", "LITER", "ITEM"] as const;

export type DimensionValue = (typeof DIMENSIONS)[number];
export type UnitValue = (typeof UNITS)[number];

export const dimensionLabels: Record<DimensionValue, string> = {
  WEIGHT: "Weight",
  VOLUME: "Volume",
  COUNT: "Count",
};

export const unitLabels: Record<UnitValue, string> = {
  GRAM: "g",
  KILOGRAM: "kg",
  MILLILITER: "mL",
  LITER: "L",
  ITEM: "item",
};

export const baseUnits: Record<DimensionValue, UnitValue> = {
  WEIGHT: "GRAM",
  VOLUME: "MILLILITER",
  COUNT: "ITEM",
};

export const unitsByDimension: Record<DimensionValue, UnitValue[]> = {
  WEIGHT: ["GRAM", "KILOGRAM"],
  VOLUME: ["MILLILITER", "LITER"],
  COUNT: ["ITEM"],
};

export const unitFactorsToBase: Record<UnitValue, number> = {
  GRAM: 1,
  KILOGRAM: 1000,
  MILLILITER: 1,
  LITER: 1000,
  ITEM: 1,
};

export function supportsUnit(dimension: DimensionValue, unit: UnitValue) {
  return unitsByDimension[dimension].includes(unit);
}

export function toBaseUnits(dimension: DimensionValue, unit: UnitValue, quantity: number) {
  if (!supportsUnit(dimension, unit)) {
    throw new Error(`Unit ${unit} is incompatible with ${dimension}`);
  }

  return quantity * unitFactorsToBase[unit];
}

export function fromBaseUnits(dimension: DimensionValue, unit: UnitValue, baseQuantity: number) {
  if (!supportsUnit(dimension, unit)) {
    throw new Error(`Unit ${unit} is incompatible with ${dimension}`);
  }

  return baseQuantity / unitFactorsToBase[unit];
}

export function unitPriceForDisplay(pricePerBaseUnit: number, dimension: DimensionValue, unit: UnitValue) {
  if (!supportsUnit(dimension, unit)) {
    throw new Error(`Unit ${unit} is incompatible with ${dimension}`);
  }

  return pricePerBaseUnit * unitFactorsToBase[unit];
}
