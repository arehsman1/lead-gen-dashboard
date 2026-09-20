"use client";

/**
 * Catches errors that happen in the root layout itself, which src/app/(app)
 * /error.tsx can't catch since that boundary lives *inside* the layout it's
 * meant to protect. Rare in practice (this project's root layout has no
 * data fetching of its own) but Next.js won't build without one warning
 * about unhandled root-level errors, and it's a real gap otherwise. Has to
 * render its own <html>/<body> since the real root layout already failed.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html>
      <body style={{ fontFamily: "system-ui, sans-serif" }}>
        <div
          style={{
            display: "flex",
            minHeight: "100vh",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: "24px",
            textAlign: "center",
          }}
        >
          <h1 style={{ fontSize: "18px", fontWeight: 600, color: "#111827" }}>
            Something went wrong
          </h1>
          <p style={{ marginTop: "8px", maxWidth: "28rem", fontSize: "14px", color: "#475569" }}>
            {error.message || "An unexpected error occurred."}
          </p>
          {error.digest && (
            <p style={{ marginTop: "4px", fontSize: "12px", color: "#94A3B8" }}>
              Digest: {error.digest} — check{" "}
              <code>sudo journalctl -u lead-gen-dashboard -n 50</code> for the full stack
              trace.
            </p>
          )}
          <button
            onClick={reset}
            style={{
              marginTop: "24px",
              borderRadius: "8px",
              backgroundColor: "#2563EB",
              padding: "8px 16px",
              fontSize: "14px",
              fontWeight: 500,
              color: "#fff",
              border: "none",
              cursor: "pointer",
            }}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
