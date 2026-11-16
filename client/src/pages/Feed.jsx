import { useEffect, useState } from "react";
import api, { getErrorMessage } from "../api/axios";
import Alert from "../components/Alert";
import ItemCard from "../components/ItemCard";
import ReportModal from "../components/ReportModal";
import { CATEGORIES } from "../constants/Categories";

const DEBOUNCE_MS = 300; // wait for the user to stop typing before calling the API

// Uploaded images are served by the backend, e.g. image_url = "/uploads/abc.jpg"
const API_ORIGIN = (api.defaults?.baseURL || "").replace(/\/api\/?$/, "");
const imageSrc = (url) => {
  if (!url) return null;
  if (/^https?:\/\//i.test(url)) return url;
  return `${API_ORIGIN}${url.startsWith("/") ? url : `/${url}`}`;
};

// Convert one database row into the shape ItemCard already expects
const toCardItem = (row) => ({
  id: row.item_id,
  name: row.item_name,
  status: row.item_type, // "Lost" | "Found"
  category: row.category,
  location: row.item_location,
  description: row.item_description || "",
  date: row.date_reported
    ? new Date(row.date_reported)
        .toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        })
        .toUpperCase()
    : "",
  actionLabel: row.item_type === "Found" ? "Claim / Inquire" : "View Details",
  image: imageSrc(row.image_url),
});

function Feed() {
  // Search and filter states
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState(""); // what is actually sent to the API
  const [selectedStatus, setSelectedStatus] = useState("All");
  const [selectedCategory, setSelectedCategory] = useState("All");

  // Data state (items come from the backend)
  const [reloadKey, setReloadKey] = useState(0); // bump to refetch (e.g. after a new report)
  // `key` records which filters the stored result belongs to.
  // While it differs from the current filters, a request is still in flight (= loading).
  const [result, setResult] = useState({ key: null, items: [], error: "" });
  const queryKey = JSON.stringify([
    debouncedSearch.trim(),
    selectedStatus,
    selectedCategory,
    reloadKey,
  ]);
  const loading = result.key !== queryKey;
  const { items, error } = result;

  // Report modal
  const [showReport, setShowReport] = useState(false);

  // Debounce the search box: update debouncedSearch 300ms after the last keystroke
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
        setResult({ key: queryKey, items: formattedRows, error: "" }); //Passing raw database rows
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

  // Temporary action handler
  const handleItemAction = (item) => {
    alert(`${item.actionLabel}: ${item.name}`);
  };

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
        className="flex flex-col gap-3 sm:flex-row sm:items-center"
      >
        {/* Search Bar */}
        <input
          type="text"
          aria-label="Search items"
          placeholder="Search items (name, location, description)..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full rounded-md border border-line bg-surface px-4 py-2 text-sm outline-none transition focus:border-brand sm:max-w-md"
        />

        {/* Category Filter */}
        <select
          aria-label="Category"
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="rounded-md border border-line bg-surface px-4 py-2 text-sm outline-none focus:border-brand"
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
          className="rounded-md border border-line bg-surface px-4 py-2 text-sm outline-none focus:border-brand"
        >
          <option value="All">All Status</option>
          <option value="Lost">Lost</option>
          <option value="Found">Found</option>
        </select>

        {hasFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className="text-sm font-semibold text-brand hover:underline"
          >
            Clear filters
          </button>
        )}
      </form>

      {/* Error from the server */}
      {error && (
        <Alert
          type="error"
          message={error}
          onClose={() => setResult((r) => ({ ...r, error: "" }))}
        />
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

      <ReportModal
        isOpen={showReport}
        onClose={() => setShowReport(false)}
        onSuccess={() => setReloadKey((k) => k + 1)} // refresh the list after a new report
      />
    </div>
  );
}

export default Feed;
