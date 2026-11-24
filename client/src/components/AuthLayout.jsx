import { useState } from "react";
import { Outlet } from "react-router-dom";
import BrandMark from "./BrandMark";

// Eye icon for the show/hide password button (open eye = hidden, slashed eye = visible)
function EyeIcon({ crossed = false }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {crossed ? (
        <>
          <path d="M17.9 17.9A10.4 10.4 0 0 1 12 19C5.6 19 2 12 2 12a18.5 18.5 0 0 1 4.1-5.1M9.9 5.2A9.7 9.7 0 0 1 12 5c6.4 0 10 7 10 7a18.6 18.6 0 0 1-2.2 3.2M14.1 14.1a3 3 0 1 1-4.2-4.2" />
          <path d="m2 2 20 20" />
        </>
      ) : (
        <>
          <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
          <circle cx="12" cy="12" r="3" />
        </>
      )}
    </svg>
  );
}

/**
 * Label + input + error/hint text.
 * Any Field with type="password" automatically gets a show/hide eye button.
 */
export function Field({
  id,
  label,
  type = "text",
  autoComplete,
  placeholder,
  value,
  onChange,
  onBlur,
  error,
  hint,
  required = true,
}) {
  const isPassword = type === "password";
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-ink">
        {label}
      </label>

      <div className="relative">
        <input
          id={id}
          name={id}
          type={isPassword && showPassword ? "text" : type}
          autoComplete={autoComplete}
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          onBlur={onBlur}
          required={required}
          aria-invalid={Boolean(error)}
          aria-describedby={
            error ? `${id}-error` : hint ? `${id}-hint` : undefined
          }
          className={`w-full rounded-md border px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 ${
            isPassword ? "pr-10" : ""
          } ${
            error
              ? "border-red-500 focus:ring-red-500"
              : "border-line focus:ring-brand"
          }`}
        />

        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((show) => !show)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
            className="absolute inset-y-0 right-0 flex items-center px-3 text-muted transition hover:text-ink"
          >
            <EyeIcon crossed={showPassword} />
          </button>
        )}
      </div>

      {error && (
        <p id={`${id}-error`} className="mt-1 text-xs text-red-600">
          {error}
        </p>
      )}

      {!error && hint && (
        <p id={`${id}-hint`} className="mt-1 text-xs text-muted">
          {hint}
        </p>
      )}
    </div>
  );
}

export default function AuthLayout({
  title,
  children,
  subtitle = "Lost & Found Portal",
}) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-page px-4 py-8">
      <div className="w-full max-w-sm rounded-xl border border-line bg-surface p-6 shadow-md">
        <div className="mb-6 flex flex-col items-center text-center">
          <BrandMark
            className="flex-col gap-2"
            imgClassName="h-14 w-14 object-contain"
            textClassName="text-xl font-bold text-ink"
          />

          {title && (
            <h1 className="mt-2 text-base font-semibold text-ink">{title}</h1>
          )}

          {subtitle && <p className="mt-1 text-xs text-muted">{subtitle}</p>}
        </div>

        {children || <Outlet />}
      </div>
    </div>
  );
}