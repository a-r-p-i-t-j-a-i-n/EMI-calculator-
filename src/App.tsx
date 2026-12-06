import { EmiCalculator } from './components/EmiCalculator';

export default function App() {
  return (
    <main className="page">
      <header className="page__header">
        <h1>Loan EMI Calculator</h1>
        <p>See your monthly instalment and how much interest you'll pay over the loan.</p>
      </header>
      <EmiCalculator />
      <p className="page__note">
        Figures are estimates using the standard reducing-balance EMI formula. Your lender's numbers may differ
        slightly because of rounding, fees or processing charges.
      </p>
    </main>
  );
}
