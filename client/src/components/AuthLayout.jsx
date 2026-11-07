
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
}) {
  return (
    <div>
      <label
        htmlFor={id}
        className="block text-sm font-medium mb-1"
      >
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
        required
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        className={`w-full border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 ${
          error
            ? "border-red-500 focus:ring-red-500"
            : "border-gray-300 focus:ring-blue-700"
        }`}
      />

      {error && (
        <p id={`${id}-error`} className="text-red-600 text-xs mt-1">
          {error}
        </p>
      )}

      {!error && hint && (
        <p id={`${id}-hint`} className="text-gray-500 text-xs mt-1">
          {hint}
        </p>
      )}
    </div>
  );
}

export default function AuthLayout({ children, subtitle }) {
  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center px-4">
      <div className="w-full max-w-sm bg-white rounded-xl shadow-md p-6">

        <div className="text-center mb-6">
          <div className="w-12 h-12 bg-blue-950 rounded-full flex items-center justify-center mx-auto mb-3">
            <span className="text-white text-2xl">🎓</span>
          </div>

          <h1 className="text-xl font-bold text-gray-900">
            CvSU Bacoor
          </h1>

          <p className="text-xs text-gray-500 mt-1">
            {subtitle}
          </p>
        </div>

        {children}

      </div>
    </div>
  );
}
