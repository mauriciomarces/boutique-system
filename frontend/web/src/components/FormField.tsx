import type { ReactNode } from "react";

type FormFieldProps = {
  id: string;
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  className?: string;
  children: ReactNode;
};

export function FormField({
  id,
  label,
  required,
  hint,
  error,
  className = "",
  children,
}: FormFieldProps) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;

  return (
    <div className={className}>
      <label
        htmlFor={id}
        className="mb-1.5 block text-sm font-medium theme-text"
      >
        {label}
        {required && (
          <span
            className="ml-1 text-[var(--danger)]"
            aria-label="obligatorio"
          >
            *
          </span>
        )}
      </label>
      {children}
      {hint && !error && (
        <p
          id={hintId}
          className="mt-1.5 text-xs leading-5 theme-text-muted"
        >
          {hint}
        </p>
      )}
      {error && (
        <p
          id={errorId}
          role="alert"
          className="mt-1.5 text-xs font-medium text-[var(--danger)]"
        >
          {error}
        </p>
      )}
    </div>
  );
}

