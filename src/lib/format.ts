const rupees = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

/** ₹12,34,567 (Indian digit grouping, rounded to the nearest rupee). */
export function formatRupees(value: number): string {
  return rupees.format(value);
}

const indianNumber = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });

/** 500000 → "5,00,000". Used to tidy the amount input when the user leaves it. */
export function formatIndianNumber(value: number): string {
  return indianNumber.format(value);
}

/** 250000 → "2.5 Lakh", 12000000 → "1.2 Crore". Returns null below one lakh. */
export function toLakhCrore(value: number): string | null {
  if (value >= 1e7) return `${indianNumber.format(value / 1e7)} Crore`;
  if (value >= 1e5) return `${indianNumber.format(value / 1e5)} Lakh`;
  return null;
}
