import { useEffect } from "react";

function Modal({
  isOpen,
  onClose,
  title,
  children,
  maxWidthClass = "max-w-lg",
  disableClose = false,
  headerClassName = "border-b border-line bg-surface px-6 py-4 text-ink",
  closeButtonClassName = "text-muted hover:bg-gray-100 hover:text-ink",
  bodyClassName = "p-6",
}) {
  useEffect(() => {
    if (!isOpen || disableClose) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose, disableClose]);

  if (!isOpen) return null;

  const handleBackdropClick = () => {
    if (!disableClose) onClose?.();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4 backdrop-blur-xs"
      onClick={handleBackdropClick}
    >
      <div
        role="dialog"
        aria-modal="true"
        className={`max-h-[90vh] w-full ${maxWidthClass} overflow-hidden rounded-lg border border-line bg-surface shadow-xl`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className={`flex items-center justify-between ${headerClassName}`}>
          <h2 className="text-lg font-bold">{title}</h2>
          <button
            type="button"
            onClick={handleBackdropClick}
            disabled={disableClose}
            aria-label="Close modal"
            className={`rounded-md px-2 py-1 text-base font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${closeButtonClassName}`}
          >
            ✕
          </button>
        </div>

        {/* Modal Content Body */}
        <div
          className={`max-h-[calc(90vh-4rem)] overflow-y-auto ${bodyClassName}`}
        >
          {children}
        </div>
      </div>
    </div>
  );
}

export default Modal;
