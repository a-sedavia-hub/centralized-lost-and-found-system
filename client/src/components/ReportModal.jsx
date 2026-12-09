
import { useCallback, useEffect, useRef, useState } from "react";
import api, { getErrorMessage } from "../api/axios";
import AuthLayout from "./AuthLayout";
import { CATEGORIES } from "../constants/Categories";

const REPORT_TYPES = [
  { label: "I Lost an Item", value: "Lost" },
  { label: "I Found an Item", value: "Found" },
];

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_MB = 5;

const INITIAL_VALUES = {
  reportType: "Lost",
  itemName: "",
  category: "Electronics / Gadgets",
  location: CATEGORIES[0] || "",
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
      return v ? "" : "Select a category.";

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

  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return "Photo must be a JPG, PNG, or WEBP image.";
  }

  if (file.size > MAX_IMAGE_MB * 1024 * 1024) {
    return `Photo must be ${MAX_IMAGE_MB} MB or smaller.`;
  }

  return "";
}

function validateAll(values, file, categories) {
  const errors = {};

  Object.keys(INITIAL_VALUES).forEach((name) => {
    const msg = validateField(name, values[name]);

    if (msg) errors[name] = msg;
  });

  if (!categories.includes(values.category)) {
    errors.category = "Select a category.";
  }

  const imgMsg = validateImage(file);

  if (imgMsg) errors.photo = imgMsg;

  return errors;
}

export default function ReportModal({ isOpen, onClose, onSuccess }) {
  const [values, setValues] = useState(INITIAL_VALUES);
  const [file, setFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [alert, setAlert] = useState({
    type: "",
    message: "",
  });

  const fileInputRef = useRef(null);
  const firstFieldRef = useRef(null);
  const timerRef = useRef(null);

  const clearAlert = () => {
    setAlert({ type: "", message: "" });
  };

  const resetForm = useCallback(() => {
    setValues(INITIAL_VALUES);
    setFile(null);
    setErrors({});
    setTouched({});
    setSubmitting(false);
    setAlert({ type: "", message: "" });

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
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

  useEffect(() => {
    return () => clearTimeout(timerRef.current);
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setValues((prev) => ({
      ...prev,
      [name]: value,
    }));

    clearAlert();

    if (touched[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: validateField(name, value),
      }));
    }
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;

    setTouched((prev) => ({
      ...prev,
      [name]: true,
    }));

    setErrors((prev) => ({
      ...prev,
      [name]: validateField(name, value),
    }));
  };

  const handleFileChange = (e) => {
    const picked = e.target.files?.[0] || null;
    const msg = validateImage(picked);

    clearAlert();

    if (msg) {
      setFile(null);

      setErrors((prev) => ({
        ...prev,
        photo: msg,
      }));

      e.target.value = "";
      return;
    }

    setFile(picked);

    setErrors((prev) => ({
      ...prev,
      photo: "",
    }));
  };

  const removeFile = () => {
    setFile(null);

    setErrors((prev) => ({
      ...prev,
      photo: "",
    }));

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    clearAlert();

    const validationErrors = validateAll(
      values,
      file,
      CATEGORIES
    );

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

      document
        .getElementById(ids[firstInvalid] || firstInvalid)
        ?.focus();

      return;
    }

    const formData = new FormData();

    formData.append("item_type", values.reportType);
    formData.append("item_name", values.itemName.trim());
    formData.append("category", values.category);
    formData.append("item_location", values.location.trim());
    formData.append("item_description", values.description.trim());
    formData.append("secret_details", values.secretMark.trim());

    if (file) {
      formData.append("image", file);
    }

    try {
      setSubmitting(true);

      const res = await api.post("/items", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      setAlert({
        type: "success",
        message:
          res.data?.message || "Report submitted successfully!",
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

  if (!isOpen) return null;

  return (
  <AuthLayout
    variant="report"
    isOpen={isOpen}
    reportProps={{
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
    }}
  />
);
}
