import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { EmiCalculator } from './EmiCalculator';

function setup() {
  const user = userEvent.setup();
  render(<EmiCalculator />);
  return {
    user,
    amount: screen.getByLabelText('Loan amount'),
    rate: screen.getByLabelText('Interest rate'),
    tenure: screen.getByLabelText('Loan tenure'),
  };
}

describe('EmiCalculator', () => {
  it('shows the EMI, total interest and total payable for the default loan', () => {
    setup();
    // ₹5,00,000 at 8.5% for 5 years
    expect(screen.getByTestId('emi')).toHaveTextContent('₹10,258');
    expect(screen.getByTestId('total-interest')).toHaveTextContent('₹1,15,496');
    expect(screen.getByTestId('total-payment')).toHaveTextContent('₹6,15,496');
  });

  it('recalculates as the user types', async () => {
    const { user, amount, rate, tenure } = setup();
    await user.clear(amount);
    await user.type(amount, '10,00,000');
    await user.clear(rate);
    await user.type(rate, '10');
    await user.clear(tenure);
    await user.type(tenure, '10');

    expect(screen.getByTestId('emi')).toHaveTextContent('₹13,215');
  });

  it('flags text that is not a number straight away and hides the result', async () => {
    const { user, amount } = setup();
    await user.clear(amount);
    await user.type(amount, '5 lakh');

    expect(screen.getByRole('alert')).toHaveTextContent(/numbers only/i);
    expect(amount).toHaveAttribute('aria-invalid', 'true');
    expect(screen.queryByTestId('emi')).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Check the loan amount to see your EMI.');
  });

  it('waits until the field is left before showing a range error', async () => {
    const { user, amount } = setup();
    await user.clear(amount);
    await user.type(amount, '500');

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    await user.tab();
    expect(screen.getByRole('alert')).toHaveTextContent('Minimum loan amount is ₹1,000.');
  });

  it('asks for empty fields once they are left, and names them in the results panel', async () => {
    const { user, amount, rate } = setup();
    await user.clear(amount);
    await user.clear(rate);
    await user.tab();

    expect(screen.getAllByRole('alert').map((el) => el.textContent)).toEqual([
      'Enter the loan amount.',
      'Enter the interest rate.',
    ]);
    expect(screen.getByRole('status')).toHaveTextContent('Check the loan amount and interest rate to see your EMI.');
  });

  it('converts the tenure when switching between years and months', async () => {
    const { user, tenure } = setup();
    await user.click(screen.getByRole('radio', { name: 'Months' }));

    expect(tenure).toHaveValue('60');
    expect(screen.getByTestId('emi')).toHaveTextContent('₹10,258');

    await user.clear(tenure);
    await user.type(tenure, '18');
    await user.click(screen.getByRole('radio', { name: 'Years' }));
    expect(tenure).toHaveValue('1.5');
  });

  it('handles a 0% loan', async () => {
    const { user, amount, rate, tenure } = setup();
    await user.clear(amount);
    await user.type(amount, '120000');
    await user.clear(rate);
    await user.type(rate, '0');
    await user.clear(tenure);
    await user.type(tenure, '1');

    expect(screen.getByTestId('emi')).toHaveTextContent('₹10,000');
    expect(screen.getByTestId('total-interest')).toHaveTextContent('₹0');
  });
});
