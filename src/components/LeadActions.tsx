"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FileDown, Mail, Loader2, ClipboardCheck, MessageCircle, RotateCw } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api";
import { Business, GeneratedPdf } from "@/lib/types";

export default function LeadActions({ business, hasAudit }: { business: Business; hasAudit: boolean }) {
  const router = useRouter();
  const [runningAudit, setRunningAudit] = useState(false);
  const [findingEmail, setFindingEmail] = useState(false);
  const [generatingPdf, setGeneratingPdf] = useState(false);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [checkingWhatsapp, setCheckingWhatsapp] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleRunAudit() {
    setError(null);
    setRunningAudit(true);
    try {
      await apiFetch(`/api/audits`, {
        method: "POST",
        body: JSON.stringify({ business_id: business.id }),
      });
      router.refresh();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Failed to run audit");
    } finally {
      setRunningAudit(false);
    }
  }

  async function handleFindEmailOnSite() {
    setError(null);
    setFindingEmail(true);
    try {
      await apiFetch(`/api/businesses/${business.id}/find-email`, { method: "POST" });
      router.refresh();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Failed to crawl website for email");
    } finally {
      setFindingEmail(false);
    }
  }

  async function handleDownloadPdf() {
    setError(null);
    setGeneratingPdf(true);
    try {
      const pdf = await apiFetch<GeneratedPdf>(`/api/pdfs/business/${business.id}`, { method: "POST" });
      const { url } = await apiFetch<{ url: string }>(`/api/pdfs/${pdf.id}/download-url`);
      window.open(url, "_blank");
      router.refresh();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Failed to generate PDF");
    } finally {
      setGeneratingPdf(false);
    }
  }

  async function handleSendEmail() {
    setError(null);
    setSendingEmail(true);
    try {
      const email = await apiFetch<{ id: string }>(`/api/emails/generate`, {
        method: "POST",
        body: JSON.stringify({ business_id: business.id }),
      });
      await apiFetch(`/api/emails/${email.id}/send`, { method: "POST" });
      router.refresh();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Failed to send email");
    } finally {
      setSendingEmail(false);
    }
  }

  async function handleWhatsappOutreach() {
    setError(null);
    setCheckingWhatsapp(true);
    try {
      const result = await apiFetch<{ whatsapp_link: string; telegram_sent: boolean; telegram_error: string | null }>(
        `/api/businesses/${business.id}/whatsapp-outreach`,
        { method: "POST" }
      );
      if (result.telegram_error) {
        setError(result.telegram_error);
      }
      window.open(result.whatsapp_link, "_blank");
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Failed to prepare WhatsApp outreach");
    } finally {
      setCheckingWhatsapp(false);
    }
  }

  async function handleRecheckWhatsapp() {
    setError(null);
    setCheckingWhatsapp(true);
    try {
      await apiFetch(`/api/businesses/${business.id}/recheck-whatsapp`, { method: "POST" });
      router.refresh();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Failed to check WhatsApp");
    } finally {
      setCheckingWhatsapp(false);
    }
  }

  const findEmailButton = (
    <button
      onClick={handleFindEmailOnSite}
      disabled={findingEmail || !business.website}
      className="flex items-center gap-2 rounded-lg border border-line px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:border-action hover:text-action disabled:cursor-not-allowed disabled:opacity-50"
      title={
        business.website
          ? "Crawl this business’s website for contact emails"
          : "No website on file — cannot search for email"
      }
    >
      {findingEmail ? <Loader2 size={15} className="animate-spin" /> : <Mail size={15} />}
      {findingEmail ? "Crawling site…" : "Find email on website"}
    </button>
  );

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {!hasAudit ? (
          <>
            <button
              onClick={handleRunAudit}
              disabled={runningAudit}
              className="flex items-center gap-2 rounded-lg bg-action px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-action/90 disabled:opacity-60"
            >
              {runningAudit ? <Loader2 size={15} className="animate-spin" /> : <ClipboardCheck size={15} />}
              {runningAudit ? "Running audit…" : "Run audit"}
            </button>
            {findEmailButton}
          </>
        ) : (
          <>
            <button
              onClick={handleRunAudit}
              disabled={runningAudit}
              className="flex items-center gap-2 rounded-lg border border-line px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:border-action hover:text-action disabled:opacity-60"
              title="Re-run the full website + GBP + reviews audit"
            >
              {runningAudit ? <Loader2 size={15} className="animate-spin" /> : <RotateCw size={15} />}
              {runningAudit ? "Re-auditing…" : "Re-audit"}
            </button>
            {findEmailButton}
            <button
              onClick={handleDownloadPdf}
              disabled={generatingPdf}
              className="flex items-center gap-2 rounded-lg border border-line px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:border-action hover:text-action disabled:opacity-60"
            >
              {generatingPdf ? <Loader2 size={15} className="animate-spin" /> : <FileDown size={15} />}
              {generatingPdf ? "Generating…" : "Generate & Download PDF"}
            </button>
            <button
              onClick={handleSendEmail}
              disabled={!business.public_email || sendingEmail}
              className="flex items-center gap-2 rounded-lg bg-action px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-action/90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {sendingEmail ? <Loader2 size={15} className="animate-spin" /> : <Mail size={15} />}
              {sendingEmail
                ? "Sending…"
                : business.public_email
                  ? "Generate & Send Email"
                  : "No email found on website"}
            </button>
            {business.whatsapp_status === "available" ? (
              <button
                onClick={handleWhatsappOutreach}
                disabled={checkingWhatsapp}
                className="flex items-center gap-2 rounded-lg bg-strong px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-strong/90 disabled:opacity-60"
                title="Only runs when you click — prepares outreach and opens WhatsApp. Nothing is sent automatically."
              >
                {checkingWhatsapp ? <Loader2 size={15} className="animate-spin" /> : <MessageCircle size={15} />}
                {checkingWhatsapp ? "Preparing…" : "Send via WhatsApp"}
              </button>
            ) : business.whatsapp_status === "not_available" ? (
              <span className="flex items-center gap-2 rounded-lg border border-line px-4 py-2.5 text-sm font-medium text-ink-soft">
                <MessageCircle size={15} />
                Not Available
              </span>
            ) : (
              <button
                onClick={handleRecheckWhatsapp}
                disabled={checkingWhatsapp}
                className="flex items-center gap-2 rounded-lg border border-line px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:border-action hover:text-action disabled:opacity-60"
              >
                {checkingWhatsapp ? <Loader2 size={15} className="animate-spin" /> : <RotateCw size={15} />}
                {checkingWhatsapp ? "Checking…" : "Check WhatsApp"}
              </button>
            )}
          </>
        )}
      </div>
      {error && <p className="mt-2 text-right text-xs text-critical">{error}</p>}
    </div>
  );
}
