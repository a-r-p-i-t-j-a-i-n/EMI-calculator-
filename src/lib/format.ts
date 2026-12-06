const rupees = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

/** ₹12,34,567 (Indian digit grouping, rounded to the nearest rupee). */
export function formatRupees(value: number): string {
  return rupees.format(value);
}

const compact = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });

/** 250000 → "2.5 lakh", 12000000 → "1.2 crore". Returns null below one lakh. */
export function toLakhCrore(value: number): string | null {
  if (value >= 1e7) return `${compact.format(value / 1e7)} crore`;
  if (value >= 1e5) return `${compact.format(value / 1e5)} lakh`;
  return null;
}

/** 30 → "2 yrs 6 mos", 12 → "1 yr", 5 → "5 mos". */
export function describeMonths(months: number): string {
  const years = Math.floor(months / 12);
  const rest = months % 12;
  const parts: string[] = [];
  if (years) parts.push(`${years} ${years === 1 ? 'yr' : 'yrs'}`);
  if (rest) parts.push(`${rest} ${rest === 1 ? 'mo' : 'mos'}`);
  return parts.join(' ');
}
