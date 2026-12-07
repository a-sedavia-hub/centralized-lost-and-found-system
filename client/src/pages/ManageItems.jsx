// src/pages/ManageItems.jsx

import { useCallback, useEffect, useMemo, useState } from "react";
import { getErrorMessage } from "../services/api";
import Alert from "../components/Alert";
import Modal from "../components/Layout/Modal";
import ReportModal from "../components/ReportModal";
import { getItems, deleteItem, updateItem } from "../services/adminApi";
import StatusBadge from "../components/StatusBadge";
import formatDate from "../utils/formatDate";
import EditItemModal from "../components/EditItemModal";

const STATUSES = ["Unclaimed", "Claimed", "Found", "Lost"];

const btnSmall =
  "rounded border border-line px-2 py-1 text-xs font-medium text-ink transition hover:bg-brand-light hover:text-brand disabled:cursor-not-allowed disabled:opacity-40";
const btnDeleteSmall =
  "rounded border border-red-200 px-2 py-1 text-xs font-medium text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40";
const selectClass =
  "rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand";

export default function ManageItems() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [category, setCategory] = useState("");
  const [applied, setApplied] = useState({
    search: "",
    status: "",
    category: "",
  });

  const [showRegister, setShowRegister] = useState(false);

  // NEW: State for the Edit Modal
  const [editing, setEditing] = useState(null);

  // Delete confirmation modal state
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  // Load items
  const loadItems = useCallback(async () => {
    try {
      setItems(await getItems());
      setLoadFailed(false);
      setError("");
    } catch (err) {
      setLoadFailed(true);
      setError(getErrorMessage(err, "Could not load items."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  const retryLoad = () => {
    setLoading(true);
    loadItems();
  };

  // Categories come from the loaded items, so no hard-coded list to keep in sync.
  const categories = useMemo(
    () => [...new Set(items.map((i) => i.category).filter(Boolean))].sort(),
    [items],
  );

  // Filter items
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

  // Delete item
  const openDeleteModal = (item) => {
    if (deleting) return;
    setDeleteError("");
    setDeleteTarget(item);
  };

  const closeDeleteModal = () => {
    if (deleting) return;
    setDeleteError("");
    setDeleteTarget(null);
  };

  // Confirm delete item
  const confirmDelete = async () => {
    if (!deleteTarget || deleting) return;

    const target = deleteTarget;
    setDeleteError("");
    setError("");
    setSuccess("");
    setDeleting(true);

    try {
      await deleteItem(target.id);
      setItems((prev) => prev.filter((i) => i.id !== target.id));
      // Deleting an item can remove its pending claims, so refresh the sidebar badge.
      window.dispatchEvent(new Event("claims:changed"));
      setSuccess(`Item "${target.name}" has been deleted.`);
      setDeleteTarget(null);
    } catch (err) {
      setError(getErrorMessage(err, "Could not delete the item."));
    } finally {
      setDeleting(false);
    }
  };

  // Save edited item
  const handleSave = async (payload) => {
    if (!editing) return;
    setError("");
    await updateItem(editing.id, payload);
    await loadItems();
    window.dispatchEvent(new Event("claims:changed"));
    setEditing(null);
  };

  return (
    <div>
      {/* Header */}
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

      <Alert type="error" message={error} onClose={() => setError("")} />
      <Alert type="success" message={success} onClose={() => setSuccess("")} />

      <section className="rounded-lg border border-line bg-surface p-4">
        {/* Filters */}
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && applyFilter()}
            placeholder="Search item name, tag, or description"
            className="min-w-56 flex-1 rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-muted focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand"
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
          <table className="w-full min-w-160 text-left text-sm">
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
              {/* Loading */}
              {loading && (
                <tr>
                  <td colSpan={7} className="px-3 py-8 text-center text-muted">
                    Loading items…
                  </td>
                </tr>
              )}
              {!loading && loadFailed && (
                <tr>
                  <td colSpan={7} className="px-3 py-8 text-center text-muted">
                    Couldn't load items.{" "}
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
              {!loading && !loadFailed && visible.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-3 py-8 text-center text-muted">
                    No items found. Adjust the filters or register a new item.
                  </td>
                </tr>
              )}

              {/* Item rows */}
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

                  {/* Actions */}
                  <td className="px-3 py-3">
                    <div className="flex flex-wrap gap-1">
                      <button
                        type="button"
                        onClick={() => setEditing(i)}
                        disabled={deleting}
                        className={btnSmall}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => openDeleteModal(i)}
                        disabled={deleting}
                        className={btnDeleteSmall}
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

      {/* Register Item Modal */}
      <ReportModal
        isOpen={showRegister}
        onClose={() => setShowRegister(false)}
        onSuccess={loadItems}
      />

      {/* NEW: Edit Item Modal */}
      <EditItemModal
        key={editing?.id ?? "closed"}
        item={editing}
        onSave={handleSave}
        onClose={() => setEditing(null)}
      />

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={closeDeleteModal}
        title="Delete Item"
        maxWidthClass="max-w-lg"
        headerClassName="bg-brand px-6 py-4 text-white"
        closeButtonClassName="text-white/90 hover:bg-white/15 hover:text-white"
      >
        {deleteTarget && (
          <div className="space-y-4">
            <Alert
              type="error"
              message={deleteError}
              onClose={() => setDeleteError("")}
            />

            <p className="text-sm text-ink">
              Are you sure you want to delete{" "}
              <span className="font-semibold">{deleteTarget.name}</span> (
              {deleteTarget.code ?? `ITM-${deleteTarget.id}`})? This action
              cannot be undone and will remove any associated claim records.
            </p>

            <dl className="grid grid-cols-2 gap-3 rounded-md border border-line bg-page p-3 text-xs">
              <div>
                <dt className="text-muted">Category</dt>
                <dd className="mt-0.5 font-medium text-ink">
                  {deleteTarget.category || "Uncategorized"}
                </dd>
              </div>
              <div>
                <dt className="text-muted">Status</dt>
                <dd className="mt-0.5 font-medium text-ink">
                  {deleteTarget.status || "—"}
                </dd>
              </div>
            </dl>

            <div className="flex justify-end gap-2 border-t border-line pt-4">
              <button
                type="button"
                onClick={closeDeleteModal}
                disabled={deleting}
                className="rounded-md bg-gray-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-gray-600 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                disabled={deleting}
                className="rounded-md bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {deleting ? "Deleting…" : "Confirm Delete"}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
