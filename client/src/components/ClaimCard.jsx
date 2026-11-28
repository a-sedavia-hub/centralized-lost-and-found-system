import Button from "./Button";

const STATUS_STYLES = {
  Pending: "bg-yellow-100 text-yellow-800",
  Approved: "bg-green-100 text-green-700",
  Rejected: "bg-red-100 text-red-700",
};

/**
 * One claim for the admin to review.
 * Shows the item, the claimant, the proof they wrote and (if the server sends it)
 * the finder's private "secret details", so the admin can compare the two.
 * Approve / Reject buttons only appear while the claim is Pending.
 */
export default function ClaimCard({ claim, onApprove, onReject, busy = false }) {
  const pending = claim.claim_status === "Pending";

  return (
    <article className="rounded-lg border border-line bg-surface p-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="font-bold text-brand">{claim.item_name}</h2>
          <p className="text-xs text-muted">
            {[claim.item_type, claim.category, claim.item_location]
              .filter(Boolean)
              .join(" • ")}
          </p>
        </div>

        <span
          className={`rounded-md px-2 py-1 text-xs font-semibold ${
            STATUS_STYLES[claim.claim_status] ?? "bg-gray-100 text-ink"
          }`}
        >
          {claim.claim_status}
        </span>
      </div>

      <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-xs text-muted">Claimant</dt>
          <dd className="text-ink">
            {claim.claimant_name || `User #${claim.claimant_id}`}
            {claim.claimant_email && (
              <span className="block text-xs text-muted">
                {claim.claimant_email}
              </span>
            )}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-muted">Filed on</dt>
          <dd className="text-ink">
            {claim.date_filed
              ? new Date(claim.date_filed).toLocaleDateString()
              : "—"}
          </dd>
        </div>
      </dl>

      <div className="mt-3">
        <p className="text-xs text-muted">Proof from the claimant</p>
        <p className="mt-1 whitespace-pre-wrap rounded-md bg-page p-3 text-sm text-ink">
          {claim.proof_details}
        </p>
      </div>

      {claim.secret_details && (
        <div className="mt-3">
          <p className="text-xs text-muted">
            Finder&apos;s secret details (admin only)
          </p>
          <p className="mt-1 whitespace-pre-wrap rounded-md border border-dashed border-brand p-3 text-sm text-ink">
            {claim.secret_details}
          </p>
        </div>
      )}

      {pending && (
        <div className="mt-4 flex justify-end gap-2 border-t border-line pt-3">
          <Button
            variant="outline-danger"
            size="sm"
            onClick={() => onReject(claim)}
            disabled={busy}
          >
            Reject
          </Button>
          <Button
            variant="success"
            size="sm"
            onClick={() => onApprove(claim)}
            disabled={busy}
          >
            Approve
          </Button>
        </div>
      )}
    </article>
  );
}