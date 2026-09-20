"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Search as SearchIcon, Loader2 } from "lucide-react";
import Topbar from "@/components/Topbar";
import SearchStatusCard from "@/components/SearchStatusCard";
import { apiFetch, ApiError } from "@/lib/api";
import { Country, SavedApiKey, SearchHistoryEntry, SourceApi, StateProvince } from "@/lib/types";

export default function LeadSearchPage() {
  const router = useRouter();
  const [keyword, setKeyword] = useState("");

  const [countries, setCountries] = useState<Country[]>([]);
  const [countryIso2, setCountryIso2] = useState("");
  const [states, setStates] = useState<StateProvince[]>([]);
  const [stateCode, setStateCode] = useState("");
  const [loadingStates, setLoadingStates] = useState(false);

  const [apis, setApis] = useState<SourceApi>("both");
  const [serpapiKeys, setSerpapiKeys] = useState<SavedApiKey[]>([]);
  const [apifyKeys, setApifyKeys] = useState<SavedApiKey[]>([]);
  const [serpapiKeyId, setSerpapiKeyId] = useState("");
  const [apifyKeyId, setApifyKeyId] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [started, setStarted] = useState<SearchHistoryEntry | null>(null);
  const [done, setDone] = useState(false);

  // Load all countries once on mount.
  useEffect(() => {
    apiFetch<Country[]>("/api/countries")
      .then(setCountries)
      .catch(() => setError("Could not load the country list — check the backend is reachable."));
  }, []);

  // Load saved API keys once on mount too — these populate the optional
  // "which saved key" pickers below. Not finding any (empty array) isn't
  // an error, since most searches won't use a saved key at all; it just
  // means those pickers stay at their "use default key" option.
  useEffect(() => {
    apiFetch<SavedApiKey[]>("/api/api-keys?provider=serpapi").then(setSerpapiKeys).catch(() => {});
    apiFetch<SavedApiKey[]>("/api/api-keys?provider=apify").then(setApifyKeys).catch(() => {});
  }, []);

  // Load states/provinces for the selected country. Resetting the state
  // selection itself happens directly in the country <select>'s onChange
  // below rather than here — setting state synchronously in response to
  // a prop-like change (countryIso2) inside an effect is exactly the
  // pattern React's cascading-render lint rule flags, and it's redundant
  // anyway since the change that triggers it is already an event handler.
  useEffect(() => {
    if (!countryIso2) return;
    let cancelled = false;

    Promise.resolve()
      .then(() => {
        if (!cancelled) setLoadingStates(true);
      })
      .then(() => apiFetch<StateProvince[]>(`/api/states?country=${countryIso2}`))
      .then((data) => {
        if (!cancelled) setStates(data);
      })
      .catch(() => {
        if (!cancelled) setError("Could not load states/provinces for that country.");
      })
      .finally(() => {
        if (!cancelled) setLoadingStates(false);
      });

    return () => {
      cancelled = true;
    };
  }, [countryIso2]);

  // Derived rather than stored: avoids a synchronous setState([]) inside
  // the effect above for the "no country selected yet" case, and it's
  // simpler than keeping that case in sync by hand either way.
  const visibleStates = countryIso2 ? states : [];

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setIsSearching(true);
    setDone(false);
    try {
      const country = countries.find((c) => c.iso2 === countryIso2);
      const state = states.find((s) => s.state_code === stateCode);
      if (!country || !state) {
        setError("Select a country and state before searching.");
        setIsSearching(false);
        return;
      }
      // The backend's search endpoint still takes a single free-text
      // `location` string — that hasn't changed, since it's passed
      // straight through to SerpApi/Apify either way. Composing it from
      // the structured picks here (rather than changing the backend)
      // keeps this to a frontend-only change: "Texas, United States"
      // instead of a free-typed location a user could misspell.
      const location = `${state.name}, ${country.name}`;
      const result = await apiFetch<SearchHistoryEntry>("/api/search", {
        method: "POST",
        body: JSON.stringify({
          keyword,
          location,
          apis,
          serpapi_key_id: serpapiKeyId || null,
          apify_key_id: apifyKeyId || null,
        }),
      });
      setStarted(result);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Search failed to start");
    } finally {
      setIsSearching(false);
    }
  }

  return (
    <div>
      <Topbar
        title="Lead Search"
        description="Search once, then run SerpApi, Apify, or both in parallel. Results are deduplicated and merged automatically."
      />

      <form onSubmit={handleSearch} className="rounded-xl border border-line bg-white p-5">
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-ink-soft">Keyword</span>
            <div className="relative">
              <SearchIcon size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-soft" />
              <input
                required
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="e.g. hvac repair"
                className="w-full rounded-lg border border-line py-2.5 pl-9 pr-3 text-sm outline-none transition-colors focus:border-action focus:ring-2 focus:ring-action/15"
              />
            </div>
          </label>

          <label className="block">
            <span className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-ink-soft">Country</span>
            <select
              required
              value={countryIso2}
              onChange={(e) => {
                setCountryIso2(e.target.value);
                setStateCode("");
              }}
              className="w-full rounded-lg border border-line bg-white py-2.5 px-3 text-sm outline-none transition-colors focus:border-action focus:ring-2 focus:ring-action/15"
            >
              <option value="" disabled>
                {countries.length === 0 ? "Loading…" : "Select a country"}
              </option>
              {countries.map((c) => (
                <option key={c.id} value={c.iso2}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-ink-soft">
              State / Province
            </span>
            <select
              required
              disabled={!countryIso2 || loadingStates}
              value={stateCode}
              onChange={(e) => setStateCode(e.target.value)}
              className="w-full rounded-lg border border-line bg-white py-2.5 px-3 text-sm outline-none transition-colors focus:border-action focus:ring-2 focus:ring-action/15 disabled:cursor-not-allowed disabled:bg-bg-soft disabled:text-ink-soft"
            >
              <option value="" disabled>
                {!countryIso2 ? "Select a country first" : loadingStates ? "Loading…" : "Select a state/province"}
              </option>
              {visibleStates.map((s) => (
                <option key={s.id} value={s.state_code}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-ink-soft">Data source</span>
            <div className="flex gap-2">
              {(["all", "both", "serpapi", "apify"] as SourceApi[]).map((opt) => (
                <button
                  type="button"
                  key={opt}
                  onClick={() => setApis(opt)}
                  className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                    apis === opt ? "border-action bg-action/10 text-action" : "border-line text-ink-soft hover:border-ink-soft"
                  }`}
                >
                  {opt === "all"
                    ? "All sources"
                    : opt === "both"
                      ? "SerpApi + Apify"
                      : opt === "serpapi"
                        ? "SerpApi only"
                        : "Apify only"}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={isSearching}
            className="flex items-center justify-center gap-2 rounded-lg bg-action px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-action/90 disabled:opacity-60"
          >
            {isSearching && <Loader2 size={15} className="animate-spin" />}
            {isSearching ? "Starting…" : "Run search"}
          </button>
        </div>

        {(apis === "serpapi" || apis === "both" || apis === "apify" || apis === "all") && (serpapiKeys.length > 0 || apifyKeys.length > 0) && (
          <div className="mt-4 grid gap-4 border-t border-line pt-4 sm:grid-cols-2">
            {(apis === "serpapi" || apis === "both" || apis === "all") && serpapiKeys.length > 0 && (
              <label className="block">
                <span className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-ink-soft">SerpApi key</span>
                <select
                  value={serpapiKeyId}
                  onChange={(e) => setSerpapiKeyId(e.target.value)}
                  className="w-full rounded-lg border border-line bg-white py-2.5 px-3 text-sm outline-none transition-colors focus:border-action focus:ring-2 focus:ring-action/15"
                >
                  <option value="">Use default key (Settings)</option>
                  {serpapiKeys.map((k) => (
                    <option key={k.id} value={k.id}>
                      {k.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {(apis === "apify" || apis === "both" || apis === "all") && apifyKeys.length > 0 && (
              <label className="block">
                <span className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-ink-soft">Apify key</span>
                <select
                  value={apifyKeyId}
                  onChange={(e) => setApifyKeyId(e.target.value)}
                  className="w-full rounded-lg border border-line bg-white py-2.5 px-3 text-sm outline-none transition-colors focus:border-action focus:ring-2 focus:ring-action/15"
                >
                  <option value="">Use default key (Settings)</option>
                  {apifyKeys.map((k) => (
                    <option key={k.id} value={k.id}>
                      {k.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
        )}
      </form>

      {error && (
        <div className="mt-4 rounded-lg border border-critical/30 bg-critical-bg px-4 py-3 text-sm text-critical">
          {error}
        </div>
      )}

      {started && (
        <>
          <SearchStatusCard searchId={started.id} initial={started} onDone={() => setDone(true)} />
          {done && (
            <button
              onClick={() => router.push(started ? `/leads?search_id=${started.id}` : "/leads")}
              className="mt-4 rounded-lg border border-line px-4 py-2.5 text-sm font-medium text-ink-soft transition-colors hover:border-ink-soft hover:text-ink"
            >
              View Lead History
            </button>
          )}
        </>
      )}
    </div>
  );
}
