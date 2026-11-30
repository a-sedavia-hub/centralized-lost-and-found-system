import { useEffect, useState } from "react";
import { getErrorMessage } from "../services/api";
import { getClaims, decideClaim } from "../services/adminApi";
import Button from "../components/Button";
import Modal from "../components/Layout/Modal";
import StatusBadge from "../components/StatusBadge";
import formatDate from "../utils/formatDate";
import { notifyClaimsChanged } from "../utils/syncEvents";

const FILTERS = ["All", "Pending", "Approved", "Rejected"];

export default function ClaimRequests() {
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [filter, setFilter] = useState("All");
  const [decision, setDecision] = useState(null); // { claim, status } waiting for confirmation
  const [reloadKey, setReloadKey] = useState(0); // bump to load the list again

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const list = await getClaims();
        if (!cancelled) setClaims(list);
      } catch (err) {
        if (!cancelled) setError(getErrorMessage(err, "Could not load claim requests."));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  // Called from the confirm dialog: sends the decision to the backend
  const confirmDecision = async () => {
    const { claim, status } = decision;
    setBusyId(claim.id);
    setError("");
    setNotice("");
    try {
      const result = await decideClaim(claim.id, status);
      setClaims((prev) => prev.map((c) => (c.id === claim.id ? { ...c, status } : c)));
      setNotice(result?.message || `Claim ${status.toLowerCase()}.`);
      // Approving also closes the other open claims for that item, so reload to show them
      if (status === "Approved") setReloadKey((k) => k + 1);
      // Tells the sidebar to refresh its pending-claims badge.
      notifyClaimsChanged();
    } catch (err) {
      setError(getErrorMessage(err, `Could not mark the claim as ${status.toLowerCase()}.`));
      // Someone else already decided it: show the current list and refresh the badge too
      if (err.response?.status === 409) {
        setReloadKey((k) => k + 1);
        notifyClaimsChanged();
      }
    } finally {
      setBusyId(null);
      setDecision(null);
    }
  };

  // Pending claims first, then decided ones.
  const sorted = [...claims].sort(
    (a, b) => Number(b.status === "Pending") - Number(a.status === "Pending")
  );
  const visible = filter === "All" ? sorted : sorted.filter((c) => c.status === filter);
  const approving = decision?.status === "Approved";

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold text-ink">Verify Claim Requests</h1>

      {error && (
        <p role="alert" className="mb-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {notice && (
        <p role="status" className="mb-4 rounded-md border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
          {notice}
        </p>
      )}

      {/* Show all claims or only one status */}
      <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Filter claims by status">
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

      {!loading && visible.length === 0 && (
        <p className="rounded-lg border border-dashed border-line bg-surface p-6 text-sm text-muted">
          {claims.length === 0
            ? "No claim requests yet. New claims will appear here for verification."
            : `No ${filter.toLowerCase()} claims.`}
        </p>
      )}

      <div className="flex max-w-2xl flex-col gap-4">
        {visible.map((c) => {
          const isPending = c.status === "Pending";
          const busy = busyId !== null; // one decision at a time: lock every card while saving
          return (
            <article key={c.id} className="rounded-lg border border-line bg-surface p-5">
              <header className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
                <StatusBadge status={c.status} />
                <span className="text-sm text-muted">{formatDate(c.date)}</span>
              </header>

              <h2 className="text-lg font-semibold text-ink">{c.item}</h2>
              {c.location && <p className="text-xs text-muted">{c.location}</p>}
              <p className="mt-1 text-sm text-muted">
                Claimed by <span className="font-medium text-ink">{c.claimedBy}</span>
                {c.claimedByEmail && <span className="block text-xs">{c.claimedByEmail}</span>}
              </p>

              <div className="mt-3 rounded-md border border-dashed border-line bg-page p-3 text-sm text-ink">
                <span className="font-semibold">Proof provided:</span> “{c.proof}”
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={!isPending || busy}
                  onClick={() => setDecision({ claim: c, status: "Approved" })}
                  className="rounded-md bg-brand px-3 py-2 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Approve
                </button>
                <button
                  type="button"
                  disabled={!isPending || busy}
                  onClick={() => setDecision({ claim: c, status: "Rejected" })}
                  className="rounded-md border border-line px-3 py-2 text-sm font-semibold text-ink transition hover:bg-brand-light hover:text-brand disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Reject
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