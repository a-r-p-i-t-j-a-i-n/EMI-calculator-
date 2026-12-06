import type { ReactNode } from 'react';

interface NumberFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  onBlur: () => void;
  /** Shown instead of the hint when present. */
  error?: string;
  hint?: ReactNode;
  prefix?: ReactNode;
  suffix?: ReactNode;
}

/**
 * A labelled text input for numbers. We use type="text" with inputMode="decimal"
 * rather than type="number": it still opens the numeric keypad on phones, but
 * avoids number inputs' quirks (accepting "e", changing value on scroll, and
 * reporting "" for anything it can't parse), so our own validation sees exactly
 * what the user typed.
 */
export function NumberField({ id, label, value, onChange, onBlur, error, hint, prefix, suffix }: NumberFieldProps) {
  const messageId = `${id}-message`;
  const hasMessage = Boolean(error || hint);

  return (
    <div className="field">
      <label className="field__label" htmlFor={id}>
        {label}
      </label>
      <div className={`field__control${error ? ' field__control--invalid' : ''}`}>
        {prefix && <span className="field__affix" aria-hidden="true">{prefix}</span>}
        <input
          id={id}
          className="field__input"
          type="text"
          inputMode="decimal"
          autoComplete="off"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onBlur={onBlur}
          aria-invalid={Boolean(error)}
          aria-describedby={hasMessage ? messageId : undefined}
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
