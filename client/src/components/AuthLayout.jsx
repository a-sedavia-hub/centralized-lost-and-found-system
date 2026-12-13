
import { useState } from "react";
import { Link,Outlet } from "react-router-dom";
import BrandMark from "./BrandMark";
import Alert from "./Alert";
import Modal from "./Layout/Modal";
import { CATEGORIES } from "../constants/Categories";
import bg from "../assets/HomePage.jpg";

const REPORT_TYPES = [
  { label: "I Lost an Item", value: "Lost" },
  { label: "I Found an Item", value: "Found" },
];

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_MB = 5;

const labelCls = "mb-1.5 block text-sm font-semibold text-ink";
const errCls = "mt-1 text-xs text-red-600";

const controlCls = (hasError) =>
  `w-full rounded-md border bg-surface px-3.5 py-2 text-sm text-ink outline-none placeholder:text-muted/70 focus:ring-2 focus:ring-brand/25 ${
    hasError ? "border-red-600" : "border-line focus:border-brand"
  }`;

// Eye icon
function EyeIcon({ crossed = false }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {crossed ? (
        <>
          <path d="M17.9 17.9A10.4 10.4 0 0 1 12 19C5.6 19 2 12 2 12a18.5 18.5 0 0 1 4.1-5.1M9.9 5.2A9.7 9.7 0 0 1 12 5c6.4 0 10 7 10 7a18.6 18.6 0 0 1-2.2 3.2M14.1 14.1a3 3 0 1 1-4.2-4.2" />
          <path d="m2 2 20 20" />
        </>
      ) : (
        <>
          <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
          <circle cx="12" cy="12" r="3" />
        </>
      )}
    </svg>
  );
}

// Authentication field
export function Field({
  id,
  label,
  type = "text",
  autoComplete,
  placeholder,
  value,
  onChange,
  onBlur,
  error,
  hint,
  required = true,
}) {
  const isPassword = type === "password";
  const [showPassword, setShowPassword] = useState(false);
  

  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-ink">
        {label}
      </label>

      <div className="relative">
        <input
          id={id}
          name={id}
          type={isPassword && showPassword ? "text" : type}
          autoComplete={autoComplete}
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          onBlur={onBlur}
          required={required}
          aria-invalid={Boolean(error)}
          aria-describedby={
            error ? `${id}-error` : hint ? `${id}-hint` : undefined
          }
          className={`w-full rounded-md border px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 ${
            isPassword ? "pr-10" : ""
          } ${
            error
              ? "border-red-500 focus:ring-red-500"
              : "border-line focus:ring-brand"
          }`}
        />

        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((show) => !show)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
            className="absolute inset-y-0 right-0 flex items-center px-3 text-muted transition hover:text-ink"
          >
            <EyeIcon crossed={showPassword} />
          </button>
        )}
      </div>

      {error && (
        <p id={`${id}-error`} className="mt-1 text-xs text-red-600">
          {error}
        </p>
      )}

      {!error && hint && (
        <p id={`${id}-hint`} className="mt-1 text-xs text-muted">
          {hint}
        </p>
      )}
    </div>
  );
}

// Main AuthLayout
export default function AuthLayout({
  title,
  children,
  subtitle = "Lost & Found Portal",
  variant = "auth",
  isOpen,
  reportProps,
  editItemProps,
}) {
  // Report modal
  if (variant === "report") {
    if (!isOpen || !reportProps) return null;
    return <ReportFormLayout {...reportProps} />;
  }

  // Edit item modal
  if (variant === "edit-item") {
    if (!isOpen || !editItemProps) return null;
    return <EditItemFormLayout {...editItemProps} />;
  }

// Login and Register layout
  return (
    <div
      className="relative flex min-h-screen items-center justify-center bg-cover bg-center px-4 py-8"
      style={{
        backgroundImage: `linear-gradient(rgba(255,255,255,0.25), rgba(255,255,255,0.25)), url(${bg})`,
      }}
    >
      {/* Back button */}
      <Link
        to="/"
        className="absolute left-4 top-4 rounded-md border border-gray-500 bg-white/80 px-3 py-1.5 text-sm font-semibold text-gray-900 transition hover:bg-white"
      >
        &larr; Back
      </Link>

      <div className="w-full max-w-sm rounded-xl border border-line bg-surface/95 p-6 shadow-md">
        <div className="mb-6 flex flex-col items-center text-center">
          <BrandMark
            className="flex-col gap-2"
            imgClassName="h-14 w-14 object-contain"
            textClassName="text-xl font-bold text-ink"
          />

          {title && (
            <h1 className="mt-2 text-base font-semibold text-ink">{title}</h1>
          )}

          {subtitle && <p className="mt-1 text-xs text-muted">{subtitle}</p>}
        </div>

        {children || <Outlet />}
      </div>
    </div>
  );
}
 
// Reusable Report Form Design
function ReportFormLayout({
  values,
  errors,
  touched,
  file,
  submitting,
  alert,
  handleChange,
  handleBlur,
  handleFileChange,
  removeFile,
  handleSubmit,
  handleClose,
  clearAlert,
  fileInputRef,
  firstFieldRef,
}) {
  const showError = (name) => (touched?.[name] ? errors?.[name] : "");

  return (
    <Modal
      isOpen={true}
      onClose={handleClose}
      title="Report Lost or Found Item"
      maxWidthClass="max-w-3xl"
      disableClose={submitting}
      headerClassName="bg-brand px-6 py-4 text-white"
      closeButtonClassName="text-white/80 hover:bg-white/15 hover:text-white"
      bodyClassName="p-6"
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4 text-ink">
        <Alert
          type={alert?.type}
          message={alert?.message}
          onClose={clearAlert}
        />

        {/* Report Type and Item Name */}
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
              {REPORT_TYPES.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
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

        {/* Category and Location */}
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
              {CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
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
              errors?.photo ? "border-red-600" : "border-line"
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

          {errors?.photo ? (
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

// Reusable Edit Item Form Design
function EditItemFormLayout({
  values,
  errors,
  categories,
  dirty,
  saving,
  error,
  handleChange,
  handleSubmit,
  handleClose,
  clearError,
}) {
  const fieldCls = (hasError) =>
    `w-full rounded-md border bg-surface px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 ${
      hasError
        ? "border-red-500 focus:ring-red-500"
        : "border-line focus:ring-brand"
    }`;

  return (
    <Modal
      isOpen={true}
      onClose={handleClose}
      title="Edit Item"
      maxWidthClass="max-w-xl"
      disableClose={saving}
      headerClassName="bg-brand px-6 py-4 text-white"
      closeButtonClassName="text-white/80 hover:bg-white/15 hover:text-white"
      bodyClassName="p-6"
    >
      <Alert
        type="error"
        message={error}
        onClose={clearError}
      />

      <form onSubmit={handleSubmit} noValidate className="space-y-4 text-ink">
        {/* Item Name */}
        <div>
          <label htmlFor="edit-item_name" className={labelCls}>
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

          {errors.item_name && (
            <p className={errCls}>{errors.item_name}</p>
          )}
        </div>

        {/* Report Type and Status */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="edit-item_type" className={labelCls}>
              Report Type
            </label>

            <select
              id="edit-item_type"
              name="item_type"
              value={values.item_type}
              onChange={handleChange}
              className={fieldCls(false)}
            >
              <option value="Lost">Lost</option>
              <option value="Found">Found</option>
            </select>
          </div>

          <div>
            <label htmlFor="edit-item_status" className={labelCls}>
              Status
            </label>

            <select
              id="edit-item_status"
              name="item_status"
              value={values.item_status}
              onChange={handleChange}
              className={fieldCls(false)}
            >
              <option value="Unclaimed">Unclaimed</option>
              <option value="Claimed">Claimed</option>
            </select>
          </div>
        </div>

        {/* Category and Location */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="edit-category" className={labelCls}>
              Category
            </label>

            <select
              id="edit-category"
              name="category"
              value={values.category}
              onChange={handleChange}
              className={fieldCls(false)}
            >
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="edit-item_location" className={labelCls}>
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
              <p className={errCls}>{errors.item_location}</p>
            )}
          </div>
        </div>

        {/* Description */}
        <div>
          <label htmlFor="edit-item_description" className={labelCls}>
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
            <p className={errCls}>{errors.item_description}</p>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2.5 border-t border-line pt-4">
          {!dirty && !saving && (
            <span className="mr-auto text-xs text-muted">
              No changes yet.
            </span>
          )}

          <button
            type="button"
            onClick={handleClose}
            disabled={saving}
            className="rounded-md bg-gray-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-gray-600 disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={!dirty || saving}
            className="rounded-md bg-brand px-5 py-2 text-sm font-semibold text-white transition hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? "Saving…" : "Save Changes"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
