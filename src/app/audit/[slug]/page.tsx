import { notFound } from "next/navigation";
import Image from "next/image";
import { Globe, MapPin } from "lucide-react";
import ScoreBadge from "@/components/ScoreBadge";
import { apiFetchServer } from "@/lib/api-server";
import { ApiError } from "@/lib/api";
import { FindingSeverity, PublicAuditReport } from "@/lib/types";

const SEVERITY_DOT: Record<FindingSeverity, string> = {
  strong: "bg-strong",
  watch: "bg-watch",
  critical: "bg-critical",
};

const CATEGORY_LABEL: Record<string, string> = {
  website_foundation: "Website Foundation",
  lead_generation: "Lead Generation",
  business_trust: "Business Trust",
  technical_seo: "Technical SEO",
  google_business: "Google Business Profile",
  reviews_trust: "Reviews & Trust",
  local_seo: "Local SEO",
};

/**
 * Spec section 18's clean audit URL (/audit/{slug}) — the link a lead
 * actually clicks, outside the (app) route group so it renders standalone
 * with no dashboard sidebar/auth, since whoever's viewing this isn't
 * logged into anything. Deliberately shows nothing that would reveal
 * this came from a lead-gen tool: no internal URLs, no dashboard links,
 * no Google Business Profile URL — same sanitization rules as the PDF
 * (spec section 17).
 */
export default async function PublicAuditPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  let report: PublicAuditReport;
  try {
    report = await apiFetchServer<PublicAuditReport>(`/api/public/audit/${slug}`);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  }

  return (
    <div className="min-h-screen bg-bg-soft">
      <div className="border-b border-line bg-navy">
        <div className="mx-auto flex max-w-3xl items-center gap-2.5 px-6 py-5">
          <Image src="/logo.png" alt="CalebReview" width={30} height={30} className="rounded-md" />
          <span className="text-sm font-semibold tracking-tight text-white">CALEBREVIEW</span>
        </div>
      </div>

      <div className="mx-auto max-w-3xl px-6 py-10">
        <h1 className="text-2xl font-semibold tracking-tight text-ink">{report.business_name} Business Audit Report</h1>
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-soft">
          {(report.industry || report.location) && (
            <span>
              {report.industry}
              {report.industry && report.location ? " · " : ""}
              {report.location}
            </span>
          )}
          {report.website && (
            <span className="flex items-center gap-1.5">
              <Globe size={13} />
              <a href={report.website} target="_blank" rel="noreferrer noopener" className="text-action hover:underline">
                {report.website}
              </a>
            </span>
          )}
          <span>{new Date(report.generated_at).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" })}</span>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <ScoreBadge label="Website" score={report.scores.website_score} size="lg" />
          <ScoreBadge label="Google Business" score={report.scores.google_business_score} size="lg" />
          <ScoreBadge label="Overall" score={report.scores.overall_score} size="lg" />
        </div>

        <div className="mt-8 rounded-xl border border-line bg-white">
          <div className="border-b border-line px-5 py-4">
            <h2 className="text-sm font-semibold text-ink">Findings</h2>
            <p className="mt-1 text-xs text-ink-soft">During our review, here&apos;s what we found.</p>
          </div>
          <div className="divide-y divide-line">
            {report.findings.length === 0 && (
              <p className="px-5 py-6 text-sm text-ink-soft">No findings recorded for this review.</p>
            )}
            {report.findings.map((f, i) => (
              <div key={f.id ?? i} className="flex gap-3 px-5 py-4">
                <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${SEVERITY_DOT[f.severity]}`} />
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-ink-soft">
                    {CATEGORY_LABEL[f.category] ?? f.category}
                  </p>
                  <p className="mt-0.5 text-sm font-medium text-ink">{f.label}</p>
                  <p className="mt-0.5 text-sm text-ink-soft">{f.detail}</p>
                  {f.recommendation && <p className="mt-0.5 text-sm italic text-action">{f.recommendation}</p>}
                </div>
              </div>
            ))}
          </div>
        </div>

        {report.recommended_services.length > 0 && (
          <div className="mt-6 rounded-xl border border-line bg-white p-5">
            <h2 className="text-sm font-semibold text-ink">Recommended Next Steps</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {report.recommended_services.map((s) => (
                <span key={s} className="rounded-full bg-action/10 px-3 py-1 text-xs font-medium text-action">
                  {s}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="mt-10 flex items-center gap-1.5 text-xs text-ink-soft">
          <MapPin size={12} />
          Prepared by the CalebReview Team · calebreview.com
        </div>
      </div>
    </div>
  );
}
