// Tells other parts of the page (e.g. the sidebar's pending-claims badge) that claims changed.
// The sidebar listens for this same event name, so call notifyClaimsChanged() after ANY action that
// changes claims: approve / reject, and also deleting an item (its claims are deleted with it).
export const CLAIMS_CHANGED = "claims:changed";

export function notifyClaimsChanged() {
  window.dispatchEvent(new Event(CLAIMS_CHANGED));
}