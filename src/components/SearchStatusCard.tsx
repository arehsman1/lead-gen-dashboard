"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Loader2, CheckCircle2, XCircle } from "lucide-react";
import StatusPill from "@/components/StatusPill";
import { apiFetch } from "@/lib/api";
import { JOB_STAGE_LABELS, SearchHistoryEntry } from "@/lib/types";

const POLL_INTERVAL_MS = 2500;

function formatElapsed(seconds: number): string {
  if (seconds < 60) return `${Math.round(seconds)}s`;
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return `${m}m ${s}s`;
}

/**
 * Shows a search's live status after it's started, instead of a static
 * "started, check back later" message with no way to tell whether it's
 * still running, finished, or silently died. Polls GET /api/search/{id}
 * every 2.5s while status is "running" and stops once it lands on
 * complete/failed. Elapsed time ticks locally between polls so it doesn't
 * visibly freeze between requests.
 */
export default function SearchStatusCard({
  searchId,
  initial,
  onDone,
}: {
  searchId: string;
  initial: SearchHistoryEntry;
  onDone?: (entry: SearchHistoryEntry) => void;
}) {
  const [entry, setEntry] = useState<SearchHistoryEntry>(initial);
  const [now, setNow] = useState(() => Date.now());
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (entry.status !== "running") {
      if (entry.status === "complete" || entry.status === "failed") onDone?.(entry);
      return;
    }

    async function poll() {
      try {
        const fresh = await apiFetch<SearchHistoryEntry>(`/api/search/${searchId}`);
        setEntry(fresh);
      } catch {
        // Transient network hiccup — just try again next interval rather
        // than surfacing an error for what might be a one-off blip.
      }
    }

    pollRef.current = setInterval(poll, POLL_INTERVAL_MS);
    tickRef.current = setInterval(() => setNow(Date.now()), 1000);

    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
      if (tickRef.current) clearInterval(tickRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entry.status, searchId]);

  const startedMs = new Date(entry.started_at).getTime();
  const endMs = entry.finished_at ? new Date(entry.finished_at).getTime() : now;
  const elapsedSeconds = Math.max(0, (endMs - startedMs) / 1000);

  return (
    <div className="mt-6 rounded-xl border border-line bg-white p-6">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          {entry.status === "running" && <Loader2 size={20} className="animate-spin text-watch" />}
          {entry.status === "complete" && <CheckCircle2 size={20} className="text-strong" />}
          {entry.status === "failed" && <XCircle size={20} className="text-critical" />}
          <div>
            <p className="text-sm font-medium text-ink">
              &ldquo;{entry.keyword}&rdquo; in {entry.location}
            </p>
            <p className="mt-0.5 text-xs text-ink-soft">
              {entry.status === "running"
                ? JOB_STAGE_LABELS[entry.stage] +
                  (entry.businesses_found > 0 ? ` — ${entry.businesses_found} found so far` : "…")
                : `${entry.result_count} result${entry.result_count === 1 ? "" : "s"} saved`}
            </p>
          </div>
        </div>
        <div className="flex flex-col items-end gap-1.5">
          <StatusPill status={entry.status} />
          <span className="font-mono text-xs text-ink-soft">{formatElapsed(elapsedSeconds)}</span>
        </div>
      </div>

      {entry.status === "failed" && entry.error_detail && (
        <div className="mt-4 rounded-lg border border-critical/30 bg-critical-bg px-4 py-3 text-sm text-critical">
          {entry.error_detail}
        </div>
      )}

      {entry.status === "running" && (
        <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-bg-soft">
          <div className="h-full w-1/3 animate-[indeterminate_1.4s_ease-in-out_infinite] rounded-full bg-watch" />
        </div>
      )}

      <Link href="/jobs" className="mt-4 inline-block text-xs font-medium text-action hover:underline">
        View full job progress →
      </Link>
    </div>
  );
}
