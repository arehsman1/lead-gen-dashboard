"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CheckCircle2, ChevronDown, ChevronUp, Loader2, XCircle } from "lucide-react";
import Topbar from "@/components/Topbar";
import StatusPill from "@/components/StatusPill";
import { apiFetch } from "@/lib/api";
import { JOB_STAGE_LABELS, JobDetail } from "@/lib/types";

const POLL_INTERVAL_MS = 3000;

function formatDuration(startIso: string, endIso: string | null, now: number): string {
  const start = new Date(startIso).getTime();
  const end = endIso ? new Date(endIso).getTime() : now;
  const seconds = Math.max(0, (end - start) / 1000);
  if (seconds < 60) return `${Math.round(seconds)}s`;
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return `${m}m ${s}s`;
}

function ProgressBar({ percent, active }: { percent: number; active: boolean }) {
  return (
    <div className="h-1.5 w-24 overflow-hidden rounded-full bg-bg-soft">
      <div
        className={`h-full rounded-full transition-all ${active ? "bg-watch" : "bg-strong"}`}
        style={{ width: `${Math.min(100, Math.max(0, percent))}%` }}
      />
    </div>
  );
}

/**
 * Distinct from the Activity Log (an append-only event timeline) — this
 * is live process monitoring, one row per search/audit job, matching
 * spec section 3. Polls the whole list every 3s while anything is still
 * running; stops polling once nothing is. Completed jobs stay visible
 * and expandable, per spec — nothing here ever disappears on its own.
 */
export default function JobsPage() {
  const [jobs, setJobs] = useState<JobDetail[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);

  function load() {
    apiFetch<JobDetail[]>("/api/jobs")
      .then(setJobs)
      .catch(() => {
        // transient — next poll retries
      })
      .finally(() => setLoaded(true));
  }

  useEffect(() => {
    load();
    tickRef.current = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      if (tickRef.current) clearInterval(tickRef.current);
    };
  }, []);

  const anyRunning = jobs.some((j) => j.status === "running");

  useEffect(() => {
    if (!anyRunning) {
      if (pollRef.current) clearInterval(pollRef.current);
      return;
    }
    pollRef.current = setInterval(load, POLL_INTERVAL_MS);
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [anyRunning]);

  return (
    <div>
      <Topbar
        title="Jobs"
        description="Live progress for every search and its automatic audit queue — separate from the Activity Log's event history."
      />

      {!loaded ? (
        <div className="flex items-center gap-2 text-sm text-ink-soft">
          <Loader2 size={14} className="animate-spin" /> Loading…
        </div>
      ) : jobs.length === 0 ? (
        <div className="rounded-xl border border-line bg-white px-5 py-10 text-center text-sm text-ink-soft">
          No jobs yet.{" "}
          <Link href="/leads/search" className="text-action hover:underline">
            Run a search
          </Link>{" "}
          to start one.
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-line bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line bg-bg-soft text-left text-xs uppercase tracking-wide text-ink-soft">
                  <th className="px-4 py-3 font-medium">Job</th>
                  <th className="px-4 py-3 font-medium">Provider</th>
                  <th className="px-4 py-3 font-medium">Stage</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Progress</th>
                  <th className="px-4 py-3 font-medium">Runtime</th>
                  <th className="px-4 py-3 font-medium"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {jobs.map((job) => {
                  const isExpanded = expandedId === job.id;
                  return (
                    <Fragment key={job.id}>
                      <tr
                        className="cursor-pointer transition-colors hover:bg-bg-soft"
                        onClick={() => setExpandedId(isExpanded ? null : job.id)}
                      >
                        <td className="px-4 py-3.5">
                          <p className="font-medium text-ink">{job.keyword}</p>
                          <p className="text-xs text-ink-soft">{job.location}</p>
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap text-ink-soft">
                          {job.apis_used === "both" ? "SerpApi + Apify" : job.apis_used}
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap text-ink-soft">
                          {JOB_STAGE_LABELS[job.stage]}
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusPill status={job.status} />
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-2">
                            <ProgressBar percent={job.overall_progress} active={job.status === "running"} />
                            <span className="text-xs text-ink-soft">{job.overall_progress}%</span>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap font-mono text-xs text-ink-soft">
                          {formatDuration(job.started_at, job.finished_at, now)}
                        </td>
                        <td className="px-4 py-3.5 text-ink-soft">
                          {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                        </td>
                      </tr>
                      {isExpanded && (
                        <tr>
                          <td colSpan={7} className="bg-bg-soft px-4 py-4">
                            <div className="grid grid-cols-2 gap-x-6 gap-y-3 text-xs sm:grid-cols-4">
                              <Stat label="Businesses Found" value={job.businesses_found} />
                              {job.pages_processed !== null && (
                                <Stat label="Pages Processed" value={job.pages_processed} />
                              )}
                              <Stat label="Businesses Saved" value={job.businesses_saved} />
                              <Stat label="Duplicates Removed" value={job.duplicates_removed} />
                              <Stat label="Businesses Waiting" value={job.audits_waiting} />
                              <Stat
                                label="Audits Running"
                                value={job.audits_running}
                                icon={job.audits_running > 0 ? <Loader2 size={12} className="animate-spin text-watch" /> : undefined}
                              />
                              <Stat
                                label="Completed Audits"
                                value={job.audits_completed}
                                icon={<CheckCircle2 size={12} className="text-strong" />}
                              />
                              <Stat
                                label="Failed Audits"
                                value={job.audits_failed}
                                icon={job.audits_failed > 0 ? <XCircle size={12} className="text-critical" /> : undefined}
                              />
                              <Stat label="Started" value={new Date(job.started_at).toLocaleString()} />
                              <Stat
                                label="Finished"
                                value={job.finished_at ? new Date(job.finished_at).toLocaleString() : "—"}
                              />
                              {job.error_detail && (
                                <div className="col-span-2 sm:col-span-4">
                                  <p className="mb-1 font-medium uppercase tracking-wide text-critical">Error</p>
                                  <p className="text-critical">{job.error_detail}</p>
                                </div>
                              )}
                              <div className="col-span-2 sm:col-span-4">
                                <Link
                                  href={`/leads?search_id=${job.id}`}
                                  className="font-medium text-action hover:underline"
                                >
                                  View this job&apos;s leads →
                                </Link>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, icon }: { label: string; value: string | number; icon?: React.ReactNode }) {
  return (
    <div>
      <p className="mb-0.5 uppercase tracking-wide text-ink-soft">{label}</p>
      <p className="flex items-center gap-1.5 font-medium text-ink">
        {icon}
        {value}
      </p>
    </div>
  );
}
