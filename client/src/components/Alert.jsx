
export default function Alert({ type = "success", message, onClose }) {
  if (!message) return null;

  const styles = {
    success: "bg-green-100 text-green-800 border-green-300",
    error: "bg-red-100 text-red-800 border-red-300",
  };

  return (
    <div
      role={type === "error" ? "alert" : "status"}
      className={`flex items-center justify-between border rounded-md p-3 mb-4 text-sm ${styles[type] || styles.success}`}
    >
      <p>{message}</p>

      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="ml-3 font-bold"
          aria-label="Close alert"
        >
          ×
        </button>
      )}
    </div>
  );
}
    