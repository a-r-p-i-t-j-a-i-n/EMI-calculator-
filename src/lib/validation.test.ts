import { describe, expect, it } from 'vitest';
import { convertTenure, parseNumber, validateAmount, validateRate, validateTenure } from './validation';
import { formatIndianNumber, formatRupees, toLakhCrore } from './format';

const error = (message: string | RegExp) => ({ ok: false, error: expect.stringMatching(message) });

describe('parseNumber', () => {
  it.each([
    ['500000', 500000],
    ['5,00,000', 500000],
    ['500,000', 500000],
    [' 8.5 ', 8.5],
    ['.5', 0.5],
    ['5.', 5],
  ])('parses %j', (raw, expected) => {
    expect(parseNumber(raw)).toBe(expected);
  });

  it.each(['', 'abc', '1e5', '0x10', '-5', '+5', '1.2.3', '12abc', 'Infinity'])('rejects %j', (raw) => {
    expect(parseNumber(raw)).toBeNull();
  });
});

describe('validateAmount', () => {
  it('accepts amounts within range, with separators', () => {
    expect(validateAmount('5,00,000')).toEqual({ ok: true, value: 500000 });
    expect(validateAmount('1000')).toEqual({ ok: true, value: 1000 });
    expect(validateAmount('100000000')).toEqual({ ok: true, value: 100000000 });
  });

  it('explains what is wrong', () => {
    expect(validateAmount('')).toEqual(error(/enter the loan amount/i));
    expect(validateAmount('   ')).toEqual(error(/enter the loan amount/i));
    expect(validateAmount('-5000')).toEqual(error(/can't be negative/i));
    expect(validateAmount('five lakh')).toEqual(error(/numbers only/i));
    expect(validateAmount('999')).toEqual(error(/minimum.*1,000/i));
    expect(validateAmount('100000001')).toEqual(error(/maximum.*10,00,00,000/i));
    expect(validateAmount('5000.555')).toEqual(error(/2 decimal places/i));
  });
});

describe('validateRate', () => {
  it('accepts 0% up to 50%', () => {
    expect(validateRate('0')).toEqual({ ok: true, value: 0 });
    expect(validateRate('8.25')).toEqual({ ok: true, value: 8.25 });
    expect(validateRate('50')).toEqual({ ok: true, value: 50 });
  });

  it('rejects missing, negative, non-numeric and excessive rates', () => {
    expect(validateRate('')).toEqual(error(/enter the interest rate/i));
    expect(validateRate('-1')).toEqual(error(/can't be negative/i));
    expect(validateRate('8%')).toEqual(error(/numbers only/i));
    expect(validateRate('50.01')).toEqual(error(/more than 50%/i));
  });
});

describe('validateTenure', () => {
  it('returns whole months for either unit', () => {
    expect(validateTenure('5', 'years')).toEqual({ ok: true, value: 60 });
    expect(validateTenure('2.5', 'years')).toEqual({ ok: true, value: 30 });
    expect(validateTenure('18', 'months')).toEqual({ ok: true, value: 18 });
  });

  it('enforces 1 month to 30 years', () => {
    expect(validateTenure('30', 'years')).toEqual({ ok: true, value: 360 });
    expect(validateTenure('360', 'months')).toEqual({ ok: true, value: 360 });
    expect(validateTenure('30.5', 'years')).toEqual(error(/maximum tenure is 30 years/i));
    expect(validateTenure('361', 'months')).toEqual(error(/maximum tenure is 360 months/i));
    expect(validateTenure('0', 'months')).toEqual(error(/at least 1 month/i));
    expect(validateTenure('0.01', 'years')).toEqual(error(/at least 1 month/i));
  });

  it('requires whole months in month mode', () => {
    expect(validateTenure('12.5', 'months')).toEqual(error(/whole number of months/i));
  });
});

describe('convertTenure', () => {
  it('converts between years and months', () => {
    expect(convertTenure('5', 'years', 'months')).toBe('60');
    expect(convertTenure('18', 'months', 'years')).toBe('1.5');
    expect(convertTenure('7', 'months', 'years')).toBe('0.58');
  });

  it('round-trips every valid month count without drift', () => {
    for (let months = 1; months <= 360; months++) {
      const years = convertTenure(String(months), 'months', 'years');
      expect(validateTenure(years, 'years')).toEqual({ ok: true, value: months });
    }
  });

  it('leaves unparseable text alone', () => {
    expect(convertTenure('abc', 'years', 'months')).toBe('abc');
  });
});

describe('formatting', () => {
  it('uses Indian digit grouping and rounds to the rupee', () => {
    expect(formatRupees(1234567.6)).toBe('₹12,34,568');
  });

  it('describes amounts in lakh and crore', () => {
    expect(toLakhCrore(50_000)).toBeNull();
    expect(toLakhCrore(2_50_000)).toBe('2.5 Lakh');
    expect(toLakhCrore(1_20_00_000)).toBe('1.2 Crore');
  });

  it('groups plain numbers the Indian way', () => {
    expect(formatIndianNumber(500000)).toBe('5,00,000');
    expect(formatIndianNumber(1200)).toBe('1,200');
    expect(formatIndianNumber(5000.5)).toBe('5,000.5');
  });

});
