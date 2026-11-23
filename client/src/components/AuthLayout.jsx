import { Outlet } from "react-router-dom";
import BrandMark from "./BrandMark";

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
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-ink">
        {label}
      </label>

      <input
        id={id}
        name={id}
        type={type}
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
          error
            ? "border-red-500 focus:ring-red-500"
            : "border-line focus:ring-brand"
        }`}
      />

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
