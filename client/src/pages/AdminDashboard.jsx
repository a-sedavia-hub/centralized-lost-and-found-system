// src/pages/AdminDashboard.jsx
import { useCallback, useEffect, useMemo, useState } from "react";
import { getErrorMessage } from "../services/api";
import Alert from "../components/Alert";
import ReportModal from "../components/ReportModal";
import {
  getItems,
  deleteItem,
  getPendingClaimsCount,
} from "../services/adminApi";
import StatusBadge from "../components/StatusBadge";
import formatDate from "../utils/formatDate";

const PAGE_SIZE = 5;
const STATUSES = ["Unclaimed", "Claimed", "Found", "Lost"];

const btnSecondary =
  "rounded-md border border-line px-3 py-2 text-sm font-medium text-ink transition hover:bg-brand-light hover:text-brand";
const btnSmall =
  "rounded border border-line px-2 py-1 text-xs font-medium text-ink transition hover:bg-brand-light hover:text-brand disabled:cursor-not-allowed disabled:opacity-40";

export default function AdminDashboard() {
  const [items, setItems] = useState([]);
  // null = not loaded (or failed to load); shows a dash instead of a false "0".
  const [pendingClaims, setPendingClaims] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState(null);

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [applied, setApplied] = useState({ search: "", status: "" });
  const [page, setPage] = useState(1);

  const [showRegister, setShowRegister] = useState(false);

  const loadData = useCallback(async () => {
    // The items table must not fail just because the claims count did.
    const [itemsResult, pendingResult] = await Promise.allSettled([
      getItems(),
      getPendingClaimsCount(),
    ]);

    if (itemsResult.status === "fulfilled") {
      setItems(itemsResult.value);
      setLoadFailed(false);
      setError("");
    } else {
      setLoadFailed(true);
      setError(getErrorMessage(itemsResult.reason, "Could not load item records."));
    }

    if (pendingResult.status === "fulfilled") {
      setPendingClaims(pendingResult.value);
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const retryLoad = () => {
    setLoading(true);
    loadData();
  };

  const stats = [
    { label: "Total Items Listed", value: items.length },
    {
      label: "Found Items",
      value: items.filter((i) => i.type === "Found").length,
    },
    {
      label: "Active Lost Reports",
      value: items.filter((i) => i.type === "Lost").length,
    },
    { label: "Pending Claims", value: pendingClaims },
  ];

  const filtered = useMemo(() => {
    const q = applied.search.trim().toLowerCase();
    return items.filter(
      (i) =>
        (!applied.status ||
          i.status === applied.status ||
          i.type === applied.status) &&
        (!q ||
          [
            i.name,
            i.detail,
            i.reportedBy,
            i.type,
            i.status,
            i.code ?? `#ITM-${i.id}`,
          ].some((v) => v?.toLowerCase().includes(q))),
    );
  }, [items, applied]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * PAGE_SIZE;
  const rows = filtered.slice(start, start + PAGE_SIZE);

  const applyFilter = () => {
    setApplied({ search, status });
    setPage(1);
  };

  const exportCsv = () => {
    const header = [
      "ID",
      "Item",
      "Category",
      "Location",
      "Status",
      "Reported By",
      "Date",
    ];
    const lines = filtered.map((r) =>
      [
        r.code,
        r.name,
        r.category,
        r.location,
        r.status,
        r.reportedBy,
        formatDate(r.date),
      ]
        .map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`)
        .join(","),
    );
    const blob = new Blob([[header.join(","), ...lines].join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "campus-item-records.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDelete = async (item) => {
    if (deletingId !== null) return;
    if (!window.confirm(`Delete "${item.name}"? This cannot be undone.`))
      return;

    setError("");
    setDeletingId(item.id);
    try {
      await deleteItem(item.id);
      setItems((prev) => prev.filter((i) => i.id !== item.id));

      // Deleting an item can remove its pending claims, so refresh the stat card
      // and the sidebar badge.
      window.dispatchEvent(new Event("claims:changed"));
      getPendingClaimsCount()
        .then(setPendingClaims)
        .catch(() => {});
    } catch (err) {
      setError(getErrorMessage(err, "Could not delete the item."));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-ink">Admin Control Center</h1>
        <button
          type="button"
          onClick={() => setShowRegister(true)}
          className="rounded-md bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90"
        >
          + Add New Record
        </button>
      </div>

      <Alert type="error" message={error} onClose={() => setError("")} />

      {/* Stat cards */}
      <section className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => (
          <div
            key={s.label}
            className="rounded-lg border border-line bg-surface p-4"
          >
            <p className="text-sm text-muted">{s.label}</p>
            <p className="mt-2 text-3xl font-bold text-ink">
              {loading ? "…" : (s.value ?? "–")}
            </p>
          </div>
        ))}
      </section>

      {/* Toolbar */}
      <section className="mb-4 flex flex-wrap items-center gap-2">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && applyFilter()}
          placeholder="Search by item name, keyword, or reporter"
          className="min-w-56 flex-1 rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-muted focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand"
        />
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand"
        >
          <option value="">Filter by status</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <button type="button" onClick={exportCsv} className={btnSecondary}>
          Export data
        </button>
        <button
          type="button"
          onClick={applyFilter}
          className="rounded-md bg-brand px-3 py-2 text-sm font-semibold text-white transition hover:opacity-90"
        >
          Apply filter
        </button>
      </section>

      {/* Records table */}
      <section className="overflow-hidden rounded-lg border border-line bg-surface">
        <h2 className="border-b border-line px-4 py-3 text-sm font-semibold text-ink">
          Campus item records
        </h2>

        <div className="overflow-x-auto">
          <table className="w-full min-w-184 text-left text-sm">
            <thead className="border-b border-line text-xs uppercase text-muted">
              <tr>
                {[
                  "ID",
                  "Item name",
                  "Category / Location",
                  "Type",
                  "Status",
                  "Reported by",
                  "Date",
                  "Actions",
                ].map((h) => (
                  <th key={h} className="px-4 py-3 font-semibold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-muted">
                    Loading records…
                  </td>
                </tr>
              )}
              {!loading && loadFailed && (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-muted">
                    Couldn't load records.{" "}
                    <button
                      type="button"
                      onClick={retryLoad}
                      className="font-semibold text-brand hover:underline"
                    >
                      Try again
                    </button>
                  </td>
                </tr>
              )}
              {!loading && !loadFailed && rows.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-muted">
                    No records match. Clear the search or choose another status.
                  </td>
                </tr>
              )}
              {rows.map((r) => (
                <tr
                  key={r.id}
                  className="border-b border-line last:border-b-0 align-top"
                >
                  <td className="px-4 py-3 font-semibold text-ink">
                    {r.code ?? `ITM-${r.id}`}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-ink">{r.name}</p>
                    <p className="text-xs text-muted">{r.detail}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="text-ink">{r.category}</p>
                    <p className="text-xs text-muted">{r.location}</p>
                  </td>
                  <td className="px-4 py-3">
                    {r.type ? (
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          r.type === "Found"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {r.type}
                      </span>
                    ) : (
                      "-"
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={r.status} />
                  </td>
                  <td className="px-4 py-3 text-ink">{r.reportedBy}</td>
                  <td className="px-4 py-3 text-ink">{formatDate(r.date)}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      <button type="button" className={btnSmall}>
                        Edit
                      </button>
                      <button type="button" className={btnSmall}>
                        View
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(r)}
                        disabled={deletingId !== null}
                        className={btnSmall}
                      >
                        {deletingId === r.id ? "Deleting…" : "Delete"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3 text-sm text-muted">
          <p>
            Showing {filtered.length === 0 ? 0 : start + 1} to{" "}
            {start + rows.length} of {filtered.length} entries
          </p>
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={currentPage === 1}
              onClick={() => setPage(currentPage - 1)}
              className={btnSmall}
            >
              Previous
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setPage(n)}
                aria-current={n === currentPage ? "page" : undefined}
                className={`rounded border px-2.5 py-1 text-xs font-medium ${
                  n === currentPage
                    ? "border-brand bg-brand text-white"
                    : "border-line text-ink hover:bg-brand-light hover:text-brand"
                }`}
              >
                {n}
              </button>
            ))}
            <button
              type="button"
              disabled={currentPage === totalPages}
              onClick={() => setPage(currentPage + 1)}
              className={btnSmall}
            >
              Next
            </button>
          </div>
        </div>
      </section>

      <ReportModal
        isOpen={showRegister}
        onClose={() => setShowRegister(false)}
        onSuccess={loadData}
      />
    </div>
  );
}
