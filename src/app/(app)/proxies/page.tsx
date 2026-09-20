"use client";

import { useEffect, useState } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";
import Topbar from "@/components/Topbar";
import { apiFetch } from "@/lib/api";
import { Proxy } from "@/lib/types";

function StatusBadge({ status }: { status: Proxy["status"] }) {
  if (status === "alive") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-strong-bg px-2 py-0.5 text-xs font-medium text-strong">
        🟢 Proxy Alive
      </span>
    );
  }
  if (status === "failed") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-critical-bg px-2 py-0.5 text-xs font-medium text-critical">
        🔴 Proxy Failed
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-bg-soft px-2 py-0.5 text-xs font-medium text-ink-soft">
      Untested
    </span>
  );
}

/**
 * Spec section 22 — proxies used as a fallback when the website audit's
 * fast HTTP scan can't reach a site directly. This page is just add/
 * test/remove; the automatic fallback-during-a-real-audit logic lives
 * server-side in proxy_service.py, tried in order (fastest known-alive
 * first) — this page never blocks anything, it's just where "alive"
 * status gets set so that fallback has something to work with.
 */
export default function ProxiesPage() {
  const [proxies, setProxies] = useState<Proxy[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [name, setName] = useState("");
  const [apiUrl, setApiUrl] = useState("");
  const [adding, setAdding] = useState(false);
  const [testingId, setTestingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<Proxy[]>("/api/proxies")
      .then(setProxies)
      .finally(() => setLoaded(true));
  }, []);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setAdding(true);
    try {
      const created = await apiFetch<Proxy>("/api/proxies", {
        method: "POST",
        body: JSON.stringify({ name, api_url: apiUrl }),
      });
      setProxies((prev) => [...prev, created].sort((a, b) => a.name.localeCompare(b.name)));
      setName("");
      setApiUrl("");
    } catch {
      setError("Could not add this proxy — check the URL and try again.");
    } finally {
      setAdding(false);
    }
  }

  async function handleTest(id: string) {
    setTestingId(id);
    try {
      const updated = await apiFetch<Proxy>(`/api/proxies/${id}/test`, { method: "POST" });
      setProxies((prev) => prev.map((p) => (p.id === id ? updated : p)));
    } catch {
      setError("Could not test that proxy — try again.");
    } finally {
      setTestingId(null);
    }
  }

  async function handleDelete(id: string) {
    setDeletingId(id);
    try {
      await apiFetch(`/api/proxies/${id}`, { method: "DELETE" });
      setProxies((prev) => prev.filter((p) => p.id !== id));
    } catch {
      setError("Could not remove that proxy — try again.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div>
      <Topbar
        title="Proxies"
        description="Used automatically as a fallback when a website audit can't be reached directly — tried in order, fastest known-working first. Never blocks an audit if every proxy fails."
      />

      <div className="rounded-xl border border-line bg-white p-5">
        {!loaded ? (
          <div className="flex items-center gap-2 text-sm text-ink-soft">
            <Loader2 size={14} className="animate-spin" /> Loading…
          </div>
        ) : (
          <>
            {proxies.length > 0 && (
              <div className="mb-5 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-ink-soft">
                      <th className="py-2 pr-4 font-medium">Name</th>
                      <th className="py-2 pr-4 font-medium">Proxy API URL</th>
                      <th className="py-2 pr-4 font-medium">Status</th>
                      <th className="py-2 pr-4 font-medium">Last Checked</th>
                      <th className="py-2 pr-4 font-medium">Response Time</th>
                      <th className="py-2 font-medium"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {proxies.map((p) => (
                      <tr key={p.id}>
                        <td className="py-3 pr-4 font-medium text-ink">{p.name}</td>
                        <td className="py-3 pr-4 font-mono text-xs text-ink-soft">{p.api_url}</td>
                        <td className="py-3 pr-4">
                          <StatusBadge status={p.status} />
                        </td>
                        <td className="py-3 pr-4 whitespace-nowrap text-xs text-ink-soft">
                          {p.last_checked ? new Date(p.last_checked).toLocaleString() : "Never"}
                        </td>
                        <td className="py-3 pr-4 whitespace-nowrap text-xs text-ink-soft">
                          {p.response_time_ms !== null ? `${p.response_time_ms}ms` : "—"}
                        </td>
                        <td className="py-3 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleTest(p.id)}
                              disabled={testingId === p.id}
                              className="rounded-lg border border-line px-3 py-1.5 text-xs font-medium text-ink-soft hover:border-action hover:text-action disabled:opacity-50"
                            >
                              {testingId === p.id ? <Loader2 size={13} className="animate-spin" /> : "Test Proxy"}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(p.id)}
                              disabled={deletingId === p.id}
                              aria-label={`Remove ${p.name}`}
                              className="rounded-md p-1.5 text-ink-soft hover:bg-critical-bg hover:text-critical disabled:opacity-50"
                            >
                              {deletingId === p.id ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <form onSubmit={handleAdd} className="flex flex-col gap-2 border-t border-line pt-4 sm:flex-row sm:items-end">
              <label className="block flex-1">
                <span className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-ink-soft">Proxy Name</span>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Residential US-East"
                  className="w-full rounded-lg border border-line px-3 py-2 text-sm outline-none focus:border-action focus:ring-2 focus:ring-action/15"
                />
              </label>
              <label className="block flex-1">
                <span className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-ink-soft">Proxy API URL</span>
                <input
                  required
                  value={apiUrl}
                  onChange={(e) => setApiUrl(e.target.value)}
                  placeholder="http://user:pass@host:port"
                  className="w-full rounded-lg border border-line px-3 py-2 text-sm outline-none focus:border-action focus:ring-2 focus:ring-action/15"
                />
              </label>
              <button
                type="submit"
                disabled={adding}
                className="flex items-center justify-center gap-1.5 rounded-lg bg-action px-4 py-2 text-sm font-medium text-white hover:bg-action/90 disabled:opacity-60"
              >
                {adding ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
                Add Proxy
              </button>
            </form>
            {error && <p className="mt-2 text-xs text-critical">{error}</p>}
          </>
        )}
      </div>
    </div>
  );
}
