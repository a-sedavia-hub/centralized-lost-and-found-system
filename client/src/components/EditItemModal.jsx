import { useState } from "react";
import { getErrorMessage } from "../api/axios";
import Alert from "./Alert";
import Button from "./Button";
import Modal from "./Layout/Modal";
import { CATEGORIES } from "../constants/Categories";

const ITEM_TYPES = ["Lost", "Found"];
const ITEM_STATUSES = ["Unclaimed", "Claimed"];

// The form always works with the database column names
function toForm(item = {}) {
  return {
    item_name: item.item_name ?? "",
    category: item.category ?? CATEGORIES[0],
    item_location: item.item_location ?? "",
    item_description: item.item_description ?? "",
    item_type: item.item_type ?? "Found",
    item_status: item.item_status ?? "Unclaimed",
  };
}

const clean = (values) => ({
  ...values,
  item_name: values.item_name.trim(),
  item_location: values.item_location.trim(),
  item_description: values.item_description.trim(),
});

function validate(values) {
  const errors = {};
  const name = values.item_name.trim();
  const location = values.item_location.trim();
  if (!name) errors.item_name = "Item name is required.";
  else if (name.length < 2) errors.item_name = "Item name must be at least 2 characters.";
  else if (name.length > 100) errors.item_name = "Item name must not exceed 100 characters.";
  if (!location) errors.item_location = "Location is required.";
  else if (location.length > 150) errors.item_location = "Location must not exceed 150 characters.";
  if (values.item_description.trim().length > 1000)
    errors.item_description = "Description must not exceed 1000 characters.";
  return errors;
}

const fieldCls = (hasError) =>
  `w-full rounded-md border bg-surface px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 ${
    hasError ? "border-red-500 focus:ring-red-500" : "border-line focus:ring-brand"
  }`;

/**
 * Edit-item modal for the admin pages (Manage Items, Dashboard).
 *
 * Props:
 *   item     the item to edit, using the database field names:
 *            { item_name, category, item_location, item_description, item_type, item_status }
 *            (null = modal closed). The form starts pre-filled with these values.
 *   onSave   async (values) => void   called with the edited values (same field names).
 *            Call the update API here and refresh the list. Throw to show an error in the modal.
 *   onClose  () => void
 *
 * Tip: render it with key={item?.item_id} so the form re-fills for every item you open.
 */
export default function EditItemModal({ item, onSave, onClose }) {
  const [initial] = useState(() => toForm(item ?? {}));
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  if (!item) return null;

  const dirty = JSON.stringify(clean(values)) !== JSON.stringify(clean(initial));
  const categories = CATEGORIES.includes(values.category)
    ? CATEGORIES
    : [values.category, ...CATEGORIES]; // keep an old/custom category selectable

  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    setError("");
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const found = validate(values);
    setErrors(found);
    const firstInvalid = Object.keys(found)[0];
    if (firstInvalid) {
      document.getElementById(`edit-${firstInvalid}`)?.focus();
      return;
    }

    try {
      setSaving(true);
      await onSave(clean(values));
      onClose?.();
    } catch (err) {
      setError(getErrorMessage(err, "Unable to save the changes. Please try again."));
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen
      onClose={onClose}
      title="Edit Item"
      maxWidthClass="max-w-xl"
      disableClose={saving}
    >
      <Alert type="error" message={error} onClose={() => setError("")} />

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label htmlFor="edit-item_name" className="mb-1 block text-sm font-medium text-ink">
            Item Name
          </label>
          <input
            id="edit-item_name"
            name="item_name"
            type="text"
            maxLength={100}
            value={values.item_name}
            onChange={handleChange}
            aria-invalid={Boolean(errors.item_name)}
            className={fieldCls(errors.item_name)}
          />
          {errors.item_name && <p className="mt-1 text-xs text-red-600">{errors.item_name}</p>}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="edit-item_type" className="mb-1 block text-sm font-medium text-ink">
              Report Type
            </label>
            <select
              id="edit-item_type"
              name="item_type"
              value={values.item_type}
              onChange={handleChange}
              className={fieldCls(false)}
            >
              {ITEM_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="edit-item_status" className="mb-1 block text-sm font-medium text-ink">
              Status
            </label>
            <select
              id="edit-item_status"
              name="item_status"
              value={values.item_status}
              onChange={handleChange}
              className={fieldCls(false)}
            >
              {ITEM_STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="edit-category" className="mb-1 block text-sm font-medium text-ink">
              Category
            </label>
            <select
              id="edit-category"
              name="category"
              value={values.category}
              onChange={handleChange}
              className={fieldCls(false)}
            >
              {categories.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="edit-item_location" className="mb-1 block text-sm font-medium text-ink">
              Location
            </label>
            <input
              id="edit-item_location"
              name="item_location"
              type="text"
              maxLength={150}
              value={values.item_location}
              onChange={handleChange}
              aria-invalid={Boolean(errors.item_location)}
              className={fieldCls(errors.item_location)}
            />
            {errors.item_location && (
              <p className="mt-1 text-xs text-red-600">{errors.item_location}</p>
            )}
          </div>
        </div>

        <div>
          <label htmlFor="edit-item_description" className="mb-1 block text-sm font-medium text-ink">
            Description
          </label>
          <textarea
            id="edit-item_description"
            name="item_description"
            rows={4}
            maxLength={1000}
            value={values.item_description}
            onChange={handleChange}
            aria-invalid={Boolean(errors.item_description)}
            className={`${fieldCls(errors.item_description)} resize-y`}
          />
          {errors.item_description && (
            <p className="mt-1 text-xs text-red-600">{errors.item_description}</p>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-line pt-4">
          {!dirty && !saving && <span className="mr-auto text-xs text-muted">No changes yet.</span>}
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" loading={saving} loadingText="Saving…" disabled={!dirty}>
            Save Changes
          </Button>
        </div>
      </form>
    </Modal>
  );
}