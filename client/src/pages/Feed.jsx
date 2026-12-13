import { useEffect, useState } from "react";
import api, { getErrorMessage } from "../api/axios";
import Alert from "../components/Alert";
import Button from "../components/Button";
import ItemCard from "../components/ItemCard";
import ReportModal from "../components/ReportModal";
import Modal from "../components/Layout/Modal";
import { CATEGORIES } from "../constants/Categories";
import ClaimModal from "../components/ClaimModal";
import { usePageTitle } from "../components/hooks/usePageTitle";


const DEBOUNCE_MS = 300;
const API_ORIGIN = (
  import.meta.env.VITE_API_ORIGIN ||
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000").replace(/\/api\/?$/, "");

function Feed() {
  usePageTitle("Campus Item Feed | DREI"); // Page title
  
  // Claim modal state
  const [detailItem, setDetailItem] = useState(null);
  const [claimItem, setClaimItem] = useState(null);

  // Search and filter states
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("All");
  const [selectedCategory, setSelectedCategory] = useState("All");

  const [reloadKey, setReloadKey] = useState(0);

  const [result, setResult] = useState({ key: null, items: [], error: "" });
  const queryKey = JSON.stringify([
    debouncedSearch.trim(),
    selectedStatus,
    selectedCategory,
    reloadKey,
  ]);
  const loading = result.key !== queryKey;
  const { items, error } = result;

  const [showReport, setShowReport] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchTerm), DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Fetch whenever a filter changes. Dropdowns fetch immediately; typing is debounced.
  useEffect(() => {
    const controller = new AbortController(); // cancels the previous request if filters change again

    api
      .get("/items", {
        params: {
          search: debouncedSearch.trim() || undefined,
          type: selectedStatus === "All" ? undefined : selectedStatus,
          category: selectedCategory === "All" ? undefined : selectedCategory,
        },
        signal: controller.signal,
      })
      .then((res) => {
        const rows = Array.isArray(res.data)
          ? res.data
          : (res.data?.items ?? []);
        const formattedRows = rows.map((row) => ({
          ...row,
          actionLabel:
            row.item_type === "Found" ? "Claim / Inquire" : "View Details",
        }));
        setResult({ key: queryKey, items: formattedRows, error: "" }); // Passing raw database rows
      })
      .catch((err) => {
        if (err.code === "ERR_CANCELED" || err.name === "CanceledError") return; // stale request
        setResult({
          key: queryKey,
          items: [],
          error: getErrorMessage(
            err,
            "Unable to load items. Please try again.",
          ),
        });
      });

    return () => controller.abort();
  }, [queryKey, debouncedSearch, selectedStatus, selectedCategory]);

  const hasFilters =
    searchTerm || selectedStatus !== "All" || selectedCategory !== "All";

  const clearFilters = () => {
    setSearchTerm("");
    setDebouncedSearch("");
    setSelectedStatus("All");
    setSelectedCategory("All");
  };

  const handleItemAction = (item) => {
    setDetailItem(item);
  };

  const detailImageUrl = detailItem?.image_url
    ? `${API_ORIGIN}/${detailItem.image_url.replace(/^\/+/, "")}`
    : null;

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      {/* Page Heading */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-brand">Campus Item Feed</h1>

          <p className="mt-1 text-sm text-muted">
            Browse recently lost or found items across campus.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowReport(true)}
          className="rounded-md bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-hover"
        >
          + Report Item
        </button>
      </div>

      {/* Search and Filter */}
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          setDebouncedSearch(searchTerm); // Enter searches immediately
        }}
        className="grid w-full grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_12.5rem_11rem_auto] sm:items-center"
      >
        {/* Search Bar */}
        <input
          type="text"
          aria-label="Search items"
          placeholder="Search items (name, location, description)..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full rounded-md border border-line bg-surface px-4 py-2 text-sm outline-none transition focus:border-brand"
        />

        {/* Category Filter */}
        <select
          aria-label="Category"
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="w-full rounded-md border border-line bg-surface px-4 py-2 text-sm outline-none focus:border-brand"
        >
          <option value="All">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        {/* Status Filter */}
        <select
          aria-label="Status"
          value={selectedStatus}
          onChange={(e) => setSelectedStatus(e.target.value)}
          className="w-full rounded-md border border-line bg-surface px-4 py-2 text-sm outline-none focus:border-brand"
        >
          <option value="All">All Status</option>
          <option value="Lost">Lost</option>
          <option value="Found">Found</option>
        </select>

        {hasFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className="whitespace-nowrap text-sm font-semibold text-brand hover:underline"
          >
            Clear filters
          </button>
        )}
      </form>
    
      {/* Error from the server */}
      {error && !loading && (
        <div>
          <Alert type="error" message={error} />
          <button
            type="button"
            onClick={() => setReloadKey((k) => k + 1)}
            className="text-sm font-semibold text-brand hover:underline"
          >
            Try again
          </button>
        </div>
      )}

      {/* Result count */}
      <p className="text-sm text-muted" aria-live="polite">
        {loading
          ? "Loading items…"
          : `${items.length} item${items.length === 1 ? "" : "s"} found`}
      </p>

      {/* Item Cards */}
      {items.length > 0 ? (
        <div
          className={`grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3 ${loading ? "opacity-60" : ""}`}
          aria-busy={loading}
        >
          {items.map((item) => (
            <ItemCard
              key={item.item_id}
              item={item}
              onAction={handleItemAction}
            />
          ))}
        </div>
      ) : (
        !loading &&
        !error && (
          <div className="rounded-lg border border-line bg-surface p-10 text-center">
            <h2 className="font-semibold text-ink">No items found</h2>

            <p className="mt-2 text-sm text-muted">
              Try changing your search, category, or selected status.
            </p>
          </div>
        )
      )}

      {/* Item Details Modal */}
      <Modal
        isOpen={Boolean(detailItem)}
        onClose={() => setDetailItem(null)}
        title={detailItem?.item_name || "Item Details"}
        maxWidthClass="max-w-2xl"
        headerClassName="bg-brand px-6 py-4 text-white"
        closeButtonClassName="text-white/90 hover:bg-white/15 hover:text-white"
      >
        {detailItem && (
          <div className="space-y-4">
            <div className="flex h-56 items-center justify-center overflow-hidden rounded-md border border-line bg-gray-100">
              {detailImageUrl ? (
                <img
                  src={detailImageUrl}
                  alt={detailItem.item_name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="text-sm font-medium text-muted">
                  [ IMAGE PLACEHOLDER ]
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                  detailItem.item_type === "Found"
                    ? "bg-green-100 text-green-700"
                    : "bg-red-100 text-red-700"
                }`}
              >
                {detailItem.item_type}
              </span>
              <span className="text-xs text-muted">
                {detailItem.date_reported
                  ? `Reported ${new Date(detailItem.date_reported).toLocaleDateString()}`
                  : ""}
              </span>
            </div>

            <dl className="grid grid-cols-1 gap-2 rounded-md border border-line bg-page p-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs font-medium text-muted">Category</dt>
                <dd className="font-medium text-ink">
                  {detailItem.category || "Uncategorized"}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-muted">Location</dt>
                <dd className="font-medium text-ink">
                  {detailItem.item_location || "Not specified"}
                </dd>
              </div>
            </dl>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">
                Description
              </h3>
              <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-ink">
                {detailItem.item_description || "No description provided."}
              </p>
            </div>

            <div className="rounded-md border border-dotted bg-page px-3.5 py-2.5 text-xs leading-relaxed text-muted">
              <span className="font-semibold text-ink">Note:</span> For any
              updates, sightings, or handover concerns regarding this item,
              please report directly to the{" "}
              <span className="font-semibold text-brand">
                CvSU Bacoor Lost & Found Admin
              </span>{" "}
              office so they can verify and assist you.
            </div>

            {detailItem.item_type === "Found" && (
              <div className="flex justify-end border-t border-line pt-4">
                <Button
                  onClick={() => {
                    const target = detailItem;
                    setDetailItem(null);
                    setClaimItem(target);
                  }}
                >
                  Claim / Inquire
                </Button>
              </div>
            )}
          </div>
        )}
      </Modal>
      <ReportModal
        isOpen={showReport}
        onClose={() => setShowReport(false)}
        onSuccess={() => setReloadKey((k) => k + 1)} // refresh the list after a new report
      />
      <ClaimModal
        key={claimItem?.item_id ?? "closed"}
        item={claimItem}
        onClose={() => setClaimItem(null)}
      />
    </div>
  );
}

export default Feed;
