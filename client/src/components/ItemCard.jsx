
function ItemCard({ item, onAction }) {
  return (
    <article className="overflow-hidden rounded-lg border border-line bg-surface shadow-sm transition hover:shadow-md">

      {/* Image Placeholder */}
      <div className="flex h-48 items-center justify-center border-b border-line bg-gray-100">
        {item.image ? (
          <img
            src={item.image}
            alt={item.name}
            className="h-full w-full object-cover"
          />
        ) : (
          <span className="text-sm font-medium text-muted">
            [ IMAGE PLACEHOLDER ]
          </span>
        )}
      </div>

      {/* Item Information */}
      <div className="space-y-3 p-4">

        {/* Item Name and Status */}
        <div className="flex items-start justify-between gap-2">
          <h2 className="font-bold text-brand">
            {item.name}
          </h2>

          <span
            className={`shrink-0 rounded-md px-2 py-1 text-xs font-semibold ${
              item.status === "Found"
                ? "bg-green-100 text-green-700"
                : "bg-red-100 text-red-700"
            }`}
          >
            {item.status}
          </span>
        </div>

        {/* Location */}
        <p className="text-sm font-medium text-ink">
          Location: {item.location}
        </p>

        {/* Description */}
        <p className="min-h-12 text-sm leading-relaxed text-muted">
          {item.description}
        </p>

      </div>

      {/* Date and Action Button */}
      <div className="flex items-center justify-between gap-2 border-t border-line px-4 py-3">

        <span className="text-xs text-muted">
          {item.date}
        </span>

        <button
          type="button"
          onClick={() => onAction(item)}
          className="rounded-md border border-brand px-3 py-2 text-xs font-semibold text-brand transition hover:bg-brand hover:text-white"
        >
          {item.actionLabel}
        </button>

      </div>
    </article>
  );
}

export default ItemCard;
