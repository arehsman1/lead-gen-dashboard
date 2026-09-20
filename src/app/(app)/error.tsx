"use client";

import { useEffect } from "react";
import { AlertTriangle } from "lucide-react";

/**
 * Without this file, any server-side error inside the (app) layout falls
 * through to Next.js's generic "An unexpected error occurred" message with
 * no detail — which is what you'll see if the backend is unreachable, a
 * fetch fails, or an API call returns an error status. This surfaces the
 * real message instead. Single-operator tool, no untrusted users — showing
 * the actual error is more useful here than hiding it.
 */
export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Also lands in server logs (journalctl -u lead-gen-dashboard) since
    // this runs after the error already propagated server-side, but
    // logging it here too makes it visible in the browser console.
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-6 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-critical-bg text-critical">
        <AlertTriangle size={24} strokeWidth={2} />
      </div>
      <h1 className="text-lg font-semibold text-ink">Something went wrong</h1>
      <p className="mt-2 max-w-md text-sm text-ink-soft">{error.message || "An unexpected error occurred."}</p>
      {error.digest && (
        <p className="mt-1 text-xs text-na">
          Digest: <code>{error.digest}</code> — check{" "}
          <code>sudo journalctl -u lead-gen-dashboard -n 50</code> for the full stack trace.
        </p>
      )}
      <p className="mt-3 max-w-md text-xs text-ink-soft">
        Most common cause: the backend isn&apos;t reachable. Check it&apos;s running
        (<code>sudo systemctl status lead-gen-be</code>) and that{" "}
        <code>NEXT_PUBLIC_API_URL</code> in <code>.env.local</code> points at it correctly.
      </p>
      <button
        onClick={reset}
        className="mt-6 rounded-lg bg-action px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-navy-2"
      >
        Try again
      </button>
    </div>
  );
}
