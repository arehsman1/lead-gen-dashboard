import Topbar from "@/components/Topbar";
import StatusPill from "@/components/StatusPill";
import { apiFetchServer } from "@/lib/api-server";
import { EmailHistoryEntry } from "@/lib/types";

async function getEmailHistory(): Promise<EmailHistoryEntry[]> {
  return apiFetchServer<EmailHistoryEntry[]>("/api/emails/history");
}

export default async function EmailHistoryPage() {
  const emails = await getEmailHistory();

  return (
    <div>
      <Topbar title="Email History" description="Every generated email, whether it's a draft, ready to send, or already sent." />
      <div className="overflow-hidden rounded-xl border border-line bg-white">
        {emails.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-ink-soft">No emails generated yet.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line bg-bg-soft text-left text-xs uppercase tracking-wide text-ink-soft">
                <th className="px-5 py-3 font-medium">Business</th>
                <th className="px-5 py-3 font-medium">Recipient</th>
                <th className="px-5 py-3 font-medium">Subject</th>
                <th className="px-5 py-3 font-medium">Generated</th>
                <th className="px-5 py-3 font-medium">Sent</th>
                <th className="px-5 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {emails.map((e) => (
                <tr key={e.id} className="transition-colors hover:bg-bg-soft">
                  <td className="px-5 py-3.5 font-medium text-ink">{e.businesses?.name ?? "—"}</td>
                  <td className="px-5 py-3.5 text-ink-soft">{e.recipient || "—"}</td>
                  <td className="px-5 py-3.5 text-ink-soft">{e.subject || "Not generated yet"}</td>
                  <td className="px-5 py-3.5 font-mono text-xs text-ink-soft">
                    {new Date(e.date_generated).toLocaleDateString()}
                  </td>
                  <td className="px-5 py-3.5 font-mono text-xs text-ink-soft">
                    {e.date_sent ? new Date(e.date_sent).toLocaleDateString() : "—"}
                  </td>
                  <td className="px-5 py-3.5">
                    <StatusPill status={e.delivery_status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
