import { useId, useState } from 'react';
import { calculateEmi, yearlySchedule } from '../lib/emi';
import { describeMonths, formatRupees, toLakhCrore } from '../lib/format';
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

const DEFAULT_VALUES: Record<Field, string> = { amount: '500000', rate: '8.5', tenure: '5' };
const NOT_TOUCHED: Record<Field, boolean> = { amount: false, rate: false, tenure: false };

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

  // Calculate only when every input is valid; never show a stale or partial result.
  // This is cheap (at most 360 loop iterations), so it simply runs on each render.
  const { amount, rate, tenure } = checks;
  const result =
    amount.ok && rate.ok && tenure.ok
      ? {
          principal: amount.value,
          ...calculateEmi(amount.value, rate.value, tenure.value),
          schedule: yearlySchedule(amount.value, rate.value, tenure.value),
        }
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
  const markTouched = (field: Field) => () => setTouched((prev) => ({ ...prev, [field]: true }));

  function changeUnit(next: TenureUnit) {
    setValues((prev) => ({ ...prev, tenure: convertTenure(prev.tenure, unit, next) }));
    setUnit(next);
  }

  const invalidFields = (Object.keys(checks) as Field[]).filter((field) => !checks[field].ok);

  return (
    <div className="emi">
      {/* No submit button: results update live as the user types. */}
      <form className="emi__form" aria-labelledby={`${uid}-form-title`}>
        <h2 id={`${uid}-form-title`} className="emi__heading">
          Loan details
        </h2>

        <NumberField
          id={`${uid}-amount`}
          label="Loan amount"
          prefix="₹"
          value={values.amount}
          onChange={update('amount')}
          onBlur={markTouched('amount')}
          error={errorFor('amount')}
          hint={
            amount.ok
              ? [formatRupees(amount.value), toLakhCrore(amount.value)].filter(Boolean).join(' · ')
              : `${formatRupees(LIMITS.amount.min)} to ${formatRupees(LIMITS.amount.max)}`
          }
        />

        <NumberField
          id={`${uid}-rate`}
          label="Interest rate"
          suffix={<span className="field__affix" aria-hidden="true">% p.a.</span>}
          value={values.rate}
          onChange={update('rate')}
          onBlur={markTouched('rate')}
          error={errorFor('rate')}
          hint={`Yearly rate, ${LIMITS.rate.min}% to ${LIMITS.rate.max}%`}
        />

        <NumberField
          id={`${uid}-tenure`}
          label="Loan tenure"
          value={values.tenure}
          onChange={update('tenure')}
          onBlur={markTouched('tenure')}
          error={errorFor('tenure')}
          hint={
            tenure.ok
              ? unit === 'years'
                ? `${tenure.value} ${tenure.value === 1 ? 'month' : 'months'}`
                : describeMonths(tenure.value)
              : 'Up to 30 years'
          }
          suffix={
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
                  <span>{option === 'years' ? 'Years' : 'Months'}</span>
                </label>
              ))}
            </div>
          }
        />
      </form>

      <section className="emi__results" aria-labelledby={`${uid}-results-title`}>
        <h2 id={`${uid}-results-title`} className="emi__heading">
          Your EMI
        </h2>

        {result ? (
          <>
            <div aria-live="polite">
              <p className="emi__label">Monthly EMI</p>
              <p className="emi__amount" data-testid="emi">
                {formatRupees(result.emi)}
              </p>

              <dl className="emi__stats">
                <div>
                  <dt>Principal amount</dt>
                  <dd>{formatRupees(result.principal)}</dd>
                </div>
                <div>
                  <dt>Total interest</dt>
                  <dd data-testid="total-interest">{formatRupees(result.totalInterest)}</dd>
                </div>
                <div className="emi__stats-total">
                  <dt>Total amount payable</dt>
                  <dd data-testid="total-payment">{formatRupees(result.totalPayment)}</dd>
                </div>
              </dl>
            </div>

            <SplitBar principal={result.principal} interest={result.totalInterest} />

            <details className="schedule">
              <summary>Year-by-year breakdown</summary>
              <div className="schedule__scroll">
                <table>
                  <thead>
                    <tr>
                      <th scope="col">Year</th>
                      <th scope="col">Principal</th>
                      <th scope="col">Interest</th>
                      <th scope="col">Balance</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.schedule.map((row) => (
                      <tr key={row.year}>
                        <th scope="row">{row.year}</th>
                        <td>{formatRupees(row.principalPaid)}</td>
                        <td>{formatRupees(row.interestPaid)}</td>
                        <td>{formatRupees(row.closingBalance)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          </>
        ) : (
          <p className="emi__empty" role="status">
            Check the {listFields(invalidFields.map((field) => FIELD_LABELS[field]))} to see your EMI.
          </p>
        )}
      </section>
    </div>
  );
}

function SplitBar({ principal, interest }: { principal: number; interest: number }) {
  const principalShare = Math.round((principal / (principal + interest)) * 100);
  const interestShare = 100 - principalShare;

  return (
    <div className="split">
      <div
        className="split__bar"
        role="img"
        aria-label={`Principal is ${principalShare}% and interest is ${interestShare}% of the total amount payable`}
      >
        <span className="split__principal" style={{ width: `${principalShare}%` }} />
        <span className="split__interest" style={{ width: `${interestShare}%` }} />
      </div>
      <ul className="split__legend" aria-hidden="true">
        <li>
          <span className="split__dot split__dot--principal" /> Principal {principalShare}%
        </li>
        <li>
          <span className="split__dot split__dot--interest" /> Interest {interestShare}%
        </li>
      </ul>
    </div>
  );
}

/** ["a"] → "a", ["a", "b"] → "a and b", ["a", "b", "c"] → "a, b and c" */
function listFields(items: string[]): string {
  return items.length <= 1 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`;
}
