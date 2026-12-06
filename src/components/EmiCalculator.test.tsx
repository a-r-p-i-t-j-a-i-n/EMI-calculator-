import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { EmiCalculator } from './EmiCalculator';

function setup() {
  const user = userEvent.setup();
  render(<EmiCalculator />);
  const amount = screen.getByLabelText('Loan Amount (₹)');
  const rate = screen.getByLabelText('Annual Interest Rate (%)');
  const tenure = screen.getByLabelText('Loan Tenure');

  async function fill(values: { amount?: string; rate?: string; tenure?: string }) {
    for (const [input, value] of [
      [amount, values.amount],
      [rate, values.rate],
      [tenure, values.tenure],
    ] as const) {
      if (value === undefined) continue;
      await user.clear(input);
      await user.type(input, value);
    }
  }

  return { user, amount, rate, tenure, fill };
}

describe('EmiCalculator', () => {
  it('starts empty, showing zeros', () => {
    setup();
    expect(screen.getByTestId('emi')).toHaveTextContent('₹0');
    expect(screen.getByTestId('total-interest')).toHaveTextContent('₹0');
    expect(screen.getByRole('status')).toHaveTextContent('Check the loan amount and interest rate to see your EMI.');
  });

  it('shows the EMI, total interest and total payable as the user types', async () => {
    const { fill } = setup();
    await fill({ amount: '500000', rate: '8.5', tenure: '5' });

    expect(screen.getByTestId('emi')).toHaveTextContent('₹10,258');
    expect(screen.getByTestId('total-interest')).toHaveTextContent('₹1,15,496');
    expect(screen.getByTestId('total-payment')).toHaveTextContent('₹6,15,496');
    expect(screen.getByRole('img', { name: /principal 81% and interest 19%/i })).toBeInTheDocument();
  });

  it('formats the amount with Indian grouping once the user leaves the field', async () => {
    const { user, amount, fill } = setup();
    await fill({ amount: '1250000' });
    expect(amount).toHaveValue('1250000');

    await user.tab();
    expect(amount).toHaveValue('12,50,000');
  });

  it('flags text that is not a number straight away', async () => {
    const { amount, fill } = setup();
    await fill({ rate: '8.5', amount: '5 lakh' });

    expect(screen.getByRole('alert')).toHaveTextContent(/numbers only/i);
    expect(amount).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByTestId('emi')).toHaveTextContent('₹0');
    expect(screen.getByRole('status')).toHaveTextContent('Check the loan amount to see your EMI.');
  });

  it('waits until the field is left before showing a range error', async () => {
    const { user, fill } = setup();
    await fill({ amount: '500' });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    await user.tab();
    expect(screen.getByRole('alert')).toHaveTextContent('Minimum loan amount is ₹1,000.');
  });

  it('asks for empty fields once they are left', async () => {
    const { user, amount } = setup();
    await user.click(amount);
    await user.tab();
    await user.tab();

    expect(screen.getAllByRole('alert').map((el) => el.textContent)).toEqual([
      'Enter the loan amount.',
      'Enter the interest rate.',
    ]);
  });

  it('converts the tenure when switching between years and months', async () => {
    const { user, tenure, fill } = setup();
    await fill({ amount: '500000', rate: '8.5', tenure: '5' });
    await user.click(screen.getByRole('radio', { name: 'Months' }));

    expect(tenure).toHaveValue('60');
    expect(screen.getByTestId('emi')).toHaveTextContent('₹10,258');

    await fill({ tenure: '18' });
    await user.click(screen.getByRole('radio', { name: 'Years' }));
    expect(tenure).toHaveValue('1.5');
  });

  it('handles a 0% loan', async () => {
    const { fill } = setup();
    await fill({ amount: '120000', rate: '0', tenure: '1' });

    expect(screen.getByTestId('emi')).toHaveTextContent('₹10,000');
    expect(screen.getByTestId('total-interest')).toHaveTextContent('₹0');
    expect(screen.getByRole('img', { name: /principal 100% and interest 0%/i })).toBeInTheDocument();
  });
});
