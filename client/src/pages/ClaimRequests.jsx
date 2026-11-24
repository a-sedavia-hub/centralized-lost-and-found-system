import { useEffect, useState } from "react";
import { getErrorMessage } from "../services/api";
import { getClaims, decideClaim } from "../services/adminApi";
import StatusBadge from "../components/StatusBadge";
import formatDate from "../utils/formatDate";

export default function ClaimRequests() {
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyAction, setBusyAction] = useState({ id: null, decision: null });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const list = await getClaims();
        if (!cancelled) setClaims(list);
      } catch (err) {
        if (!cancelled)
          setError(getErrorMessage(err, "Could not load claim requests."));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const decide = async (id, status) => {
    setBusyAction({ id, decision: status });
    setError("");
    try {
      await decideClaim(id, status);
      setClaims((prev) =>
        prev.map((c) => (c.id === id ? { ...c, status } : c)),
      );
      // Tells the sidebar to refresh its pending-claims badge.
      window.dispatchEvent(new Event("claims:changed"));
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          `Could not mark the claim as ${status.toLowerCase()}.`,
        ),
      );
    } finally {
      setBusyAction({ id: null, decision: null });
    }
  };

  // Pending claims first, then decided ones.
  const sorted = [...claims].sort(
    (a, b) =>
      Number(String(b.status).toLowerCase() === "pending") -
      Number(String(a.status).toLowerCase() === "pending"),
  );

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold text-ink">
        Verify Claim Requests
      </h1>

      {error && (
        <p
          role="alert"
          className="mb-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </p>
      )}

      {loading && <p className="text-sm text-muted">Loading claim requests…</p>}

      {!loading && sorted.length === 0 && (
        <p className="rounded-lg border border-dashed border-line bg-surface p-6 text-sm text-muted">
          No claim requests yet. New claims will appear here for verification.
        </p>
      )}

      <div className="flex max-w-2xl flex-col gap-4">
        {sorted.map((c) => {
          const isPending = String(c.status).toLowerCase() === "pending";
          const busy = busyAction.id === c.id;
          const isSavingApprove = busy && busyAction.decision === "Approved";
          const isSavingReject = busy && busyAction.decision === "Rejected";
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
                  disabled={!isPending || busy}
                  onClick={() => decide(c.id, "Approved")}
                  className="rounded-md bg-brand px-3 py-2 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {isSavingApprove ? "Saving" : "Approve"}
                </button>
                <button
                  type="button"
                  disabled={!isPending || busy}
                  onClick={() => decide(c.id, "Rejected")}
                  className="rounded-md border border-line px-3 py-2 text-sm font-semibold text-ink transition hover:bg-brand-light hover:text-brand disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {isSavingReject ? "Saving" : "Reject"}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
