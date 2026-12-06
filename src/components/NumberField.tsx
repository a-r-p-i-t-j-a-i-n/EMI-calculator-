import type { ReactNode } from 'react';

interface NumberFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  onBlur: () => void;
  placeholder?: string;
  /** Helper text under the input (e.g. the allowed range). Replaced by the error when there is one. */
  hint?: string;
  error?: string;
  prefix?: string;
  /** Rendered inside the input's right edge, e.g. a unit badge. */
  suffix?: ReactNode;
  /** Rendered on the right of the label row, e.g. a unit toggle. */
  headerExtra?: ReactNode;
}

/**
 * A labelled text input for numbers. We use type="text" with inputMode="decimal"
 * rather than type="number": it still opens the numeric keypad on phones, but
 * avoids number inputs' quirks (accepting "e", changing value on scroll, and
 * reporting "" for anything it can't parse), so our own validation sees exactly
 * what the user typed.
 */
export function NumberField(props: NumberFieldProps) {
  const { id, label, value, onChange, onBlur, placeholder, hint, error, prefix, suffix, headerExtra } = props;
  const messageId = `${id}-message`;

  return (
    <div className="field">
      <div className="field__header">
        <label className="field__label" htmlFor={id}>
          {label}
        </label>
        {headerExtra}
      </div>

      <div className={`field__control${error ? ' field__control--invalid' : ''}`}>
        {prefix && (
          <span className="field__prefix" aria-hidden="true">
            {prefix}
          </span>
        )}
        <input
          id={id}
          className="field__input"
          type="text"
          inputMode="decimal"
          autoComplete="off"
          placeholder={placeholder}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onBlur={onBlur}
          aria-invalid={Boolean(error)}
          aria-describedby={error || hint ? messageId : undefined}
        />
        {suffix}
      </div>

      {error ? (
        <p id={messageId} className="field__error" role="alert">
          {error}
        </p>
      ) : (
        hint && (
          <p id={messageId} className="field__hint">
            {hint}
          </p>
        )
      )}
    </div>
  );
}
