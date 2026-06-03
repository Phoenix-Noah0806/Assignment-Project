import { fromBaseDecimal, pricePerUnitDecimal } from "@/lib/decimal-utils";
import { baseUnits, type DimensionValue } from "@/lib/measurement";

export function getProductFormDefaults(
  dimension: DimensionValue,
  inventoryBaseQuantity: string,
  pricePerBaseUnit: string,
) {
  const baseUnit = baseUnits[dimension];

  return {
    inventoryUnit: baseUnit,
    inventoryQuantity: fromBaseDecimal(dimension, baseUnit, inventoryBaseQuantity).toString(),
    rateUnit: baseUnit,
    rateAmount: pricePerUnitDecimal(dimension, baseUnit, pricePerBaseUnit).toString(),
  };
}
