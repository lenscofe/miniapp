/** All money is integer santim (1 ETB = 100 santim), exactly as the API sends it. */

const formatter = new Intl.NumberFormat("en-ET", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

/** 125000 → "1,250 ETB" */
export function formatEtb(cents: number): string {
  return `${formatter.format(cents / 100)} ETB`;
}

/** 250 → "250g", 1000 → "1kg" */
export function formatGrams(grams: number): string {
  return grams >= 1000 && grams % 1000 === 0 ? `${grams / 1000}kg` : `${grams}g`;
}
