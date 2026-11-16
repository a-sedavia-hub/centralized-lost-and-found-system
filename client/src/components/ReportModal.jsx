import { useEffect, useRef, useState } from "react";
import api, { getErrorMessage } from "../api/axios";
import Alert from "./Alert";
import { CATEGORIES } from "../constants/Categories";
// ---------- Options & limits ----------
const REPORT_TYPES = [
  { label: "I Lost an Item", value: "Lost" },
  { label: "I Found an Item", value: "Found" },
];


const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_MB = 5;

const INITIAL_VALUES = {
  reportType: "Lost",
  itemName: "",
  category: CATEGORIES[0],
  location: "",
  description: "",
  secretMark: "",
};

// ---------- Validation ----------
function validateField(name, value) {
  const v = typeof value === "string" ? value.trim() : value;
  switch (name) {
    case "reportType":
      return REPORT_TYPES.some((t) => t.value === v) ? "" : "Select a report type.";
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
      return v.length > 1000 ? "Description must not exceed 1000 characters." : "";
    case "secretMark":
      return v.length > 500 ? "Secret details must not exceed 500 characters." : "";
    default:
      return "";
  }
}

function validateImage(file) {
  if (!file) return ""; // optional
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) return "Photo must be a JPG, PNG, or WEBP image.";
  if (file.size > MAX_IMAGE_MB * 1024 * 1024) return `Photo must be ${MAX_IMAGE_MB} MB or smaller.`;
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

// ---------- Shared classes (wireframe look: mono font, black borders, [ BRACKET ] labels) ----------
const labelCls = "mb-1.5 block text-[11px] font-bold uppercase tracking-wide";
const controlCls = (hasError) =>
  `w-full rounded-md border-2 bg-white px-3 py-2.5 text-xs outline-none placeholder:text-gray-400 focus:ring-2 focus:ring-black/30 ${
    hasError ? "border-red-600" : "border-black"
  }`;
const errCls = "mt-1 text-[11px] text-red-600";

/**
 * Report Lost / Found item modal.
 *
 * Props:
 *   isOpen     boolean
 *   onClose    () => void
 *   onSuccess  (data) => void   called with the server response after a successful submit
 *
 * Sends multipart/form-data to POST /api/items with fields:
 *   item_type, item_name, category, item_location, item_description,
 *   secret_details, image (file, optional)
 */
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

  const resetForm = () => {
    setValues(INITIAL_VALUES);
    setFile(null);
    setErrors({});
    setTouched({});
    setSubmitting(false);
    clearAlert();
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleClose = () => {
    if (submitting) return;
    clearTimeout(timerRef.current);
    resetForm();
    onClose?.();
  };

  // Lock page scroll, focus first field, close on Escape while open
  useEffect(() => {
    if (!isOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    firstFieldRef.current?.focus();

    const onKey = (e) => {
      if (e.key === "Escape" && !submitting) handleClose();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, submitting]);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  if (!isOpen) return null;

  // ---------- Handlers ----------
  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    clearAlert();
    if (touched[name]) setErrors((prev) => ({ ...prev, [name]: validateField(name, value) }));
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
      e.target.value = ""; // allow re-picking the same file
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
    setTouched({ itemName: true, location: true, description: true, secretMark: true });

    const firstInvalid = Object.keys(validationErrors)[0];
    if (firstInvalid) {
      const ids = { itemName: "itemName", location: "location", description: "description", secretMark: "secretMark", photo: "photoButton" };
      document.getElementById(ids[firstInvalid] || firstInvalid)?.focus();
      return;
    }

    // Build multipart body
    const formData = new FormData();
    formData.append("item_type", values.reportType);
    formData.append("item_name", values.itemName.trim());
    formData.append("category", values.category);
    formData.append("item_location", values.location.trim());
    formData.append("item_description", values.description.trim());
    formData.append("secret_details", values.secretMark.trim());
    if (file) formData.append("image", file); // field name must match multer's upload.single("image")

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
            : "Unable to submit your report. Please try again."
        ),
      });
    }
  };

  const showError = (name) => (touched[name] ? errors[name] : "");

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4 font-mono text-black"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) handleClose(); // click on backdrop
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="report-modal-title"
        className="my-auto w-full max-w-3xl rounded-md border border-black bg-white shadow-xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b-2 border-black px-7 py-5">
          <h2 id="report-modal-title" className="text-xs font-bold uppercase tracking-wide">
            [ Report Lost or Found Item ]
          </h2>
          <button
            type="button"
            onClick={handleClose}
            disabled={submitting}
            aria-label="Close"
            className="text-sm font-bold disabled:opacity-40"
          >
            [ X ]
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="px-7 pb-6 pt-5">
          <div className="space-y-5">
            <Alert type={alert.type} message={alert.message} onClose={clearAlert} />

            {/* Row 1: report type + item name */}
            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label htmlFor="reportType" className={labelCls}>[ Report Type ]</label>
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
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </select>
                {showError("reportType") && <p className={errCls}>{errors.reportType}</p>}
              </div>

              <div>
                <label htmlFor="itemName" className={labelCls}>[ Item Name ]</label>
                <input
                  id="itemName"
                  name="itemName"
                  type="text"
                  maxLength={100}
                  placeholder="e.g., Flash Drive, Umbrella"
                  value={values.itemName}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  aria-invalid={!!showError("itemName")}
                  className={controlCls(showError("itemName"))}
                />
                {showError("itemName") && <p className={errCls}>{errors.itemName}</p>}
              </div>
            </div>

            {/* Row 2: category + location */}
            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label htmlFor="category" className={labelCls}>[ Category ]</label>
                <select
                  id="category"
                  name="category"
                  value={values.category}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  className={controlCls(showError("category"))}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                {showError("category") && <p className={errCls}>{errors.category}</p>}
              </div>

              <div>
                <label htmlFor="location" className={labelCls}>
                  [ Location Last Seen / Found ]
                </label>
                <input
                  id="location"
                  name="location"
                  type="text"
                  maxLength={150}
                  placeholder="e.g., Room 302, Canteen"
                  value={values.location}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  aria-invalid={!!showError("location")}
                  className={controlCls(showError("location"))}
                />
                {showError("location") && <p className={errCls}>{errors.location}</p>}
              </div>
            </div>

            {/* Description */}
            <div>
              <label htmlFor="description" className={labelCls}>[ Description ]</label>
              <textarea
                id="description"
                name="description"
                rows={3}
                maxLength={1000}
                placeholder="Provide general colors, brands, or details..."
                value={values.description}
                onChange={handleChange}
                onBlur={handleBlur}
                aria-invalid={!!showError("description")}
                className={`${controlCls(showError("description"))} resize-y`}
              />
              {showError("description") && <p className={errCls}>{errors.description}</p>}
            </div>

            {/* Secret identifying mark (hidden from public) */}
            <div className="rounded-sm border-2 border-dashed border-black p-5">
              <label htmlFor="secretMark" className={labelCls}>
                [ Secret Identifying Mark / Proof Details ]
              </label>
              <input
                id="secretMark"
                name="secretMark"
                type="text"
                maxLength={500}
                placeholder="e.g., Scratch near charging port, sticker, wallpaper"
                value={values.secretMark}
                onChange={handleChange}
                onBlur={handleBlur}
                aria-invalid={!!showError("secretMark")}
                aria-describedby="secretMark-note"
                className={controlCls(showError("secretMark"))}
              />
              {showError("secretMark") && <p className={errCls}>{errors.secretMark}</p>}
              <p id="secretMark-note" className="mt-2 text-[10px] uppercase">
                [ This info is hidden from public view. Used by admins to verify ownership. ]
              </p>
            </div>

            {/* Photo upload */}
            <div>
              <label htmlFor="photoButton" className={labelCls}>[ Upload Photo (Optional) ]</label>
              <div
                className={`flex items-stretch overflow-hidden rounded-md border-2 ${
                  errors.photo ? "border-red-600" : "border-black"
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
                  className="border-r-4 border-black bg-white px-4 py-3 text-xs font-bold uppercase hover:bg-gray-100"
                >
                  [ Choose File ]
                </button>
                <span className="flex min-w-0 flex-1 items-center truncate px-3 text-xs">
                  {file ? file.name : "No file chosen"}
                </span>
                {file && (
                  <button
                    type="button"
                    onClick={removeFile}
                    className="px-3 text-[11px] font-bold uppercase hover:underline"
                  >
                    [ Remove ]
                  </button>
                )}
              </div>
              {errors.photo ? (
                <p className={errCls}>{errors.photo}</p>
              ) : (
                <p className="mt-1 text-[10px] uppercase text-gray-500">
                  [ JPG, PNG or WEBP, up to {MAX_IMAGE_MB} MB ]
                </p>
              )}
            </div>
          </div>

          {/* Footer */}
          <div className="mt-6 flex justify-end gap-3 border-t-2 border-black pt-5">
            <button
              type="button"
              onClick={handleClose}
              disabled={submitting}
              className="rounded-md border-2 border-black bg-white px-6 py-3 text-[11px] font-bold uppercase hover:bg-gray-100 disabled:opacity-50"
            >
              [ Cancel ]
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-md border-2 border-black bg-black px-6 py-3 text-[11px] font-bold uppercase text-white hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? "[ Submitting… ]" : "[ Submit Report ]"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
