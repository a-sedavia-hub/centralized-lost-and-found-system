import { useState } from "react";
import { getErrorMessage } from "../api/axios";
import { CATEGORIES } from "../constants/Categories";
import AuthLayout from "./AuthLayout";

const ITEM_TYPES = ["Lost", "Found"];
const ITEM_STATUSES = ["Unclaimed", "Claimed"];

// Convert database item into form values
function toForm(item = {}) {
  return {
    item_name: item.item_name ?? "",
    category: item.category ?? CATEGORIES[0],
    item_location: item.item_location ?? "",
    item_description:
      item.item_description ?? item.detail ?? item.item_description ?? "",
    item_type: item.item_type ?? item.type ?? "Found",
    item_status: item.item_status ?? item.status ?? "Unclaimed",
  };
}

// Clean form values before saving
const clean = (values) => ({
  ...values,
  item_name: values.item_name.trim(),
  item_location: values.item_location.trim(),
  item_description: values.item_description.trim(),
});

// Validate form
function validate(values) {
  const errors = {};

  const name = values.item_name.trim();
  const location = values.item_location.trim();

  if (!name) {
    errors.item_name = "Item name is required.";
  } else if (name.length < 2) {
    errors.item_name = "Item name must be at least 2 characters.";
  } else if (name.length > 100) {
    errors.item_name = "Item name must not exceed 100 characters.";
  }

  if (!location) {
    errors.item_location = "Location is required.";
  } else if (location.length > 150) {
    errors.item_location = "Location must not exceed 150 characters.";
  }

  if (values.item_description.trim().length > 1000) {
    errors.item_description = "Description must not exceed 1000 characters.";
  }

  if (!CATEGORIES.includes(values.category)) {
    // Existing custom categories are allowed.
    if (!values.category.trim()) {
      errors.category = "Select a category.";
    }
  }

  return errors;
}

/**
 * Edit Item Modal
 *
 * Uses AuthLayout.jsx for the UI design.
 * Keeps editing functionality in this component.
 *
 * Props:
 * item    = selected item
 * onSave  = update API callback
 * onClose = close modal callback
 */

export default function EditItemModal({ item, onSave, onClose }) {
  const [initial] = useState(() => toForm(item ?? {}));

  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  if (!item) return null;

  // Check if there are changes
  const dirty =
    JSON.stringify(clean(values)) !== JSON.stringify(clean(initial));

  // Keep existing/custom categories selectable
  const categories = CATEGORIES.includes(values.category)
    ? CATEGORIES
    : [values.category, ...CATEGORIES];

  // Handle input changes
  const handleChange = (e) => {
    const { name, value } = e.target;

    setValues((prev) => ({
      ...prev,
      [name]: value,
    }));

    setError("");

    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: "",
      }));
    }
  };

  // Handle form submission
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

      // Call update API from parent component
      await onSave(clean(values));

      // Close modal after successful update
      onClose?.();
    } catch (err) {
      setError(
        getErrorMessage(err, "Unable to save the changes. Please try again."),
      );

      setSaving(false);
    }
  };

  // Clear error message
  const clearError = () => {
    setError("");
  };

  return (
    <AuthLayout
      variant="edit-item"
      isOpen={Boolean(item)}
      editItemProps={{
        values,
        errors,
        categories,
        dirty,
        saving,
        error,
        handleChange,
        handleSubmit,
        handleClose: onClose,
        clearError,
      }}
    />
  );
}
