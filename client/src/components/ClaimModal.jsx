import { useEffect, useRef, useState } from "react";
import api, { getErrorMessage } from "../api/axios";
import Alert from "./Alert";
import Button from "./Button";
import Modal from "./Layout/Modal";

const MIN_PROOF = 10;
const MAX_PROOF = 1000;

function validateProof(text) {
  const v = text.trim();
  if (!v) return "Please describe how you can prove this item is yours.";
  if (v.length < MIN_PROOF)
    return `Please write at least ${MIN_PROOF} characters so the admin can verify you.`;
  if (v.length > MAX_PROOF) return `Keep it under ${MAX_PROOF} characters.`;
  return "";
}

/**
 * Claim Verification modal (student side).
 * A student says "this found item is mine" and gives proof only the owner would know.
 * An admin then approves or rejects the claim.
 *
 * Props:
 *   item       the item row being claimed (null = modal closed)
 *   onClose    () => void
 *   onSuccess  (data) => void   called with the server response after the claim is filed
 *
 * Backend: POST /api/claims  { item_id, proof_details }  ->  201 { message, claim }
 * Tip: render it with key={item?.item_id} so the form starts empty for every item.
 */
export default function ClaimModal({ item, onClose, onSuccess }) {
  const [proof, setProof] = useState("");
  const [touched, setTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [alert, setAlert] = useState({ type: "", message: "" });

  const textareaRef = useRef(null);
  const timerRef = useRef(null);
  useEffect(() => () => clearTimeout(timerRef.current), []);

  if (!item) return null;

  const filed = alert.type === "success"; // claim already sent
  const error = touched ? validateProof(proof) : "";

  const handleSubmit = async (e) => {
    e.preventDefault();
    setAlert({ type: "", message: "" });
    setTouched(true);

    if (validateProof(proof)) {
      textareaRef.current?.focus();
      return;
    }

    try {
      setSubmitting(true);
      const res = await api.post("/claims", {
        item_id: item.item_id,
        proof_details: proof.trim(),
      });
      setAlert({
        type: "success",
        message:
          res.data?.message ||
          "Claim submitted! An admin will review your proof.",
      });
      onSuccess?.(res.data);
      timerRef.current = setTimeout(() => onClose?.(), 1500);
    } catch (err) {
      const status = err.response?.status;
      setAlert({
        type: "error",
        message: getErrorMessage(
          err,
          status === 409
            ? "You already filed a claim for this item."
            : status === 401
              ? "Please log in again to claim this item."
              : "Unable to submit your claim. Please try again.",
        ),
      });
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen
      onClose={onClose}
      title="Claim Verification"
      maxWidthClass="max-w-2xl"
      headerClassName="bg-brand px-6 py-4 text-white"
      closeButtonClassName="text-white/90 hover:bg-white/15 hover:text-white"
      disableClose={submitting && !filed}
    >
      {/* Item being claimed */}
      <div className="mb-4 rounded-md border border-line bg-page p-3 text-sm">
        <div className="flex items-start justify-between gap-2">
          <p className="font-bold text-brand">{item.item_name}</p>
          <span className="shrink-0 rounded-md bg-green-100 px-2 py-1 text-xs font-semibold text-green-700">
            {item.item_type}
          </span>
        </div>
        <p className="mt-1 text-muted">
          {[item.category, item.item_location].filter(Boolean).join(" • ")}
        </p>
      </div>

      <Alert
        type={alert.type || "success"}
        message={alert.message}
        onClose={() => setAlert({ type: "", message: "" })}
      />

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label
            htmlFor="claim-proof"
            className="mb-1 block text-sm font-medium text-ink"
          >
            Proof of ownership
          </label>
          <textarea
            id="claim-proof"
            ref={textareaRef}
            rows={5}
            maxLength={MAX_PROOF}
            value={proof}
            disabled={filed}
            onChange={(e) => {
              setProof(e.target.value);
              setAlert({ type: "", message: "" });
            }}
            onBlur={() => setTouched(true)}
            placeholder="e.g., Scratch near the charging port, a sticker on the back, the wallpaper, what is inside the bag..."
            aria-invalid={Boolean(error)}
            aria-describedby={error ? "claim-proof-error" : "claim-proof-hint"}
            className={`w-full resize-y rounded-md border px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 ${
              error
                ? "border-red-500 focus:ring-red-500"
                : "border-line focus:ring-brand"
            }`}
          />
          <div className="mt-1 flex items-start justify-between gap-3 text-xs">
            {error ? (
              <p id="claim-proof-error" className="text-red-600">
                {error}
              </p>
            ) : (
              <p id="claim-proof-hint" className="text-muted">
                Share details only the real owner would know. An admin will
                check them against the finder&apos;s private notes.
              </p>
            )}
            <span className="shrink-0 text-muted">
              {proof.length}/{MAX_PROOF}
            </span>
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-line pt-4">
          <Button
            variant="secondary"
            onClick={onClose}
            disabled={submitting && !filed}
          >
            {filed ? "Close" : "Cancel"}
          </Button>
          <Button
            type="submit"
            loading={submitting}
            loadingText={filed ? "Submitted" : "Submitting…"}
            disabled={filed}
          >
            Submit Claim
          </Button>
        </div>
      </form>
    </Modal>
  );
}
