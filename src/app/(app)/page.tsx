import Link from "next/link";
import { Building2, ClipboardCheck, FileText, Mail, Send, Users } from "lucide-react";
import Topbar from "@/components/Topbar";
import MetricCard from "@/components/MetricCard";
import StatusPill from "@/components/StatusPill";
import ScoreBadge from "@/components/ScoreBadge";
import { apiFetchServer } from "@/lib/api-server";
import {
  ActivityLogEntry,
  Audit,
  Business,
  DashboardTotals,
  SearchHistoryEntry,
} from "@/lib/types";

async function getData() {
  const [totals, businesses, searches, activity] = await Promise.all([
    apiFetchServer<DashboardTotals>("/api/dashboard/totals"),
    apiFetchServer<Business[]>("/api/businesses"),
    apiFetchServer<SearchHistoryEntry[]>("/api/search/history"),
    apiFetchServer<ActivityLogEntry[]>("/api/activity?limit=5"),
  ]);

  const recentLeads = businesses.slice(0, 4);
  const audits: Record<string, Audit | null> = {};
  await Promise.all(
    recentLeads.map(async (b) => {
      audits[b.id] = await apiFetchServer<Audit | null>(`/api/audits/business/${b.id}`);
    })
  );

  return { totals, recentLeads, audits, recentSearches: searches.slice(0, 3), recentActivity: activity };
}

export default async function DashboardPage() {
  const { totals, recentLeads, audits, recentSearches, recentActivity } = await getData();

  return (
    <div>
      <Topbar
        title="Overview"
        description="Everything found, audited, and sent — at a glance."
        action={
          <Link
            href="/leads/search"
            className="rounded-lg bg-action px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-action/90"
          >
            Start a new search
          </Link>
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
        <MetricCard label="Businesses Found" value={totals.total_businesses} icon={Building2} />
        <MetricCard label="Audits Completed" value={totals.total_audits} icon={ClipboardCheck} />
        <MetricCard label="PDFs Generated" value={totals.total_pdfs} icon={FileText} />
        <MetricCard label="Emails Generated" value={totals.total_emails_generated} icon={Mail} />
        <MetricCard label="Emails Sent" value={totals.total_emails_sent} icon={Send} />
        <MetricCard label="Leads Processed" value={totals.total_leads_processed} icon={Users} />
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-xl border border-line bg-white">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <h2 className="text-sm font-semibold text-ink">Recent Leads</h2>
            <Link href="/leads" className="text-xs font-medium text-action hover:underline">
              View all
            </Link>
          </div>
          <div className="divide-y divide-line">
            {recentLeads.length === 0 && (
              <p className="px-5 py-6 text-sm text-ink-soft">No businesses found yet — run a search to get started.</p>
            )}
            {recentLeads.map((b) => {
              const audit = audits[b.id];
              return (
                <Link
                  key={b.id}
                  href={`/leads/${b.id}`}
                  className="flex items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-bg-soft"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink">{b.name}</p>
                    <p className="truncate text-xs text-ink-soft">
                      {b.industry} · {b.location}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-4">
                    {audit && <ScoreBadge label="Opportunity" score={audit.scores.opportunity_score} size="sm" />}
                    <StatusPill status={b.audit_status} />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-xl border border-line bg-white">
            <div className="border-b border-line px-5 py-4">
              <h2 className="text-sm font-semibold text-ink">Recent Searches</h2>
            </div>
            <div className="divide-y divide-line">
              {recentSearches.length === 0 && (
                <p className="px-5 py-6 text-sm text-ink-soft">No searches yet.</p>
              )}
              {recentSearches.map((s) => (
                <div key={s.id} className="px-5 py-3.5">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium text-ink">{s.keyword}</p>
                    <StatusPill status={s.status} />
                  </div>
                  <p className="mt-0.5 text-xs text-ink-soft">
                    {s.location} · {s.result_count} results · {s.apis_used}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-line bg-white">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <h2 className="text-sm font-semibold text-ink">Recent Activity</h2>
              <Link href="/activity" className="text-xs font-medium text-action hover:underline">
                View log
              </Link>
            </div>
            <div className="divide-y divide-line">
              {recentActivity.length === 0 && (
                <p className="px-5 py-6 text-sm text-ink-soft">Nothing logged yet.</p>
              )}
              {recentActivity.map((a) => (
                <div key={a.id} className="px-5 py-3">
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-ink">{a.action}</p>
                    <StatusPill status={a.status} />
                  </div>
                  {a.detail && <p className="mt-0.5 truncate text-xs text-ink-soft">{a.detail}</p>}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
