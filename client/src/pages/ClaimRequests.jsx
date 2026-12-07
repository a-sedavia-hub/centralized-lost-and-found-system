import { useCallback, useEffect, useState } from "react";
import { getErrorMessage } from "../services/api";
import { getClaims, decideClaim } from "../services/adminApi";
import Alert from "../components/Alert";
import Button from "../components/Button";
import Modal from "../components/Layout/Modal";
import StatusBadge from "../components/StatusBadge";
import formatDate from "../utils/formatDate";

const FILTERS = ["All", "Pending", "Approved", "Rejected"];

export default function ClaimRequests() {
  const [claims, setClaims] = useState([]);
  const [filter, setFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busyAction, setBusyAction] = useState({ id: null, decision: null });
  const [decision, setDecision] = useState(null);

  // While any decision is saving, every card's buttons stay locked, because
  // approving one claim can change the others for the same item.
  const anyBusy = busyAction.id !== null;
  const busyId = busyAction.id;

  const loadClaims = useCallback(async () => {
    try {
      setClaims(await getClaims());
      setLoadFailed(false);
      setError("");
    } catch (err) {
      setLoadFailed(true);
      setError(getErrorMessage(err, "Could not load claim requests."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadClaims();
  }, [loadClaims]);

  const retryLoad = () => {
    setLoading(true);
    loadClaims();
  };

  // Quiet re-sync with the server: keeps the current list if the refresh fails.
  const refreshClaims = async () => {
    try {
      setClaims(await getClaims());
    } catch {
      // keep what is on screen
    }
  };

  const decide = async (id, status) => {
    if (anyBusy) return;

    setBusyAction({ id, decision: status });
    setError("");
    setNotice("");
    try {
      await decideClaim(id, status);
      setClaims((prev) =>
        prev.map((c) => (c.id === id ? { ...c, status } : c)),
      );
      setNotice(`Claim marked as ${status.toLowerCase()}.`);
      // Tells the sidebar to refresh its pending-claims badge.
      window.dispatchEvent(new Event("claims:changed"));
      // Pull the server's version in case the decision changed other claims.
      await refreshClaims();
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          `Could not mark the claim as ${status.toLowerCase()}.`,
        ),
      );
      // The claim may already have been decided elsewhere, so re-sync the list and badge.
      await refreshClaims();
      window.dispatchEvent(new Event("claims:changed"));
    } finally {
      setBusyAction({ id: null, decision: null });
    }
  };

  const confirmDecision = async () => {
    if (!decision || anyBusy) return;
    const { claim, status } = decision;
    await decide(claim.id, status);
    setDecision(null);
  };

  // Pending claims first, then decided ones.
  const sorted = [...claims].sort(
    (a, b) =>
      Number(String(b.status).toLowerCase() === "pending") -
      Number(String(a.status).toLowerCase() === "pending"),
  );
  const visible =
    filter === "All"
      ? sorted
      : sorted.filter(
          (c) => String(c.status).toLowerCase() === filter.toLowerCase(),
        );
  const approving = decision?.status === "Approved";

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold text-ink">
        Verify Claim Requests
      </h1>

      <Alert type="error" message={error} onClose={() => setError("")} />

      {notice && (
        <p
          role="status"
          className="mb-4 rounded-md border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700"
        >
          {notice}
        </p>
      )}

      {/* Show all claims or only one status */}
      <div
        className="mb-4 flex flex-wrap gap-2"
        role="group"
        aria-label="Filter claims by status"
      >
        {FILTERS.map((name) => (
          <Button
            key={name}
            size="sm"
            variant={filter === name ? "primary" : "secondary"}
            aria-pressed={filter === name}
            onClick={() => setFilter(name)}
          >
            {name}
          </Button>
        ))}
      </div>

      {loading && <p className="text-sm text-muted">Loading claim requests…</p>}

      {!loading && loadFailed && (
        <p className="text-sm text-muted">
          Couldn't load claim requests.{" "}
          <button
            type="button"
            onClick={retryLoad}
            className="font-semibold text-brand hover:underline"
          >
            Try again
          </button>
        </p>
      )}

      {!loading && !loadFailed && visible.length === 0 && (
        <p className="rounded-lg border border-dashed border-line bg-surface p-6 text-sm text-muted">
          {claims.length === 0
            ? "No claim requests yet. New claims will appear here for verification."
            : `No ${filter.toLowerCase()} claims.`}
        </p>
      )}

      <div className="flex max-w-2xl flex-col gap-4">
        {visible.map((c) => {
          const isPending = String(c.status).toLowerCase() === "pending";
          const isSavingApprove =
            busyAction.id === c.id && busyAction.decision === "Approved";
          const isSavingReject =
            busyAction.id === c.id && busyAction.decision === "Rejected";
          return (
            <article
              key={c.id}
              className="rounded-lg border border-line bg-surface p-5"
            >
              <header className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
                <StatusBadge status={c.status} />
                <span className="text-sm text-muted">{formatDate(c.date)}</span>
              </header>

              <h2 className="text-lg font-semibold text-ink">{c.item}</h2>
              {c.location && <p className="text-xs text-muted">{c.location}</p>}
              <p className="mt-1 text-sm text-muted">
                Claimed by{" "}
                <span className="font-medium text-ink">{c.claimedBy}</span>
              </p>

              <div className="mt-3 rounded-md border border-dashed border-line bg-page p-3 text-sm text-ink">
                <span className="font-semibold">Proof provided:</span> “
                {c.proof}”
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={!isPending || anyBusy}
                  onClick={() => decide(c.id, "Approved")}
                  className="rounded-md bg-brand px-3 py-2 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {isSavingApprove ? "Approving…" : "Approve"}
                </button>
                <button
                  type="button"
                  disabled={!isPending || anyBusy}
                  onClick={() => decide(c.id, "Rejected")}
                  className="rounded-md border border-line px-3 py-2 text-sm font-semibold text-ink transition hover:bg-brand-light hover:text-brand disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {isSavingReject ? "Rejecting…" : "Reject"}
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Confirm step so a click never decides a claim by accident */}
      <Modal
        isOpen={Boolean(decision)}
        onClose={() => setDecision(null)}
        title={approving ? "Approve this claim?" : "Reject this claim?"}
        maxWidthClass="max-w-md"
        disableClose={busyId !== null}
      >
        {decision && (
          <>
            <p className="text-sm text-ink">
              {approving
                ? `Confirm that ${decision.claim.claimedBy || "the claimant"} is the owner of “${decision.claim.item}”.`
                : `Reject ${decision.claim.claimedBy || "the claimant"}'s claim for “${decision.claim.item}”.`}
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <Button
                variant="secondary"
                onClick={() => setDecision(null)}
                disabled={busyId !== null}
              >
                Cancel
              </Button>
              <Button
                variant={approving ? "success" : "danger"}
                onClick={confirmDecision}
                loading={busyId !== null}
                loadingText="Saving…"
              >
                {approving ? "Yes, approve" : "Yes, reject"}
              </Button>
            </div>
          </>
        )}
      </Modal>
    </div>
  );
}
