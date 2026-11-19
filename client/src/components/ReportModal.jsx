import { useCallback, useEffect, useRef, useState } from "react";
import api, { getErrorMessage } from "../api/axios";
import Alert from "./Alert";
import { CATEGORIES } from "../constants/Categories";
import Modal from "./Layout/Modal";

const REPORT_TYPES = [
  { label: "I Lost an Item", value: "Lost" },
  { label: "I Found an Item", value: "Found" },
];

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_MB = 5;

const INITIAL_VALUES = {
  reportType: "Lost",
  itemName: "",
  category: CATEGORIES[0] || "Electronics / Gadgets",
  location: "",
  description: "",
  secretMark: "",
};

function validateField(name, value) {
  const v = typeof value === "string" ? value.trim() : value;
  switch (name) {
    case "reportType":
      return REPORT_TYPES.some((t) => t.value === v)
        ? ""
        : "Select a report type.";
    case "itemName":
      if (!v) return "Item name is required.";
      if (v.length < 2) return "Item name must be at least 2 characters.";
      if (v.length > 100) return "Item name must not exceed 100 characters.";
      return "";
    case "category":
      return CATEGORIES.includes(v) ? "" : "Select a category.";
    case "location":
      if (!v) return "Location is required.";
      if (v.length < 2) return "Location must be at least 2 characters.";
      if (v.length > 150) return "Location must not exceed 150 characters.";
      return "";
    case "description":
      return v.length > 1000
        ? "Description must not exceed 1000 characters."
        : "";
    case "secretMark":
      return v.length > 500
        ? "Secret details must not exceed 500 characters."
        : "";
    default:
      return "";
  }
}

function validateImage(file) {
  if (!file) return "";
  if (!ALLOWED_IMAGE_TYPES.includes(file.type))
    return "Photo must be a JPG, PNG, or WEBP image.";
  if (file.size > MAX_IMAGE_MB * 1024 * 1024)
    return `Photo must be ${MAX_IMAGE_MB} MB or smaller.`;
  return "";
}

function validateAll(values, file) {
  const errors = {};
  Object.keys(INITIAL_VALUES).forEach((name) => {
    const msg = validateField(name, values[name]);
    if (msg) errors[name] = msg;
  });
  const imgMsg = validateImage(file);
  if (imgMsg) errors.photo = imgMsg;
  return errors;
}

const labelCls = "mb-1.5 block text-sm font-semibold text-ink";
const controlCls = (hasError) =>
  `w-full rounded-md border bg-surface px-3.5 py-2 text-sm text-ink outline-none placeholder:text-muted/70 focus:ring-2 focus:ring-brand/25 ${
    hasError ? "border-red-600" : "border-line focus:border-brand"
  }`;
const errCls = "mt-1 text-xs text-red-600";

export default function ReportModal({ isOpen, onClose, onSuccess }) {
  const [values, setValues] = useState(INITIAL_VALUES);
  const [file, setFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [alert, setAlert] = useState({ type: "", message: "" });

  const fileInputRef = useRef(null);
  const firstFieldRef = useRef(null);
  const timerRef = useRef(null);

  const clearAlert = () => setAlert({ type: "", message: "" });

  const resetForm = useCallback(() => {
    setValues(INITIAL_VALUES);
    setFile(null);
    setErrors({});
    setTouched({});
    setSubmitting(false);
    clearAlert();
    if (fileInputRef.current) fileInputRef.current.value = "";
  }, []);

  const handleClose = useCallback(() => {
    if (submitting) return;
    clearTimeout(timerRef.current);
    resetForm();
    onClose?.();
  }, [submitting, resetForm, onClose]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    firstFieldRef.current?.focus();

    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    clearAlert();
    if (touched[name]) {
      setErrors((prev) => ({ ...prev, [name]: validateField(name, value) }));
    }
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
    setErrors((prev) => ({ ...prev, [name]: validateField(name, value) }));
  };

  const handleFileChange = (e) => {
    const picked = e.target.files?.[0] || null;
    const msg = validateImage(picked);
    clearAlert();
    if (msg) {
      setFile(null);
      setErrors((prev) => ({ ...prev, photo: msg }));
      e.target.value = "";
      return;
    }
    setFile(picked);
    setErrors((prev) => ({ ...prev, photo: "" }));
  };

  const removeFile = () => {
    setFile(null);
    setErrors((prev) => ({ ...prev, photo: "" }));
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    clearAlert();

    const validationErrors = validateAll(values, file);
    setErrors(validationErrors);
    setTouched({
      reportType: true,
      itemName: true,
      category: true,
      location: true,
      description: true,
      secretMark: true,
      photo: true,
    });

    const firstInvalid = Object.keys(validationErrors)[0];
    if (firstInvalid) {
      const ids = {
        itemName: "itemName",
        location: "location",
        description: "description",
        secretMark: "secretMark",
        photo: "photoButton",
      };
      document.getElementById(ids[firstInvalid] || firstInvalid)?.focus();
      return;
    }

    const formData = new FormData();
    formData.append("item_type", values.reportType);
    formData.append("item_name", values.itemName.trim());
    formData.append("category", values.category);
    formData.append("item_location", values.location.trim());
    formData.append("item_description", values.description.trim());
    formData.append("secret_details", values.secretMark.trim());
    if (file) formData.append("image", file);

    try {
      setSubmitting(true);
      const res = await api.post("/items", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setAlert({
        type: "success",
        message: res.data?.message || "Report submitted successfully!",
      });
      onSuccess?.(res.data);
      timerRef.current = setTimeout(() => {
        resetForm();
        onClose?.();
      }, 1200);
    } catch (err) {
      setSubmitting(false);
      const status = err.response?.status;
      setAlert({
        type: "error",
        message: getErrorMessage(
          err,
          status === 401
            ? "Please log in to report an item."
            : status === 413
              ? "The photo is too large. Choose a smaller image."
              : "Unable to submit your report. Please try again.",
        ),
      });
    }
  };

  const showError = (name) => (touched[name] ? errors[name] : "");

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Report Lost or Found Item"
      maxWidthClass="max-w-3xl"
      disableClose={submitting}
      headerClassName="bg-brand px-6 py-4 text-white"
      closeButtonClassName="text-white/80 hover:bg-white/15 hover:text-white"
      bodyClassName="p-6"
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4 text-ink">
        <Alert type={alert.type} message={alert.message} onClose={clearAlert} />

        {/* Row 1: Report Type + Item Name */}
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="reportType" className={labelCls}>
              Report Type
            </label>
            <select
              id="reportType"
              name="reportType"
              ref={firstFieldRef}
              value={values.reportType}
              onChange={handleChange}
              onBlur={handleBlur}
              className={controlCls(showError("reportType"))}
            >
              {REPORT_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
            {showError("reportType") && (
              <p className={errCls}>{errors.reportType}</p>
            )}
          </div>

          <div>
            <label htmlFor="itemName" className={labelCls}>
              Item Name
            </label>
            <input
              id="itemName"
              name="itemName"
              type="text"
              maxLength={100}
              placeholder="e.g., Flash Drive, Tumbler"
              value={values.itemName}
              onChange={handleChange}
              onBlur={handleBlur}
              aria-invalid={!!showError("itemName")}
              className={controlCls(showError("itemName"))}
            />
            {showError("itemName") && (
              <p className={errCls}>{errors.itemName}</p>
            )}
          </div>
        </div>

        {/* Row 2: Category + Location */}
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="category" className={labelCls}>
              Category
            </label>
            <select
              id="category"
              name="category"
              value={values.category}
              onChange={handleChange}
              onBlur={handleBlur}
              className={controlCls(showError("category"))}
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            {showError("category") && (
              <p className={errCls}>{errors.category}</p>
            )}
          </div>

          <div>
            <label htmlFor="location" className={labelCls}>
              Location Last Seen / Found
            </label>
            <input
              id="location"
              name="location"
              type="text"
              maxLength={150}
              placeholder="e.g., Room 302, Canteen, Lobby"
              value={values.location}
              onChange={handleChange}
              onBlur={handleBlur}
              aria-invalid={!!showError("location")}
              className={controlCls(showError("location"))}
            />
            {showError("location") && (
              <p className={errCls}>{errors.location}</p>
            )}
          </div>
        </div>

        {/* Description */}
        <div>
          <label htmlFor="description" className={labelCls}>
            Description
          </label>
          <textarea
            id="description"
            name="description"
            rows={3}
            maxLength={1000}
            placeholder="Provide general colors, brands, or distinguishing details..."
            value={values.description}
            onChange={handleChange}
            onBlur={handleBlur}
            aria-invalid={!!showError("description")}
            className={`${controlCls(showError("description"))} resize-y`}
          />
          {showError("description") && (
            <p className={errCls}>{errors.description}</p>
          )}
        </div>

        {/* Secret Identifying Mark */}
        <div className="rounded-lg border border-line bg-gray-50/80 p-4">
          <label
            htmlFor="secretMark"
            className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-brand"
          >
            <span>🛡️</span>
            <span>Secret Identifying Mark / Proof Details</span>
          </label>
          <input
            id="secretMark"
            name="secretMark"
            type="text"
            maxLength={500}
            placeholder="e.g., Scratch near charging port, specific sticker"
            value={values.secretMark}
            onChange={handleChange}
            onBlur={handleBlur}
            aria-invalid={!!showError("secretMark")}
            aria-describedby="secretMark-note"
            className={controlCls(showError("secretMark"))}
          />
          {showError("secretMark") && (
            <p className={errCls}>{errors.secretMark}</p>
          )}
          <p id="secretMark-note" className="mt-1.5 text-xs text-muted">
            This info is hidden from public view and used strictly by admins to
            verify ownership.
          </p>
        </div>

        {/* Photo Upload */}
        <div>
          <label htmlFor="photoButton" className={labelCls}>
            Upload Photo (Optional)
          </label>
          <div
            className={`flex items-stretch overflow-hidden rounded-md border ${
              errors.photo ? "border-red-600" : "border-line"
            }`}
          >
            <input
              ref={fileInputRef}
              id="photo"
              type="file"
              accept={ALLOWED_IMAGE_TYPES.join(",")}
              onChange={handleFileChange}
              className="hidden"
              tabIndex={-1}
            />
            <button
              id="photoButton"
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="border-r border-line bg-gray-200 px-3.5 py-2 text-sm font-medium text-ink transition hover:bg-gray-300"
            >
              Choose file
            </button>
            <span className="flex min-w-0 flex-1 items-center truncate bg-surface px-3 py-2 text-sm text-muted">
              {file ? file.name : "No file chosen"}
            </span>
            {file && (
              <button
                type="button"
                onClick={removeFile}
                className="border-l border-line px-3 text-xs font-semibold text-red-600 hover:bg-red-50"
              >
                Remove
              </button>
            )}
          </div>
          {errors.photo ? (
            <p className={errCls}>{errors.photo}</p>
          ) : (
            <p className="mt-1 text-xs text-muted">
              JPG, PNG or WEBP, up to {MAX_IMAGE_MB} MB.
            </p>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-2.5 border-t border-line pt-4">
          <button
            type="button"
            onClick={handleClose}
            disabled={submitting}
            className="rounded-md bg-gray-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-gray-600 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-md bg-brand px-5 py-2 text-sm font-semibold text-white transition hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? "Submitting…" : "Submit Report"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
