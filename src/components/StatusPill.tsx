const STYLES: Record<string, string> = {
  complete: "bg-strong-bg text-strong",
  ready: "bg-strong-bg text-strong",
  sent: "bg-strong-bg text-strong",
  success: "bg-strong-bg text-strong",
  running: "bg-watch-bg text-watch",
  queued: "bg-watch-bg text-watch",
  generating: "bg-watch-bg text-watch",
  pending: "bg-watch-bg text-watch",
  draft: "bg-na-bg text-na",
  not_started: "bg-na-bg text-na",
  not_generated: "bg-na-bg text-na",
  no_email_found: "bg-na-bg text-na",
  access_blocked: "bg-watch-bg text-watch",
  failed: "bg-critical-bg text-critical",
  error: "bg-critical-bg text-critical",
};

const LABEL_OVERRIDES: Record<string, string> = {
  no_email_found: "No email on site",
  access_blocked: "Site blocked crawl",
  not_generated: "Not generated",
  not_started: "Not started",
};

function toLabel(value: string) {
  const key = value.toLowerCase().replace(/\s+/g, "_");
  if (LABEL_OVERRIDES[key]) return LABEL_OVERRIDES[key];
  return value
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function StatusPill({ status }: { status: string }) {
  const key = status.toLowerCase().replace(/\s+/g, "_");
  const style = STYLES[key] ?? "bg-na-bg text-na";
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${style}`}>
      {toLabel(status)}
    </span>
  );
}
