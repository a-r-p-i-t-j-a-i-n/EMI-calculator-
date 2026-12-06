/**
 * Loan EMI maths. Pure functions, no React, so they are easy to test and reuse.
 *
 * EMI = P × r × (1 + r)^n / ((1 + r)^n − 1)
 *   P = principal, r = monthly interest rate (annual % / 12 / 100), n = months
 *
 * Dividing the top and bottom by (1 + r)^n gives the equivalent form
 *   EMI = P × r / (1 − (1 + r)^−n)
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

export interface YearlyRow {
  year: number;
  principalPaid: number;
  interestPaid: number;
  /** Outstanding principal at the end of this year. */
  closingBalance: number;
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

/**
 * Year-by-year amortisation. Each month, interest is charged on the outstanding
 * balance and the rest of the EMI reduces the principal.
 */
export function yearlySchedule(
  principal: number,
  annualRatePercent: number,
  months: number,
): YearlyRow[] {
  const { emi } = calculateEmi(principal, annualRatePercent, months);
  const r = monthlyRate(annualRatePercent);

  const rows: YearlyRow[] = [];
  let balance = principal;

  for (let month = 1; month <= months; month++) {
    const interest = balance * r;
    // The last payment clears whatever is left, absorbing floating-point drift.
    const principalPart = month === months ? balance : emi - interest;
    balance -= principalPart;

    const yearIndex = Math.ceil(month / 12) - 1;
    rows[yearIndex] ??= { year: yearIndex + 1, principalPaid: 0, interestPaid: 0, closingBalance: 0 };
    rows[yearIndex].principalPaid += principalPart;
    rows[yearIndex].interestPaid += interest;
    rows[yearIndex].closingBalance = Math.max(balance, 0);
  }

  return rows;
}
