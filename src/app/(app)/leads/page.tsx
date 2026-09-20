import Link from "next/link";
import { ExternalLink, Folder, Globe, MapPin } from "lucide-react";
import LeadRowActions from "@/components/LeadRowActions";
import Topbar from "@/components/Topbar";
import StatusPill from "@/components/StatusPill";
import OpportunityBadge from "@/components/OpportunityBadge";
import { apiFetchServer } from "@/lib/api-server";
import { Business, SearchHistoryEntry } from "@/lib/types";

async function getBusinesses(searchId?: string): Promise<Business[]> {
  const qs = searchId ? `?search_id=${encodeURIComponent(searchId)}` : "";
  return apiFetchServer<Business[]>(`/api/businesses${qs}`);
}

async function getFolders(): Promise<SearchHistoryEntry[]> {
  return apiFetchServer<SearchHistoryEntry[]>("/api/search/history");
}

export default async function LeadHistoryPage({
  searchParams,
}: {
  searchParams: Promise<{ search_id?: string }>;
}) {
  const { search_id: activeSearchId } = await searchParams;
  const [businesses, folders] = await Promise.all([getBusinesses(activeSearchId), getFolders()]);
  const activeFolder = folders.find((f) => f.id === activeSearchId);

  return (
    <div>
      <Topbar
        title="Lead History"
        description={
          activeFolder
            ? `${activeFolder.keyword} — ${activeFolder.location}`
            : "Every business ever found. Nothing here is deleted unless you choose to."
        }
      />

      {/* Search folders — each search stays in its own folder rather than
          one mixed list, per spec. "All Leads" shows everything. */}
      {folders.length > 0 && (
        <div className="mb-5 flex gap-2 overflow-x-auto pb-1 scrollbar-thin">
          <Link
            href="/leads"
            className={`flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
              !activeSearchId ? "border-action bg-action/10 text-action" : "border-line text-ink-soft hover:border-ink-soft"
            }`}
          >
            <Folder size={13} /> All Leads
          </Link>
          {folders.map((f) => (
            <Link
              key={f.id}
              href={`/leads?search_id=${f.id}`}
              className={`flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                activeSearchId === f.id ? "border-action bg-action/10 text-action" : "border-line text-ink-soft hover:border-ink-soft"
              }`}
            >
              <Folder size={13} />
              {f.keyword} — {f.location}
              <span className="rounded-full bg-bg-soft px-1.5 text-[10px] text-ink-soft">{f.result_count}</span>
            </Link>
          ))}
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-line bg-white">
        {businesses.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-ink-soft">
            No businesses {activeFolder ? "in this search" : "yet"}.{" "}
            <Link href="/leads/search" className="text-action hover:underline">
              Run a search
            </Link>{" "}
            to find some.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line bg-bg-soft text-left text-xs uppercase tracking-wide text-ink-soft">
                  <th className="px-5 py-3 font-medium">Business</th>
                  <th className="px-5 py-3 font-medium">Industry</th>
                  <th className="px-5 py-3 font-medium">Date Found</th>
                  <th className="px-5 py-3 font-medium">Priority</th>
                  <th className="px-5 py-3 font-medium">Audit</th>
                  <th className="px-5 py-3 font-medium">PDF</th>
                  <th className="px-5 py-3 font-medium">Email</th>
                  <th className="px-5 py-3 font-medium">Phone</th>
                  <th className="px-5 py-3 font-medium">Address, website &amp; maps</th>
                  <th className="px-5 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {businesses.map((b) => (
                  <tr key={b.id} className="transition-colors hover:bg-bg-soft">
                    <td className="px-5 py-3.5">
                      <Link href={`/leads/${b.id}`} className="font-medium text-ink hover:text-action">
                        {b.name}
                      </Link>
                      <p className="text-xs text-ink-soft">{b.location}</p>
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap text-ink-soft">{b.industry ?? "—"}</td>
                    <td className="px-5 py-3.5 whitespace-nowrap font-mono text-xs text-ink-soft">
                      {new Date(b.date_found).toLocaleDateString()}
                    </td>
                    <td className="px-5 py-3.5">
                      <OpportunityBadge level={b.opportunity_level} />
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusPill status={b.audit_status} />
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusPill status={b.pdf_status} />
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusPill status={b.email_status} />
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap text-ink-soft">{b.phone ?? "—"}</td>
                    <td className="px-5 py-3.5">
                      <div className="flex max-w-[300px] flex-col gap-1.5 text-xs">
                        {b.address ? (
                          b.google_maps_url ? (
                            <a
                              href={b.google_maps_url}
                              target="_blank"
                              rel="noreferrer noopener"
                              className="inline-flex items-start gap-1.5 text-ink transition-colors hover:text-action"
                              title="Open this business on Google Maps"
                            >
                              <MapPin size={12} className="mt-0.5 shrink-0 text-action" />
                              <span className="leading-snug underline-offset-2 hover:underline">{b.address}</span>
                            </a>
                          ) : (
                            <span className="inline-flex items-start gap-1.5 text-ink">
                              <MapPin size={12} className="mt-0.5 shrink-0 text-ink-soft" />
                              <span className="leading-snug">{b.address}</span>
                            </span>
                          )
                        ) : b.google_maps_url ? (
                          <a
                            href={b.google_maps_url}
                            target="_blank"
                            rel="noreferrer noopener"
                            className="inline-flex items-center gap-1.5 font-medium text-action hover:underline"
                          >
                            <MapPin size={12} /> Open on Google Maps
                          </a>
                        ) : (
                          <span className="text-ink-soft">No address on file</span>
                        )}
                        <div className="flex flex-wrap items-center gap-2.5">
                          {b.website ? (
                            <a
                              href={b.website}
                              target="_blank"
                              rel="noreferrer noopener"
                              className="inline-flex items-center gap-1 font-medium text-action hover:underline"
                              title={b.website}
                            >
                              <Globe size={12} /> Website
                            </a>
                          ) : (
                            <span className="text-ink-soft">No website</span>
                          )}
                          {b.google_maps_url && b.address && (
                            <a
                              href={b.google_maps_url}
                              target="_blank"
                              rel="noreferrer noopener"
                              className="inline-flex items-center gap-1 text-ink-soft hover:text-action hover:underline"
                            >
                              <ExternalLink size={12} /> Maps
                            </a>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap text-right">
                      <LeadRowActions businessId={b.id} hasWebsite={!!b.website} hasPhone={!!(b.phone || b.phone_e164)} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
