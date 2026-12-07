import { useCallback, useRef, useState } from "react";
import { getErrorMessage } from "../api/axios";

/**
 * Runs a request while keeping three things consistent for the page:
 *   pending  -> true while the request is in flight (use it to disable buttons / show "Saving…")
 *   error    -> a clear message from getErrorMessage when the request fails ("" otherwise)
 *   run      -> ignores a second click while one request is already running
 *
 *   const { run, pending, error, clearError } = useAsyncAction();
 *   const result = await run(() => deleteItem(id), { fallback: "Could not delete the item." });
 *   if (result.ok) { ...update the list... }
 *
 * run() never throws: it returns { ok: true, data } or { ok: false, error } (or { ok: false, skipped: true }).
 */
export default function useAsyncAction() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const inFlight = useRef(false);

  const run = useCallback(
    async (action, { fallback = "Something went wrong. Please try again." } = {}) => {
      if (inFlight.current) return { ok: false, skipped: true };
      inFlight.current = true;
      setPending(true);
      setError("");
      try {
        const data = await action();
        return { ok: true, data };
      } catch (err) {
        setError(getErrorMessage(err, fallback));
        return { ok: false, error: err };
      } finally {
        inFlight.current = false;
        setPending(false);
      }
    },
    [],
  );

  const clearError = useCallback(() => setError(""), []);

  return { run, pending, error, clearError };
}