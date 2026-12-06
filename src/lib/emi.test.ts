import { describe, expect, it } from 'vitest';
import { calculateEmi, yearlySchedule } from './emi';

describe('calculateEmi', () => {
  // Reference values checked against the textbook formula and published bank calculators.
  it.each([
    { principal: 100_000, rate: 12, months: 12, emi: 8884.88 },
    { principal: 10_00_000, rate: 10, months: 120, emi: 13215.07 },
    { principal: 5_00_000, rate: 8.5, months: 60, emi: 10258.27 },
  ])('₹$principal at $rate% for $months months → ₹$emi', ({ principal, rate, months, emi }) => {
    expect(calculateEmi(principal, rate, months).emi).toBeCloseTo(emi, 2);
  });

  it('derives total payment and total interest from the EMI', () => {
    const { emi, totalPayment, totalInterest } = calculateEmi(5_00_000, 8.5, 60);
    expect(totalPayment).toBeCloseTo(emi * 60, 6);
    expect(totalInterest).toBeCloseTo(totalPayment - 5_00_000, 6);
    expect(totalInterest).toBeCloseTo(115495.94, 2);
  });

  it('splits the principal equally at 0% interest instead of dividing by zero', () => {
    expect(calculateEmi(1_20_000, 0, 12)).toEqual({ emi: 10_000, totalPayment: 1_20_000, totalInterest: 0 });
  });

  it('charges one month of interest for a one-month loan', () => {
    expect(calculateEmi(10_000, 12, 1).emi).toBeCloseTo(10_100, 6);
  });

  it('stays accurate for very small rates', () => {
    // Should approach the 0% case smoothly, not blow up from floating-point cancellation.
    expect(calculateEmi(1_20_000, 1e-9, 12).emi).toBeCloseTo(10_000, 4);
  });

  it.each([
    ['zero principal', 0, 10, 12],
    ['negative principal', -1, 10, 12],
    ['negative rate', 1000, -1, 12],
    ['fractional months', 1000, 10, 12.5],
    ['zero months', 1000, 10, 0],
    ['NaN', Number.NaN, 10, 12],
  ])('rejects %s', (_label, principal, rate, months) => {
    expect(() => calculateEmi(principal, rate, months)).toThrow(RangeError);
  });
});

describe('yearlySchedule', () => {
  it('has one row per year, with a partial last year', () => {
    expect(yearlySchedule(1_00_000, 10, 60)).toHaveLength(5);
    expect(yearlySchedule(1_00_000, 10, 30)).toHaveLength(3);
  });

  it('repays the full principal, charges the full interest and ends at zero', () => {
    const principal = 25_00_000;
    const rows = yearlySchedule(principal, 9.25, 240);
    const { totalInterest } = calculateEmi(principal, 9.25, 240);

    const principalPaid = rows.reduce((sum, row) => sum + row.principalPaid, 0);
    const interestPaid = rows.reduce((sum, row) => sum + row.interestPaid, 0);

    expect(principalPaid).toBeCloseTo(principal, 4);
    expect(interestPaid).toBeCloseTo(totalInterest, 4);
    expect(rows.at(-1)?.closingBalance).toBe(0);
  });

  it('reduces the balance every year', () => {
    const balances = yearlySchedule(10_00_000, 8, 120).map((row) => row.closingBalance);
    balances.slice(1).forEach((balance, i) => expect(balance).toBeLessThan(balances[i]));
  });
});
