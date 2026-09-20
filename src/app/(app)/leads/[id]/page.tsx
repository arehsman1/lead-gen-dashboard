import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Phone, Globe, MapPin , ExternalLink } from "lucide-react";
import Topbar from "@/components/Topbar";
import ScoreBadge from "@/components/ScoreBadge";
import OpportunityBadge from "@/components/OpportunityBadge";
import StatusPill from "@/components/StatusPill";
import LeadActions from "@/components/LeadActions";
import DiscoveredEmailsPanel from "@/components/DiscoveredEmailsPanel";
import { apiFetchServer } from "@/lib/api-server";
import { ApiError } from "@/lib/api";
import { Audit, Business, DiscoveredEmail, FindingSeverity } from "@/lib/types";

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

export default async function LeadDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  let business: Business;
  try {
    business = await apiFetchServer<Business>(`/api/businesses/${id}`);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  }

  const audit = await apiFetchServer<Audit | null>(`/api/audits/business/${id}`);
  const discoveredEmails = await apiFetchServer<DiscoveredEmail[]>(`/api/businesses/${id}/discovered-emails`).catch(
    () => []
  );

  return (
    <div>
      <Link href="/leads" className="mb-4 inline-flex items-center gap-1.5 text-sm text-ink-soft hover:text-action">
        <ArrowLeft size={15} /> Back to Lead History
      </Link>

      <Topbar
        title={business.name}
        description={`${business.industry ?? ""} · ${business.location ?? ""}`}
        action={<LeadActions business={business} hasAudit={!!audit} />}
      />

      <div className="mb-6 grid grid-cols-1 gap-4 rounded-xl border border-line bg-white p-5 sm:grid-cols-3">
        <div className="flex items-start gap-2.5 text-sm">
          <Phone size={15} className="mt-0.5 shrink-0 text-ink-soft" />
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-ink-soft">Phone</p>
            <p className="mt-0.5 text-ink">{business.phone ?? "—"}</p>
          </div>
        </div>
        <div className="flex items-start gap-2.5 text-sm sm:col-span-2">
          <MapPin size={15} className="mt-0.5 shrink-0 text-ink-soft" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium uppercase tracking-wide text-ink-soft">Address &amp; links</p>
            {business.address ? (
              business.google_maps_url ? (
                <a
                  href={business.google_maps_url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="mt-0.5 inline-block text-ink transition-colors hover:text-action hover:underline"
                  title="Open this business on Google Maps"
                >
                  {business.address}
                </a>
              ) : (
                <p className="mt-0.5 text-ink">{business.address}</p>
              )
            ) : (
              <p className="mt-0.5 text-ink-soft">No address on file</p>
            )}
            <div className="mt-2 flex flex-wrap items-center gap-3">
              {business.website ? (
                <a
                  href={business.website}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-action hover:underline"
                  title={business.website}
                >
                  <Globe size={14} />
                  <span className="max-w-[220px] truncate">{business.website.replace(/^https?:\/\//, "")}</span>
                </a>
              ) : (
                <span className="text-sm text-ink-soft">No website on file</span>
              )}
              {business.google_maps_url && (
                <a
                  href={business.google_maps_url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-action hover:underline"
                >
                  <ExternalLink size={14} /> Open on Google Maps
                </a>
              )}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2.5 text-sm sm:col-span-3 sm:border-t sm:border-line sm:pt-3">
          <span className="text-xs font-medium uppercase tracking-wide text-ink-soft">Priority</span>
          <OpportunityBadge level={business.opportunity_level} />
        </div>
      </div>

      <DiscoveredEmailsPanel emails={discoveredEmails} showEmpty websiteAccessStatus={business.website_access_status} />

      {!audit ? (
        <div className="rounded-xl border border-dashed border-line bg-white p-10 text-center">
          <p className="text-sm font-medium text-ink">No audit yet</p>
          <p className="mt-1 text-sm text-ink-soft">
            {business.audit_status === "running"
              ? "An audit is currently running for this lead."
              : "Run an audit to generate scores, findings, and a PDF report."}
          </p>
        </div>
      ) : (
        <>
          {!audit.has_website && (
            <div className="mb-6 rounded-lg border border-watch/30 bg-watch-bg px-4 py-3 text-sm text-watch">
              This business has no website. Showing a partial audit — Google Business Profile, Reviews &amp;
              Trust, and Local SEO only. Website Score is marked N/A.
            </div>
          )}

          <div className="mb-6 grid grid-cols-2 gap-4 rounded-xl border border-line bg-white p-5 sm:grid-cols-4">
            <ScoreBadge label="Website" score={audit.scores.website_score} size="lg" />
            <ScoreBadge label="Google Business" score={audit.scores.google_business_score} size="lg" />
            <ScoreBadge label="Overall" score={audit.scores.overall_score} size="lg" />
            <ScoreBadge label="Opportunity" score={audit.scores.opportunity_score} size="lg" />
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2 rounded-xl border border-line bg-white">
              <div className="border-b border-line px-5 py-4">
                <h2 className="text-sm font-semibold text-ink">Findings</h2>
              </div>
              <div className="divide-y divide-line">
                {audit.findings.length === 0 && (
                  <p className="px-5 py-6 text-sm text-ink-soft">No findings recorded for this audit.</p>
                )}
                {audit.findings.map((f, i) => (
                  <div key={f.id ?? i} className="flex gap-3 px-5 py-4">
                    <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${SEVERITY_DOT[f.severity]}`} />
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wide text-ink-soft">
                        {CATEGORY_LABEL[f.category] ?? f.category}
                      </p>
                      <p className="mt-0.5 text-sm font-medium text-ink">{f.label}</p>
                      <p className="mt-0.5 text-sm text-ink-soft">{f.detail}</p>
                      {f.recommendation && (
                        <p className="mt-0.5 text-sm italic text-action">{f.recommendation}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-6">
              <div className="rounded-xl border border-line bg-white p-5">
                <h2 className="text-sm font-semibold text-ink">Recommended Services</h2>
                <p className="mt-1 text-xs text-ink-soft">Matched to what the audit actually found.</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {audit.recommended_services.length === 0 && (
                    <p className="text-sm text-ink-soft">No services recommended — fundamentals look solid.</p>
                  )}
                  {audit.recommended_services.map((s) => (
                    <span key={s} className="rounded-full bg-action/10 px-3 py-1.5 text-xs font-medium text-action">
                      {s}
                    </span>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-line bg-white p-5">
                <h2 className="text-sm font-semibold text-ink">Delivery Status</h2>
                <div className="mt-3 space-y-2.5 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-ink-soft">Audit</span>
                    <StatusPill status={business.audit_status} />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-ink-soft">PDF Report</span>
                    <StatusPill status={business.pdf_status} />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-ink-soft">Outreach Email</span>
                    <StatusPill status={business.email_status} />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
