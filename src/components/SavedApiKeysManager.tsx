"use client";

import { useEffect, useState } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api";
import { ApiKeyProvider, SavedApiKey } from "@/lib/types";

const PROVIDERS: { value: ApiKeyProvider; label: string }[] = [
  { value: "serpapi", label: "SerpApi" },
  { value: "apify", label: "Apify" },
];

/**
 * Lets someone save several named SerpApi/Apify keys — e.g. juggling
 * multiple client accounts or working around per-key rate limits — and
 * pick between them on the Lead Search page instead of being limited to
 * the single serpapi_key/apify_token above. Key values are write-only:
 * once saved, this only ever displays name/provider/date, never the key
 * itself, matching how the single-key fields above are masked too.
 */
export default function SavedApiKeysManager() {
  const [keys, setKeys] = useState<SavedApiKey[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [provider, setProvider] = useState<ApiKeyProvider>("serpapi");
  const [name, setName] = useState("");
  const [keyValue, setKeyValue] = useState("");
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<SavedApiKey[]>("/api/api-keys")
      .then(setKeys)
      .finally(() => setLoaded(true));
  }, []);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setAdding(true);
    try {
      const created = await apiFetch<SavedApiKey>("/api/api-keys", {
        method: "POST",
        body: JSON.stringify({ provider, name, key_value: keyValue }),
      });
      setKeys((prev) => [...prev, created].sort((a, b) => a.name.localeCompare(b.name)));
      setName("");
      setKeyValue("");
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not save this key");
    } finally {
      setAdding(false);
    }
  }

  async function handleDelete(id: string) {
    setDeletingId(id);
    try {
      await apiFetch(`/api/api-keys/${id}`, { method: "DELETE" });
      setKeys((prev) => prev.filter((k) => k.id !== id));
    } catch {
      setError("Could not delete that key — try again.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section className="rounded-xl border border-line bg-white p-5">
      <h2 className="text-sm font-semibold text-ink">Saved API Keys</h2>
      <p className="mt-1 text-xs text-ink-soft">
        Save several named SerpApi/Apify keys — useful for juggling multiple accounts or rate limits — and pick
        between them right on the Lead Search page. Leave this empty to keep using the single keys above.
      </p>

      {!loaded ? (
        <div className="mt-4 flex items-center gap-2 text-sm text-ink-soft">
          <Loader2 size={14} className="animate-spin" /> Loading…
        </div>
      ) : (
        <>
          {keys.length > 0 && (
            <ul className="mt-4 divide-y divide-line">
              {keys.map((k) => (
                <li key={k.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="flex items-center gap-2.5 text-sm">
                    <span className="rounded-full bg-bg-soft px-2 py-0.5 text-xs font-medium uppercase tracking-wide text-ink-soft">
                      {k.provider}
                    </span>
                    <span className="font-medium text-ink">{k.name}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(k.id)}
                    disabled={deletingId === k.id}
                    aria-label={`Delete ${k.name}`}
                    className="rounded-md p-1.5 text-ink-soft hover:bg-critical-bg hover:text-critical disabled:opacity-50"
                  >
                    {deletingId === k.id ? <Loader2 size={15} className="animate-spin" /> : <Trash2 size={15} />}
                  </button>
                </li>
              ))}
            </ul>
          )}

          <form onSubmit={handleAdd} className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-end">
            <label className="block sm:w-32">
              <span className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-ink-soft">Provider</span>
              <select
                value={provider}
                onChange={(e) => setProvider(e.target.value as ApiKeyProvider)}
                className="w-full rounded-lg border border-line bg-white py-2 px-3 text-sm outline-none focus:border-action focus:ring-2 focus:ring-action/15"
              >
                {PROVIDERS.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block flex-1">
              <span className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-ink-soft">Name</span>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Client A account"
                className="w-full rounded-lg border border-line px-3 py-2 text-sm outline-none focus:border-action focus:ring-2 focus:ring-action/15"
              />
            </label>
            <label className="block flex-1">
              <span className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-ink-soft">Key value</span>
              <input
                required
                type="password"
                value={keyValue}
                onChange={(e) => setKeyValue(e.target.value)}
                placeholder="paste key"
                className="w-full rounded-lg border border-line px-3 py-2 text-sm outline-none focus:border-action focus:ring-2 focus:ring-action/15"
              />
            </label>
            <button
              type="submit"
              disabled={adding}
              className="flex items-center justify-center gap-1.5 rounded-lg bg-action px-4 py-2 text-sm font-medium text-white hover:bg-action/90 disabled:opacity-60"
            >
              {adding ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
              Add
            </button>
          </form>
          {error && <p className="mt-2 text-xs text-critical">{error}</p>}
        </>
      )}
    </section>
  );
}
