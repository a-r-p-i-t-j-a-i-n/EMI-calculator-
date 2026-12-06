import { useId, useState } from 'react';
import { calculateEmi } from '../lib/emi';
import { formatIndianNumber, formatRupees, toLakhCrore } from '../lib/format';
import {
  LIMITS,
  convertTenure,
  parseNumber,
  validateAmount,
  validateRate,
  validateTenure,
  type TenureUnit,
  type ValidationResult,
} from '../lib/validation';
import { NumberField } from './NumberField';
import './EmiCalculator.css';

type Field = 'amount' | 'rate' | 'tenure';

const FIELD_LABELS: Record<Field, string> = {
  amount: 'loan amount',
  rate: 'interest rate',
  tenure: 'tenure',
};

const DEFAULT_VALUES: Record<Field, string> = { amount: '', rate: '', tenure: '1' };
const NOT_TOUCHED: Record<Field, boolean> = { amount: false, rate: false, tenure: false };

const HINTS: Record<Field, string> = {
  amount: `Min ${formatRupees(LIMITS.amount.min)} • Max ₹${toLakhCrore(LIMITS.amount.max)}`,
  rate: `${LIMITS.rate.min}% – ${LIMITS.rate.max}%`,
  tenure: `1 month – ${LIMITS.tenureMonths.max / 12} years`,
};

const UNIT_LABELS: Record<TenureUnit, string> = { years: 'Years', months: 'Months' };

export function EmiCalculator() {
  const uid = useId();
  const [values, setValues] = useState(DEFAULT_VALUES);
  const [unit, setUnit] = useState<TenureUnit>('years');
  const [touched, setTouched] = useState(NOT_TOUCHED);

  const checks: Record<Field, ValidationResult> = {
    amount: validateAmount(values.amount),
    rate: validateRate(values.rate),
    tenure: validateTenure(values.tenure, unit),
  };

  // Calculate only when every input is valid; otherwise show zeros, never a stale result.
  const { amount, rate, tenure } = checks;
  const result =
    amount.ok && rate.ok && tenure.ok
      ? { principal: amount.value, ...calculateEmi(amount.value, rate.value, tenure.value) }
      : null;

  // Range errors wait until the user leaves the field, so "5" isn't flagged as too small
  // while they are still typing "500000". Text that can never be a number is flagged at once.
  function errorFor(field: Field): string | undefined {
    const check = checks[field];
    if (check.ok) return undefined;
    const raw = values[field].trim();
    const malformed = raw !== '' && parseNumber(raw) === null;
    return touched[field] || malformed ? check.error : undefined;
  }

  const update = (field: Field) => (value: string) => setValues((prev) => ({ ...prev, [field]: value }));

  const leave = (field: Field) => () => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    // Show long amounts with Indian grouping ("5,00,000") once the user is done typing.
    if (field === 'amount') {
      setValues((prev) => {
        const check = validateAmount(prev.amount);
        return check.ok ? { ...prev, amount: formatIndianNumber(check.value) } : prev;
      });
    }
  };

  function changeUnit(next: TenureUnit) {
    setValues((prev) => ({ ...prev, tenure: convertTenure(prev.tenure, unit, next) }));
    setUnit(next);
  }

  const invalidFields = (Object.keys(checks) as Field[]).filter((field) => !checks[field].ok);

  return (
    <div className="emi">
      {/* No submit button: results update live as the user types. */}
      <form className="emi__panel emi__panel--form" aria-labelledby={`${uid}-form-title`}>
        <h2 id={`${uid}-form-title`} className="emi__title">
          Loan Details
        </h2>

        <NumberField
          id={`${uid}-amount`}
          label="Loan Amount (₹)"
          prefix="₹"
          placeholder="Enter amount"
          hint={HINTS.amount}
          value={values.amount}
          onChange={update('amount')}
          onBlur={leave('amount')}
          error={errorFor('amount')}
        />

        <NumberField
          id={`${uid}-rate`}
          label="Annual Interest Rate (%)"
          placeholder="Enter rate"
          hint={HINTS.rate}
          value={values.rate}
          onChange={update('rate')}
          onBlur={leave('rate')}
          error={errorFor('rate')}
        />

        <NumberField
          id={`${uid}-tenure`}
          label="Loan Tenure"
          placeholder={unit === 'years' ? 'Enter years' : 'Enter months'}
          hint={HINTS.tenure}
          value={values.tenure}
          onChange={update('tenure')}
          onBlur={leave('tenure')}
          error={errorFor('tenure')}
          suffix={
            <span className="field__badge" aria-hidden="true">
              {UNIT_LABELS[unit]}
            </span>
          }
          headerExtra={
            <div className="unit-toggle" role="radiogroup" aria-label="Tenure unit">
              {(['years', 'months'] as const).map((option) => (
                <label key={option} className="unit-toggle__option">
                  <input
                    type="radio"
                    name={`${uid}-tenure-unit`}
                    value={option}
                    checked={unit === option}
                    onChange={() => changeUnit(option)}
                  />
                  <span>{UNIT_LABELS[option]}</span>
                </label>
              ))}
            </div>
          }
        />
      </form>

      <section className="emi__panel emi__panel--result" aria-labelledby={`${uid}-result-title`}>
        <h2 id={`${uid}-result-title`} className="emi__title">
          Your EMI
        </h2>

        <p className="emi__amount" data-testid="emi">
          {formatRupees(result?.emi ?? 0)}
        </p>
        <p className="emi__amount-label">Monthly EMI</p>
        <p className="emi__sr-only" role="status">
          {result
            ? `Monthly EMI is ${formatRupees(result.emi)}.`
            : `Check the ${listFields(invalidFields.map((field) => FIELD_LABELS[field]))} to see your EMI.`}
        </p>

        <dl className="stats">
          <div className="stats__item">
            <dt>Principal Amount</dt>
            <dd>{formatRupees(result?.principal ?? 0)}</dd>
          </div>
          <div className="stats__item">
            <dt>Total Interest</dt>
            <dd data-testid="total-interest">{formatRupees(result?.totalInterest ?? 0)}</dd>
          </div>
          <div className="stats__item">
            <dt>Total Amount Payable</dt>
            <dd data-testid="total-payment">{formatRupees(result?.totalPayment ?? 0)}</dd>
          </div>
        </dl>

        <Breakdown principal={result?.principal ?? 0} interest={result?.totalInterest ?? 0} />

        <p className="emi__note">
          <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
            <circle cx="10" cy="10" r="10" fill="currentColor" />
            <path d="M10 9v5" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
            <circle cx="10" cy="5.8" r="1.2" fill="#fff" />
          </svg>
          Results are estimates. Actual EMI may vary based on lender terms.
        </p>
      </section>
    </div>
  );
}

const RADIUS = 52;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** Donut chart and legend showing how the total payable splits into principal and interest. */
function Breakdown({ principal, interest }: { principal: number; interest: number }) {
  const total = principal + interest;
  const principalPct = total > 0 ? Math.round((principal / total) * 100) : null;
  const interestPct = principalPct === null ? null : 100 - principalPct;
  const show = (pct: number | null) => (pct === null ? '—' : `${pct}%`);

  return (
    <div className="breakdown">
      <svg
        className="donut"
        viewBox="0 0 120 120"
        role="img"
        aria-label={
          principalPct === null
            ? 'No breakdown yet'
            : `Principal ${principalPct}% and interest ${interestPct}% of the total amount payable`
        }
      >
        <circle className={principalPct === null ? 'donut__track' : 'donut__interest'} cx="60" cy="60" r={RADIUS} />
        {principalPct !== null && (
          <circle
            className="donut__principal"
            cx="60"
            cy="60"
            r={RADIUS}
            strokeDasharray={`${(principal / total) * CIRCUMFERENCE} ${CIRCUMFERENCE}`}
            transform="rotate(-90 60 60)"
          />
        )}
        <text className="donut__label" x="60" y="60" textAnchor="middle" dominantBaseline="central">
          {show(principalPct)}
        </text>
      </svg>

      <ul className="legend">
        <li>
          <span className="legend__dot legend__dot--principal" aria-hidden="true" />
          Principal
          <span className="legend__value">{show(principalPct)}</span>
        </li>
        <li>
          <span className="legend__dot legend__dot--interest" aria-hidden="true" />
          Interest
          <span className="legend__value">{show(interestPct)}</span>
        </li>
      </ul>
    </div>
  );
}

/** ["a"] → "a", ["a", "b"] → "a and b", ["a", "b", "c"] → "a, b and c" */
function listFields(items: string[]): string {
  return items.length <= 1 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`;
}
