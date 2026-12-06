# Loan EMI Calculator

A small React + TypeScript component that works out the monthly EMI and total interest for a loan, with input validation.

<img src="docs/screenshot.png" alt="EMI calculator: loan details on the left, monthly EMI and totals on the right" width="720">

## Run it

Requires Node 20 or newer.

```bash
npm install
npm run dev      # start at http://localhost:5173
npm test         # unit and component tests
npm run build    # typecheck + production build
```

## What it does

- **Inputs:** loan amount (₹), yearly interest rate (%), and tenure in years or months. Switching the unit converts the value, so 5 years becomes 60 months.
- **Outputs:** monthly EMI, principal, total interest, total amount payable, and a donut chart of the principal/interest split.
- Results update as you type. There is no Calculate button to forget.
- Responsive from 320px phones to desktop: panels stack on phones and tablets and sit side by side from 880px.

## The formula

```
EMI = P × r × (1 + r)^n / ((1 + r)^n − 1)
```

`P` is the principal, `r` the monthly rate (yearly % ÷ 12 ÷ 100) and `n` the tenure in months. Total payable is `EMI × n`; total interest is that minus `P`.

Two cases need care:

- **0% interest.** The formula becomes 0/0, so the EMI is just `P / n`.
- **Precision.** The code uses the equivalent form `P·r / (1 − (1 + r)^−n)` with `Math.log1p` and `Math.expm1`, which stays accurate for very small rates. Values stay unrounded internally and are rounded to the rupee only for display, so totals can differ by a few rupees from a bank schedule that rounds each EMI first.

## Validation

| Field | Rule |
| --- | --- |
| Loan amount | Required. ₹1,000 to ₹10 crore, at most 2 decimals. Commas are fine, and the amount is shown as `5,00,000` once you leave the field. |
| Interest rate | Required. 0% to 50% a year. |
| Tenure | Required. 1 month to 30 years. Months must be whole; years may be decimal (2.5 years = 30 months). |

How errors behave:

- Messages say what to fix, e.g. "Minimum loan amount is ₹1,000", not "Invalid input".
- Range errors wait until you leave the field, so typing `500000` doesn't flag "5" as too small on the way. Text that can never be a number (`abc`, `8%`) is flagged straight away.
- While any input is invalid, the result shows ₹0 rather than a stale or half-valid figure, and screen readers are told which fields to check.
- Inputs are `type="text"` with `inputMode="decimal"` rather than `type="number"`. Phones still show a number keypad, but the value doesn't change on scroll, `e` isn't accepted, and validation sees exactly what was typed.
- Each input is labelled and linked to its hint or error (`aria-describedby`, `aria-invalid`). Errors are announced to screen readers, and the result sits in a polite live region.

## Structure

```
src/
  lib/emi.ts                    EMI maths (pure functions)
  lib/validation.ts             parsing and validation rules
  lib/format.ts                 ₹ formatting, Indian digit grouping, Lakh/Crore
  components/EmiCalculator.tsx  the calculator
  components/NumberField.tsx    labelled input with hint or error
  App.tsx                       demo page
```

The maths and validation don't depend on React, so they are tested directly and could be reused elsewhere, for example on a server.

## Tests

- **Logic:** EMI against published reference values, the 0% and one-month edge cases, rejected inputs, and each validation rule.
- **Component** (Testing Library): typing into the form as a user would, covering live recalculation, when errors appear, unit switching and a 0% loan.

## Assumptions and next steps

- Monthly reducing-balance EMI, the norm for Indian retail loans. Fees, processing charges and prepayments are not included.
- Currency is INR with Indian digit grouping.
- With more time: a prepayment option, a repayment schedule with CSV export, and putting the inputs in the URL so a calculation can be shared.
