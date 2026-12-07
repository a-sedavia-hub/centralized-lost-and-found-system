// One button for the whole app (student and admin side), so styles live in a single place.
//   <Button>Save</Button>
//   <Button variant="danger" size="sm" loading={saving} loadingText="Saving…">Reject</Button>

const VARIANTS = {
  primary: "bg-brand text-white hover:bg-brand-hover",
  success: "bg-green-600 text-white hover:bg-green-700",
  danger: "bg-red-600 text-white hover:bg-red-700",
  secondary: "border border-line bg-surface text-ink hover:bg-gray-100",
  outline: "border border-brand text-brand hover:bg-brand hover:text-white",
  "outline-danger":
    "border border-red-600 text-red-600 hover:bg-red-600 hover:text-white",
};

const SIZES = {
  sm: "px-3 py-2 text-xs",
  md: "px-4 py-2 text-sm",
};

export default function Button({
  variant = "primary",
  size = "md",
  loading = false,
  loadingText,
  fullWidth = false,
  disabled = false,
  className = "",
  type = "button",
  children,
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`rounded-md font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${
        VARIANTS[variant] ?? VARIANTS.primary
      } ${SIZES[size] ?? SIZES.md} ${fullWidth ? "w-full" : ""} ${className}`}
      {...props}
    >
      {loading && loadingText ? loadingText : children}
    </button>
  );
}