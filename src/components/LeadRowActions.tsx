"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ClipboardCheck, Loader2, Mail, MessageCircle } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api";

/**
 * Compact actions for a single row in the lead history table:
 * Re-audit, find email on website, check WhatsApp, open detail.
 */
export default function LeadRowActions({
  businessId,
  hasWebsite,
  hasPhone,
}: {
  businessId: string;
  hasWebsite?: boolean;
  hasPhone?: boolean;
}) {
  const router = useRouter();
  const [running, setRunning] = useState<"audit" | "email" | "whatsapp" | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run(kind: "audit" | "email" | "whatsapp", path: string, method = "POST", body?: object) {
    setError(null);
    setRunning(kind);
    try {
      await apiFetch(path, {
        method,
        body: body ? JSON.stringify(body) : undefined,
      });
      router.refresh();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Action failed");
    } finally {
      setRunning(null);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex flex-wrap items-center justify-end gap-1.5">
        <button
          type="button"
          onClick={() => run("audit", `/api/audits`, "POST", { business_id: businessId })}
          disabled={running !== null}
          title="Re-run the full audit for this business"
          className="inline-flex items-center gap-1 rounded-md border border-line px-2.5 py-1.5 text-xs font-medium text-ink transition-colors hover:border-action hover:text-action disabled:opacity-60"
        >
          {running === "audit" ? <Loader2 size={12} className="animate-spin" /> : <ClipboardCheck size={12} />}
          Re-audit
        </button>
        <button
          type="button"
          onClick={() => run("email", `/api/businesses/${businessId}/find-email`)}
          disabled={running !== null || !hasWebsite}
          title={
            hasWebsite
              ? "Crawl this business’s website and list every contact email found"
              : "No website on file — cannot search for email"
          }
          className="inline-flex items-center gap-1 rounded-md border border-line px-2.5 py-1.5 text-xs font-medium text-ink transition-colors hover:border-action hover:text-action disabled:cursor-not-allowed disabled:opacity-50"
        >
          {running === "email" ? <Loader2 size={12} className="animate-spin" /> : <Mail size={12} />}
          Find email
        </button>
        <button
          type="button"
          onClick={() => run("whatsapp", `/api/businesses/${businessId}/recheck-whatsapp`)}
          disabled={running !== null || !hasPhone}
          title={hasPhone ? "Check if this phone is on WhatsApp (no message is sent)" : "No phone on file"}
          className="inline-flex items-center gap-1 rounded-md border border-line px-2.5 py-1.5 text-xs font-medium text-ink transition-colors hover:border-action hover:text-action disabled:cursor-not-allowed disabled:opacity-50"
        >
          {running === "whatsapp" ? <Loader2 size={12} className="animate-spin" /> : <MessageCircle size={12} />}
          Check WA
        </button>
        <Link
          href={`/leads/${businessId}`}
          className="inline-flex items-center rounded-md bg-action/10 px-2.5 py-1.5 text-xs font-semibold text-action transition-colors hover:bg-action/15"
        >
          View →
        </Link>
      </div>
      {error && <p className="max-w-[200px] text-right text-[10px] text-critical">{error}</p>}
    </div>
  );
}
