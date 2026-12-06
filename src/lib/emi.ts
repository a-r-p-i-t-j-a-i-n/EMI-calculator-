/**
 * Loan EMI maths. Pure functions, no React, so they are easy to test and reuse.
 *
 * EMI = P Ã— r Ã— (1 + r)^n / ((1 + r)^n âˆ’ 1)
 *   P = principal, r = monthly interest rate (annual % / 12 / 100), n = months
 *
 * Dividing the top and bottom by (1 + r)^n gives the equivalent form
 *   EMI = P Ã— r / (1 âˆ’ (1 + r)^âˆ’n)
 * which we evaluate with log1p/expm1 so very small rates don't lose precision.
 */

export interface EmiResult {
  /** Monthly instalment, unrounded. */
  emi: number;
  /** Total interest paid over the life of the loan. */
  totalInterest: number;
  /** Principal + total interest. */
  totalPayment: number;
}

function assertInputs(principal: number, annualRatePercent: number, months: number): void {
  if (!Number.isFinite(principal) || principal <= 0) {
    throw new RangeError('Principal must be a positive number.');
  }
  if (!Number.isFinite(annualRatePercent) || annualRatePercent < 0) {
    throw new RangeError('Interest rate must be zero or more.');
  }
  if (!Number.isInteger(months) || months < 1) {
    throw new RangeError('Tenure must be a whole number of months, at least 1.');
  }
}

export function monthlyRate(annualRatePercent: number): number {
  return annualRatePercent / 12 / 100;
}

export function calculateEmi(
  principal: number,
  annualRatePercent: number,
  months: number,
): EmiResult {
  assertInputs(principal, annualRatePercent, months);

  const r = monthlyRate(annualRatePercent);
  // At 0% the formula is 0/0; the loan is simply split into equal parts.
  const emi = r === 0 ? principal / months : (principal * r) / -Math.expm1(-months * Math.log1p(r));

  const totalPayment = emi * months;
  return { emi, totalPayment, totalInterest: totalPayment - principal };
}
