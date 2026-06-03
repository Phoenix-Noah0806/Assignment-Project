export function formatInr(value: number | string) {
  const numericValue = typeof value === "number" ? value : Number(value);

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(numericValue);
}

export function formatDecimal(value: number | string, fractionDigits = 3) {
  const numericValue = typeof value === "number" ? value : Number(value);

  return new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: fractionDigits,
  }).format(numericValue);
}
