// src/pages/ManageItems.jsx
import { useCallback, useEffect, useMemo, useState } from "react";
import { getErrorMessage } from "../services/api";
import ReportModal from "../components/ReportModal";
import { getItems, deleteItem } from "../services/adminApi";
import StatusBadge from "../components/StatusBadge";
import formatDate from "../utils/formatDate";

const STATUSES = ["Unclaimed", "Claimed", "Found", "Lost"];

const btnSmall =
  "rounded border border-line px-2 py-1 text-xs font-medium text-ink transition hover:bg-brand-light hover:text-brand";
const selectClass =
  "rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand";

export default function ManageItems() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [category, setCategory] = useState("");
  const [applied, setApplied] = useState({
    search: "",
    status: "",
    category: "",
  });

  const [showRegister, setShowRegister] = useState(false);

  const loadItems = useCallback(async () => {
    try {
      setItems(await getItems());
    } catch (err) {
      setError(getErrorMessage(err, "Could not load items."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  // Categories come from the loaded items, so no hard-coded list to keep in sync.
  const categories = useMemo(
    () => [...new Set(items.map((i) => i.category).filter(Boolean))].sort(),
    [items],
  );

  const visible = useMemo(() => {
    const q = applied.search.trim().toLowerCase();
    return items.filter(
      (i) =>
        (!applied.status ||
          i.status === applied.status ||
          i.type === applied.status) &&
        (!applied.category || i.category === applied.category) &&
        (!q ||
          [
            i.name,
            i.detail,
            i.category,
            i.location,
            i.type,
            i.status,
            i.code ?? `ITM-${i.id}`,
          ].some((v) => v?.toLowerCase().includes(q))),
    );
  }, [items, applied]);

  const applyFilter = () => setApplied({ search, status, category });

  const handleDelete = async (item) => {
    if (!window.confirm(`Delete "${item.name}"? This cannot be undone.`))
      return;
    try {
      await deleteItem(item.id);
      setItems((prev) => prev.filter((i) => i.id !== item.id));
    } catch (err) {
      setError(getErrorMessage(err, "Could not delete the item."));
    }
  };

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-ink">
          Manage Inventory / Items
        </h1>
        <button
          type="button"
          onClick={() => setShowRegister(true)}
          className="rounded-md bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90"
        >
          + Register New Item
        </button>
      </div>

      {error && (
        <p
          role="alert"
          className="mb-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </p>
      )}

      <section className="rounded-lg border border-line bg-surface p-4">
        {/* Filters */}
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && applyFilter()}
            placeholder="Search item name, tag, or description"
            className="min-w-[14rem] flex-1 rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-muted focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand"
          />
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className={selectClass}
          >
            <option value="">All statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className={selectClass}
          >
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={applyFilter}
            className="rounded-md bg-brand px-3 py-2 text-sm font-semibold text-white transition hover:opacity-90"
          >
            Filter
          </button>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[40rem] text-left text-sm">
            <thead className="border-b border-line text-xs uppercase text-muted">
              <tr>
                {[
                  "Item name",
                  "Category",
                  "Type",
                  "Location found / lost",
                  "Date reported",
                  "Status",
                  "Actions",
                ].map((h) => (
                  <th key={h} className="px-3 py-3 font-semibold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan={7} className="px-3 py-8 text-center text-muted">
                    Loading items…
                  </td>
                </tr>
              )}
              {!loading && visible.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-3 py-8 text-center text-muted">
                    No items found. Adjust the filters or register a new item.
                  </td>
                </tr>
              )}
              {visible.map((i) => (
                <tr
                  key={i.id}
                  className="border-b border-line last:border-b-0 align-top"
                >
                  <td className="px-3 py-3 font-medium text-ink">{i.name}</td>
                  <td className="px-3 py-3 text-ink">{i.category}</td>
                  <td className="px-3 py-3">
                    {i.type ? (
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          i.type === "Found"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {i.type}
                      </span>
                    ) : (
                      "-"
                    )}
                  </td>
                  <td className="px-3 py-3 text-ink">{i.location}</td>
                  <td className="px-3 py-3 text-ink">{formatDate(i.date)}</td>
                  <td className="px-3 py-3">
                    <StatusBadge status={i.status} />
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex flex-wrap gap-1">
                      <button type="button" className={btnSmall}>
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(i)}
                        className={btnSmall}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <ReportModal
        isOpen={showRegister}
        onClose={() => setShowRegister(false)}
        onSuccess={loadItems}
      />
    </div>
  );
}
