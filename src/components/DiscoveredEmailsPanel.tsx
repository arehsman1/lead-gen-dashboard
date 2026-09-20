import { CheckCircle2, HelpCircle, Mail, ShieldAlert, XCircle } from "lucide-react";
import { DiscoveredEmail } from "@/lib/types";

const STATUS_CONFIG: Record<
  DiscoveredEmail["verification_status"],
  { icon: React.ReactNode; text: string; bg: string; label: string }
> = {
  valid: { icon: <CheckCircle2 size={13} />, text: "text-strong", bg: "bg-strong-bg", label: "Valid" },
  risky: { icon: <ShieldAlert size={13} />, text: "text-watch", bg: "bg-watch-bg", label: "Risky" },
  invalid: { icon: <XCircle size={13} />, text: "text-critical", bg: "bg-critical-bg", label: "Invalid" },
  unknown: { icon: <HelpCircle size={13} />, text: "text-ink-soft", bg: "bg-bg-soft", label: "Unknown" },
};

type Props = {
  emails: DiscoveredEmail[];
  showEmpty?: boolean;
  websiteAccessStatus?: string | null;
};

/**
 * Lists every email found on the business website.
 * Multiple addresses are shown clearly; primary is marked for outreach.
 */
export default function DiscoveredEmailsPanel({ emails, showEmpty = false, websiteAccessStatus }: Props) {
  if (emails.length === 0) {
    if (!showEmpty) return null;
    const blocked =
      websiteAccessStatus &&
      ["blocked", "captcha_required", "timeout", "error"].includes(websiteAccessStatus);
    return (
      <div className="mb-6 rounded-xl border border-dashed border-line bg-white p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-bg-soft text-ink-soft">
            <Mail size={16} />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-ink">Emails on website</h2>
            <p className="mt-1 text-sm text-ink-soft">
              {blocked
                ? "We couldn’t fully crawl this site (blocked or protected). Try again later, or open the website and check contact pages manually."
                : "No contact email found on this business’s website yet. Use “Find email on website” to crawl the site."}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mb-6 rounded-xl border border-line bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-ink">Emails on website</h2>
          <p className="mt-0.5 text-xs text-ink-soft">
            Found by crawling this business’s own site — not public directories.
            {emails.length > 1 ? (
              <span className="ml-1 font-medium text-ink">{emails.length} addresses found.</span>
            ) : null}
          </p>
        </div>
        {emails.length > 1 && (
          <span className="rounded-full bg-action/10 px-2.5 py-1 text-[11px] font-semibold text-action">
            {emails.length} emails
          </span>
        )}
      </div>

      <ul className="mt-4 space-y-2">
        {emails.map((e) => {
          const cfg = STATUS_CONFIG[e.verification_status];
          return (
            <li
              key={e.id}
              className={`flex flex-wrap items-center justify-between gap-3 rounded-lg border px-3.5 py-3 ${
                e.is_primary ? "border-action/30 bg-action/5" : "border-line bg-bg-soft/50"
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={`mailto:${e.email}`}
                    className="truncate text-sm font-medium text-ink hover:text-action hover:underline"
                  >
                    {e.email}
                  </a>
                  {e.is_primary && (
                    <span className="rounded-full bg-action px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
                      Primary
                    </span>
                  )}
                  {e.is_disposable && (
                    <span className="rounded-full bg-critical-bg px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-critical">
                      Disposable
                    </span>
                  )}
                </div>
                {e.source_page && (
                  <p className="mt-1 truncate text-[11px] text-ink-soft" title={e.source_page}>
                    Found on{" "}
                    <a
                      href={e.source_page}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="text-action hover:underline"
                    >
                      {e.source_page.replace(/^https?:\/\//, "")}
                    </a>
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${cfg.bg} ${cfg.text}`}
                >
                  {cfg.icon}
                  {cfg.label}
                </span>
                {typeof e.confidence_score === "number" && (
                  <span className="text-[11px] tabular-nums text-ink-soft">
                    {Math.round(e.confidence_score)}%
                  </span>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      {emails.some((e) => e.is_primary) && emails.length > 1 && (
        <p className="mt-3 text-xs text-ink-soft">
          Outreach uses the <span className="font-medium text-ink">Primary</span> address. Other
          addresses stay listed so you can switch if needed.
        </p>
      )}
    </div>
  );
}
