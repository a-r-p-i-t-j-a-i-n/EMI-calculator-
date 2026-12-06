import { EmiCalculator } from './components/EmiCalculator';

export default function App() {
  return (
    <main className="page">
      <header className="page__header">
        <div className="page__icon" aria-hidden="true">
          <svg width="36" height="36" viewBox="0 0 24 24" fill="none">
            <rect x="4.5" y="2" width="15" height="20" rx="3" stroke="#fff" strokeWidth="1.8" />
            <rect x="7.5" y="5" width="9" height="4" rx="1" fill="#fff" />
            {[12.5, 16.5].map((y) =>
              [8.75, 12, 15.25].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.2" fill="#fff" />),
            )}
          </svg>
        </div>
        <div>
          <h1>Loan EMI Calculator</h1>
          <p>Calculate your monthly EMI and plan your loan better</p>
        </div>
      </header>
      <EmiCalculator />
    </main>
  );
}
