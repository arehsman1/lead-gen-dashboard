import Topbar from "@/components/Topbar";
import StatusPill from "@/components/StatusPill";
import { apiFetchServer } from "@/lib/api-server";
import { ActivityLogEntry } from "@/lib/types";

async function getActivity(): Promise<ActivityLogEntry[]> {
  return apiFetchServer<ActivityLogEntry[]>("/api/activity");
}

export default async function ActivityLogPage() {
  const activity = await getActivity();

  return (
    <div>
      <Topbar title="Activity Log" description="A running record of everything the platform has done." />
      <div className="overflow-hidden rounded-xl border border-line bg-white">
        {activity.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-ink-soft">Nothing logged yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line bg-bg-soft text-left text-xs uppercase tracking-wide text-ink-soft">
                <th className="px-5 py-3 font-medium">Action</th>
                <th className="px-5 py-3 font-medium">Detail</th>
                <th className="px-5 py-3 font-medium">Date</th>
                <th className="px-5 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {activity.map((a) => (
                <tr key={a.id} className="transition-colors hover:bg-bg-soft">
                  <td className="px-5 py-3.5 font-medium text-ink">{a.action}</td>
                  <td className="px-5 py-3.5 text-ink-soft">{a.detail ?? "—"}</td>
                  <td className="px-5 py-3.5 font-mono text-xs text-ink-soft">
                    {new Date(a.created_at).toLocaleString()}
                  </td>
                  <td className="px-5 py-3.5">
                    <StatusPill status={a.status} />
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
