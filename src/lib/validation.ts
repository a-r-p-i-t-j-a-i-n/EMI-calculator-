import { formatRupees } from './format';

export type TenureUnit = 'years' | 'months';

export const LIMITS = {
  amount: { min: 1_000, max: 10_00_00_000 }, // ₹1,000 to ₹10 crore
  rate: { min: 0, max: 50 }, // % per year; 0% is allowed and handled
  tenureMonths: { min: 1, max: 360 }, // 1 month to 30 years
} as const;

export type ValidationResult = { ok: true; value: number } | { ok: false; error: string };

// Plain decimal numbers only: "5", "5.", "5.25", ".5". No signs, exponents or hex.
const NUMBER_PATTERN = /^(?:\d+\.?\d*|\.\d+)$/;

/** Parses user input, tolerating thousands separators and spaces ("5,00,000"). */
export function parseNumber(raw: string): number | null {
  const cleaned = raw.replace(/[,\s]/g, '');
  return NUMBER_PATTERN.test(cleaned) ? Number(cleaned) : null;
}

function parseRequired(raw: string, label: string, example: string): ValidationResult {
  const trimmed = raw.trim();
  if (trimmed === '') return { ok: false, error: `Enter the ${label}.` };
  if (trimmed.startsWith('-')) return { ok: false, error: `The ${label} can't be negative.` };

  const value = parseNumber(trimmed);
  if (value === null) return { ok: false, error: `Use numbers only, for example ${example}.` };
  return { ok: true, value };
}

export function validateAmount(raw: string): ValidationResult {
  const parsed = parseRequired(raw, 'loan amount', '500000');
  if (!parsed.ok) return parsed;

  const { min, max } = LIMITS.amount;
  if (/\.\d{3,}/.test(raw)) return { ok: false, error: 'Use at most 2 decimal places.' };
  if (parsed.value < min) return { ok: false, error: `Minimum loan amount is ${formatRupees(min)}.` };
  if (parsed.value > max) return { ok: false, error: `Maximum loan amount is ${formatRupees(max)}.` };
  return parsed;
}

export function validateRate(raw: string): ValidationResult {
  const parsed = parseRequired(raw, 'interest rate', '8.5');
  if (!parsed.ok) return parsed;

  if (parsed.value > LIMITS.rate.max) {
    return { ok: false, error: `Rate can't be more than ${LIMITS.rate.max}% a year.` };
  }
  return parsed;
}

/** Validates the tenure and returns it in whole months, whatever unit it was entered in. */
export function validateTenure(raw: string, unit: TenureUnit): ValidationResult {
  const parsed = parseRequired(raw, 'loan tenure', unit === 'years' ? '5' : '60');
  if (!parsed.ok) return parsed;

  if (unit === 'months' && !Number.isInteger(parsed.value)) {
    return { ok: false, error: 'Enter a whole number of months.' };
  }

  const exactMonths = unit === 'years' ? parsed.value * 12 : parsed.value;
  const months = Math.round(exactMonths);
  const { min, max } = LIMITS.tenureMonths;

  if (months < min) return { ok: false, error: 'Tenure must be at least 1 month.' };
  if (exactMonths > max) {
    return {
      ok: false,
      error: unit === 'years' ? `Maximum tenure is ${max / 12} years.` : `Maximum tenure is ${max} months (${max / 12} years).`,
    };
  }
  return { ok: true, value: months };
}

/** Converts the tenure text when the unit is switched, so "5" years becomes "60" months. */
export function convertTenure(raw: string, from: TenureUnit, to: TenureUnit): string {
  const value = parseNumber(raw.trim());
  if (value === null || from === to) return raw;
  return from === 'years' ? String(Math.round(value * 12)) : String(Number((value / 12).toFixed(2)));
}
