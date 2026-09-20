"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, XCircle, Loader2 } from "lucide-react";
import Topbar from "@/components/Topbar";
import SavedApiKeysManager from "@/components/SavedApiKeysManager";
import AiProviderPicker from "@/components/AiProviderPicker";
import { apiFetch, ApiError } from "@/lib/api";
import { AiProvider, SettingsOut } from "@/lib/types";

type KeyField = "serpapi_key" | "apify_token" | "resend_api_key" | "telegram_bot_token";
type TestState = "idle" | "testing" | "ok" | "fail";

const KEY_FIELDS: { key: KeyField; provider: string; label: string; placeholder: string }[] = [
  { key: "serpapi_key", provider: "serpapi", label: "SerpApi Key", placeholder: "serpapi key" },
  { key: "apify_token", provider: "apify", label: "Apify Token", placeholder: "apify_api_..." },
  { key: "resend_api_key", provider: "resend", label: "Resend API Key", placeholder: "re_..." },
];

const AI_KEY_FIELD: Record<AiProvider, string> = {
  openai: "openai_api_key",
  claude: "claude_api_key",
  gemini: "gemini_api_key",
  grok: "grok_api_key",
};

/** Small per-section Save button + "Saved" indicator, reused at the
 * bottom of every settings section now that each saves independently
 * instead of one page-wide button. */
function SectionSaveBar({
  saving,
  saved,
  onSave,
}: {
  saving: boolean;
  saved: boolean;
  onSave: () => void;
}) {
  return (
    <div className="mt-4 flex items-center justify-end gap-3">
      {saved && <span className="text-xs text-strong">Saved</span>}
      <button
        type="button"
        onClick={onSave}
        disabled={saving}
        className="rounded-lg bg-action px-4 py-2 text-sm font-medium text-white hover:bg-action/90 disabled:opacity-60"
      >
        {saving ? "Saving…" : "Save"}
      </button>
    </div>
  );
}

export default function SettingsPage() {
  const [loaded, setLoaded] = useState(false);
  const [settings, setSettings] = useState<SettingsOut | null>(null);
  const [values, setValues] = useState<Record<KeyField, string>>({
    serpapi_key: "", apify_token: "", resend_api_key: "", telegram_bot_token: "",
  });
  const [aiProvider, setAiProvider] = useState<AiProvider>("openai");
  const [aiModel, setAiModel] = useState("");
  const [aiKeyValue, setAiKeyValue] = useState("");
  const [telegramChatId, setTelegramChatId] = useState("");
  const [testState, setTestState] = useState<Record<string, TestState>>({});
  const [testMessage, setTestMessage] = useState<Record<string, string>>({});
  const [defaultIndustry, setDefaultIndustry] = useState("");
  const [defaultLocation, setDefaultLocation] = useState("");
  const [serpApiEnabled, setSerpApiEnabled] = useState(true);
  const [apifyEnabled, setApifyEnabled] = useState(true);
  const [autoAuditEnabled, setAutoAuditEnabled] = useState(true);
  const [maxConcurrentAudits, setMaxConcurrentAudits] = useState(5);
  const [customConcurrency, setCustomConcurrency] = useState("");
  const [maxLeadsPerSearch, setMaxLeadsPerSearch] = useState<number | null>(null);
  const [customLeadsLimit, setCustomLeadsLimit] = useState("");
  const [browserFallbackEnabled, setBrowserFallbackEnabled] = useState(false);
  const [maxCrawlPages, setMaxCrawlPages] = useState(15);
  const [customCrawlPages, setCustomCrawlPages] = useState("");
  const [useFreeProxyscrapeProxies, setUseFreeProxyscrapeProxies] = useState(false);
  const [whatsappProvider, setWhatsappProvider] = useState("");
  const [whatsappPhoneNumberId, setWhatsappPhoneNumberId] = useState("");
  const [whatsappWebhookUrl, setWhatsappWebhookUrl] = useState("");
  // Per-section save state, replacing the single page-wide Save button —
  // each section below now saves independently, sending only its own
  // fields (the backend's PUT /settings only touches fields actually
  // present in the request as of this change, so a partial save from one
  // section can no longer clobber another section's settings).
  const [sectionSaving, setSectionSaving] = useState<Record<string, boolean>>({});
  const [sectionSaved, setSectionSaved] = useState<Record<string, boolean>>({});

  useEffect(() => {
    apiFetch<SettingsOut>("/api/settings").then((s) => {
      setSettings(s);
      setDefaultIndustry(s.default_industry ?? "");
      setDefaultLocation(s.default_location ?? "");
      setSerpApiEnabled(s.serpapi_enabled);
      setAutoAuditEnabled(s.auto_audit_enabled);
      setMaxConcurrentAudits(s.max_concurrent_audits);
      if (![1, 5, 10, 20].includes(s.max_concurrent_audits)) {
        setCustomConcurrency(String(s.max_concurrent_audits));
      }
      setMaxLeadsPerSearch(s.max_leads_per_search);
      if (s.max_leads_per_search !== null && ![20, 50, 100, 250, 500, 1000].includes(s.max_leads_per_search)) {
        setCustomLeadsLimit(String(s.max_leads_per_search));
      }
      setBrowserFallbackEnabled(s.browser_fallback_enabled);
      setMaxCrawlPages(s.max_crawl_pages);
      if (![5, 15, 30, 50].includes(s.max_crawl_pages)) {
        setCustomCrawlPages(String(s.max_crawl_pages));
      }
      setUseFreeProxyscrapeProxies(s.use_free_proxyscrape_proxies);
      setWhatsappProvider(s.whatsapp_provider ?? "");
      setWhatsappPhoneNumberId(s.whatsapp_phone_number_id ?? "");
      setWhatsappWebhookUrl(s.whatsapp_webhook_url ?? "");
      setApifyEnabled(s.apify_enabled);
      setTelegramChatId(s.telegram_chat_id ?? "");
      setAiProvider(s.ai_provider);
      setAiModel(s.ai_model ?? "");
      setLoaded(true);
    });
  }, []);

  // Switching providers clears the (unsaved) key input for the previous
  // provider rather than carrying it over — pasting an OpenAI key while
  // Gemini is selected and then switching providers shouldn't silently
  // save that key under the wrong provider.
  function handleProviderChange(p: AiProvider) {
    setAiProvider(p);
    setAiKeyValue("");
    setAiModel(settings && settings.ai_provider === p ? settings.ai_model ?? "" : "");
  }

  // Maps a test-connection provider name back to whichever KEY_FIELDS
  // entry (or the Telegram bot-token field) holds its not-yet-saved
  // value, so "Test connection" checks what's actually typed in the box
  // rather than always re-testing the last saved key — previously this
  // silently ignored anything typed but not yet saved, which showed up
  // as confusing "No key saved" / wrong-key failures even with a
  // correct key sitting right there in the input.
  function unsavedKeyFor(provider: string): string | undefined {
    if (provider === "telegram") return values.telegram_bot_token || undefined;
    if (provider === aiProvider) return aiKeyValue || undefined;
    const field = KEY_FIELDS.find((f) => f.provider === provider)?.key;
    return field ? values[field] || undefined : undefined;
  }

  async function testConnection(provider: string): Promise<{ ok: boolean; message: string }> {
    setTestState((s) => ({ ...s, [provider]: "testing" }));
    setTestMessage((m) => ({ ...m, [provider]: "" }));
    try {
      const result = await apiFetch<{ ok: boolean; message: string }>("/api/settings/test-connection", {
        method: "POST",
        body: JSON.stringify({
          provider,
          api_key: unsavedKeyFor(provider),
          chat_id: provider === "telegram" ? telegramChatId || undefined : undefined,
        }),
      });
      setTestState((s) => ({ ...s, [provider]: result.ok ? "ok" : "fail" }));
      setTestMessage((m) => ({ ...m, [provider]: result.message }));
      return result;
    } catch (e) {
      const message = e instanceof ApiError ? e.message : "Request failed";
      setTestState((s) => ({ ...s, [provider]: "fail" }));
      setTestMessage((m) => ({ ...m, [provider]: message }));
      return { ok: false, message };
    }
  }

  // Backs AiProviderPicker's "Refresh" button — asks the provider directly
  // which models this key can use. Sends the in-progress typed key
  // (aiKeyValue) if there is one, so you can check a not-yet-saved key;
  // the backend falls back to the saved key for that provider otherwise.
  async function refreshModels(provider: string): Promise<string[]> {
    const result = await apiFetch<{ provider: string; models: string[] }>("/api/settings/list-models", {
      method: "POST",
      body: JSON.stringify({ provider, api_key: aiKeyValue || null }),
    });
    return result.models;
  }

  async function saveSection(section: string, body: Record<string, unknown>) {
    setSectionSaving((s) => ({ ...s, [section]: true }));
    setSectionSaved((s) => ({ ...s, [section]: false }));
    try {
      const updated = await apiFetch<SettingsOut>("/api/settings", { method: "PUT", body: JSON.stringify(body) });
      setSettings(updated);
      setSectionSaved((s) => ({ ...s, [section]: true }));
      return true;
    } catch (e) {
      console.error(e instanceof ApiError ? e.message : e);
      return false;
    } finally {
      setSectionSaving((s) => ({ ...s, [section]: false }));
    }
  }

  async function saveApiKeys() {
    const body: Record<string, unknown> = {};
    for (const { key } of KEY_FIELDS) {
      if (values[key]) body[key] = values[key];
    }
    const ok = await saveSection("api_keys", body);
    if (ok) setValues((v) => ({ ...v, serpapi_key: "", apify_token: "", resend_api_key: "" }));
  }

  async function saveAiProvider() {
    const body: Record<string, unknown> = { ai_provider: aiProvider, ai_model: aiModel || null };
    if (aiKeyValue) body[AI_KEY_FIELD[aiProvider]] = aiKeyValue;
    const ok = await saveSection("ai_provider", body);
    if (ok) setAiKeyValue("");
  }

  async function saveNotifications() {
    const body: Record<string, unknown> = { telegram_chat_id: telegramChatId };
    if (values.telegram_bot_token) body.telegram_bot_token = values.telegram_bot_token;
    const ok = await saveSection("notifications", body);
    if (ok) setValues((v) => ({ ...v, telegram_bot_token: "" }));
  }

  async function saveScrapers() {
    await saveSection("scrapers", {
      max_leads_per_search: maxLeadsPerSearch,
      serpapi_enabled: serpApiEnabled,
      apify_enabled: apifyEnabled,
    });
  }

  async function saveWebsiteAudit() {
    await saveSection("website_audit", { browser_fallback_enabled: browserFallbackEnabled });
  }

  async function saveWebsiteCrawling() {
    await saveSection("website_crawling", {
      max_crawl_pages: maxCrawlPages,
      use_free_proxyscrape_proxies: useFreeProxyscrapeProxies,
    });
  }

  async function saveAuditSettings() {
    await saveSection("audit_settings", {
      auto_audit_enabled: autoAuditEnabled,
      max_concurrent_audits: maxConcurrentAudits,
    });
  }

  async function saveSearchDefaults() {
    await saveSection("search_defaults", {
      default_industry: defaultIndustry,
      default_location: defaultLocation,
    });
  }

  if (!loaded) {
    return (
      <div className="flex items-center justify-center py-24 text-ink-soft">
        <Loader2 className="animate-spin" size={20} />
      </div>
    );
  }

  return (
    <div>
      <Topbar title="Settings" description="API keys, defaults, and scraper toggles for your account." />

      <div className="space-y-6">
        <section className="rounded-xl border border-line bg-white p-5">
          <h2 className="text-sm font-semibold text-ink">API Keys</h2>
          <p className="mt-1 text-xs text-ink-soft">
            Keys are stored encrypted and never shown in full once saved. Nothing here is sent anywhere until you save.
          </p>
          <div className="mt-4 space-y-4">
            {KEY_FIELDS.map(({ key, provider, label, placeholder }) => {
              const isSet = settings?.[`${key}_set` as keyof SettingsOut];
              return (
                <div key={key} className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <label className="w-40 shrink-0 text-sm font-medium text-ink">{label}</label>
                  <input
                    type="password"
                    value={values[key]}
                    onChange={(e) => setValues((v) => ({ ...v, [key]: e.target.value }))}
                    placeholder={isSet ? "•••••••••• (saved)" : placeholder}
                    className="flex-1 rounded-lg border border-line px-3 py-2 text-sm outline-none focus:border-action focus:ring-2 focus:ring-action/15"
                  />
                  <button
                    type="button"
                    onClick={() => testConnection(provider)}
                    className="flex w-32 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-line px-3 py-2 text-xs font-medium text-ink-soft hover:border-action hover:text-action"
                  >
                    {testState[provider] === "testing" && <Loader2 size={13} className="animate-spin" />}
                    {testState[provider] === "ok" && <CheckCircle2 size={13} className="text-strong" />}
                    {testState[provider] === "fail" && <XCircle size={13} className="text-critical" />}
                    {!testState[provider] || testState[provider] === "idle" ? "Test connection" : testState[provider] === "testing" ? "Testing…" : testState[provider] === "ok" ? "Connected" : "Failed"}
                  </button>
                </div>
              );
            })}
          </div>
          <SectionSaveBar saving={!!sectionSaving.api_keys} saved={!!sectionSaved.api_keys} onSave={saveApiKeys} />
        </section>

        <AiProviderPicker
          settings={settings}
          provider={aiProvider}
          onProviderChange={handleProviderChange}
          model={aiModel}
          onModelChange={setAiModel}
          keyValue={aiKeyValue}
          onKeyValueChange={setAiKeyValue}
          onTest={() => testConnection(aiProvider)}
          onRefreshModels={() => refreshModels(aiProvider)}
          onSave={saveAiProvider}
          saving={!!sectionSaving.ai_provider}
          saved={!!sectionSaved.ai_provider}
        />

        <SavedApiKeysManager />

        <section className="rounded-xl border border-line bg-white p-5">
          <h2 className="text-sm font-semibold text-ink">Notifications</h2>
          <p className="mt-1 text-xs text-ink-soft">
            Get a Telegram message every time an outreach email is sent or fails. Message @BotFather to create a
            bot and get a token, then message your bot once and check{" "}
            <code className="rounded bg-bg-soft px-1 py-0.5">
              https://api.telegram.org/bot&lt;TOKEN&gt;/getUpdates
            </code>{" "}
            for your chat ID.
          </p>
          <div className="mt-4 space-y-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <label className="w-40 shrink-0 text-sm font-medium text-ink">Bot Token</label>
              <input
                type="password"
                value={values.telegram_bot_token}
                onChange={(e) => setValues((v) => ({ ...v, telegram_bot_token: e.target.value }))}
                placeholder={settings?.telegram_bot_token_set ? "•••••••••• (saved)" : "123456:ABC-DEF..."}
                className="flex-1 rounded-lg border border-line px-3 py-2 text-sm outline-none focus:border-action focus:ring-2 focus:ring-action/15"
              />
              <button
                type="button"
                onClick={() => testConnection("telegram")}
                className="flex w-36 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-line px-3 py-2 text-xs font-medium text-ink-soft hover:border-action hover:text-action"
              >
                {testState.telegram === "testing" && <Loader2 size={13} className="animate-spin" />}
                {testState.telegram === "ok" && <CheckCircle2 size={13} className="text-strong" />}
                {testState.telegram === "fail" && <XCircle size={13} className="text-critical" />}
                {!testState.telegram || testState.telegram === "idle" ? "Verify Connection" : testState.telegram === "testing" ? "Verifying…" : testState.telegram === "ok" ? "Connected!" : "Failed"}
              </button>
            </div>
            {testState.telegram === "fail" && testMessage.telegram && (
              <p className="text-xs text-critical">{testMessage.telegram}</p>
            )}
            {testState.telegram === "ok" && testMessage.telegram && (
              <p className="text-xs text-strong">{testMessage.telegram}</p>
            )}
            <label className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <span className="w-40 shrink-0 text-sm font-medium text-ink">Chat ID</span>
              <input
                value={telegramChatId}
                onChange={(e) => setTelegramChatId(e.target.value)}
                placeholder="123456789"
                className="flex-1 rounded-lg border border-line px-3 py-2 text-sm outline-none focus:border-action focus:ring-2 focus:ring-action/15"
              />
            </label>
          </div>
          <SectionSaveBar saving={!!sectionSaving.notifications} saved={!!sectionSaved.notifications} onSave={saveNotifications} />
        </section>

        <section className="rounded-xl border border-line bg-white p-5 opacity-75">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-ink">WhatsApp</h2>
            <span className="rounded-full bg-bg-soft px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-ink-soft">
              Coming Soon
            </span>
          </div>
          <p className="mt-1 text-xs text-ink-soft">
            WhatsApp outreach notifications aren&apos;t available yet — these fields are here so Settings has
            somewhere to store them once this ships. Nothing else in the app depends on WhatsApp right now.
          </p>
          <div className="mt-4 space-y-3 opacity-60">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <label className="w-40 shrink-0 text-sm font-medium text-ink">Provider</label>
              <input
                disabled
                value={whatsappProvider}
                onChange={(e) => setWhatsappProvider(e.target.value)}
                placeholder="e.g. Twilio, Meta Cloud API"
                className="flex-1 cursor-not-allowed rounded-lg border border-line bg-bg-soft px-3 py-2 text-sm outline-none"
              />
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <label className="w-40 shrink-0 text-sm font-medium text-ink">API Key</label>
              <input
                disabled
                type="password"
                placeholder="disabled until launch"
                className="flex-1 cursor-not-allowed rounded-lg border border-line bg-bg-soft px-3 py-2 text-sm outline-none"
              />
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <label className="w-40 shrink-0 text-sm font-medium text-ink">Phone Number ID</label>
              <input
                disabled
                value={whatsappPhoneNumberId}
                onChange={(e) => setWhatsappPhoneNumberId(e.target.value)}
                className="flex-1 cursor-not-allowed rounded-lg border border-line bg-bg-soft px-3 py-2 text-sm outline-none"
              />
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <label className="w-40 shrink-0 text-sm font-medium text-ink">Webhook URL</label>
              <input
                disabled
                value={whatsappWebhookUrl}
                onChange={(e) => setWhatsappWebhookUrl(e.target.value)}
                className="flex-1 cursor-not-allowed rounded-lg border border-line bg-bg-soft px-3 py-2 text-sm outline-none"
              />
            </div>
            <div className="flex items-center justify-between rounded-lg border border-line px-4 py-3">
              <span className="text-sm text-ink">Status</span>
              <span className="rounded-full bg-bg-soft px-2 py-0.5 text-xs font-medium text-ink-soft">Disabled</span>
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-line bg-white p-5">
          <h2 className="text-sm font-semibold text-ink">Scrapers</h2>
          <div className="mt-4 space-y-3">
            <div className="rounded-lg border border-line px-4 py-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-ink">Maximum Leads Per Search</span>
                <span className="text-xs text-ink-soft">
                  {maxLeadsPerSearch === null
                    ? "Collects every valid business available"
                    : "Stops once this many are found"}
                </span>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMaxLeadsPerSearch(null);
                    setCustomLeadsLimit("");
                  }}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                    maxLeadsPerSearch === null
                      ? "border-action bg-action/10 text-action"
                      : "border-line text-ink-soft hover:border-ink-soft"
                  }`}
                >
                  Unlimited
                </button>
                {[20, 50, 100, 250, 500, 1000].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => {
                      setMaxLeadsPerSearch(n);
                      setCustomLeadsLimit("");
                    }}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                      maxLeadsPerSearch === n && !customLeadsLimit
                        ? "border-action bg-action/10 text-action"
                        : "border-line text-ink-soft hover:border-ink-soft"
                    }`}
                  >
                    {n}
                  </button>
                ))}
                <input
                  type="number"
                  min={1}
                  max={5000}
                  placeholder="Custom"
                  value={customLeadsLimit}
                  onChange={(e) => {
                    setCustomLeadsLimit(e.target.value);
                    const n = parseInt(e.target.value, 10);
                    if (n >= 1 && n <= 5000) setMaxLeadsPerSearch(n);
                  }}
                  className="w-20 rounded-lg border border-line px-2 py-1.5 text-xs outline-none focus:border-action focus:ring-2 focus:ring-action/15"
                />
              </div>
            </div>
            <label className="flex items-center justify-between rounded-lg border border-line px-4 py-3">
              <span className="text-sm text-ink">Enable SerpApi</span>
              <input type="checkbox" checked={serpApiEnabled} onChange={(e) => setSerpApiEnabled(e.target.checked)} className="h-4 w-4 accent-action" />
            </label>
            <label className="flex items-center justify-between rounded-lg border border-line px-4 py-3">
              <span className="text-sm text-ink">Enable Apify</span>
              <input type="checkbox" checked={apifyEnabled} onChange={(e) => setApifyEnabled(e.target.checked)} className="h-4 w-4 accent-action" />
            </label>
            <label className="flex items-center justify-between rounded-lg border border-line px-4 py-3">
            </label>
          </div>
          <SectionSaveBar saving={!!sectionSaving.scrapers} saved={!!sectionSaved.scrapers} onSave={saveScrapers} />
        </section>

        <section className="rounded-xl border border-line bg-white p-5">
          <h2 className="text-sm font-semibold text-ink">Website Audit</h2>
          <p className="mt-1 text-xs text-ink-soft">
            When a website audit can&apos;t read enough from a fast HTTP request (typically a JavaScript-rendered
            site), retry it with a real headless browser instead.
          </p>
          <div className="mt-4 rounded-lg border border-watch/40 bg-watch-bg px-4 py-3 text-xs text-ink">
            <p className="font-medium text-watch">Before turning this on</p>
            <p className="mt-1 text-ink-soft">
              Playwright and headless Chromium are installed automatically on deploy, so this toggle is all that
              controls whether they&apos;re ever actually used — but it uses meaningfully more RAM per audit than
              anything else this app does, since each concurrent audit that falls back to a browser launches its
              own Chromium instance. On a small VPS, turning this on with a high &quot;Maximum Concurrent
              Audits&quot; setting could exhaust available memory. Start with a low concurrency limit and watch{" "}
              <code>free -h</code> on your server after enabling this.
            </p>
          </div>
          <label className="mt-4 flex items-center justify-between rounded-lg border border-line px-4 py-3">
            <span className="text-sm text-ink">Enable Browser Rendering Fallback</span>
            <input
              type="checkbox"
              checked={browserFallbackEnabled}
              onChange={(e) => setBrowserFallbackEnabled(e.target.checked)}
              className="h-4 w-4 accent-action"
            />
          </label>
          <SectionSaveBar saving={!!sectionSaving.website_audit} saved={!!sectionSaved.website_audit} onSave={saveWebsiteAudit} />
        </section>

        <section className="rounded-xl border border-line bg-white p-5">
          <h2 className="text-sm font-semibold text-ink">Website Crawling</h2>
          <p className="mt-1 text-xs text-ink-soft">
            How many pages of a business&apos;s own website to crawl per audit (homepage, contact, about, team, and
            other discovered pages) when looking for emails and phone numbers.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {[5, 15, 30, 50].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => {
                  setMaxCrawlPages(n);
                  setCustomCrawlPages("");
                }}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                  maxCrawlPages === n && !customCrawlPages
                    ? "border-action bg-action/10 text-action"
                    : "border-line text-ink-soft hover:border-ink-soft"
                }`}
              >
                {n}
              </button>
            ))}
            <input
              type="number"
              min={1}
              max={100}
              placeholder="Custom"
              value={customCrawlPages}
              onChange={(e) => {
                setCustomCrawlPages(e.target.value);
                const n = parseInt(e.target.value, 10);
                if (n >= 1 && n <= 100) setMaxCrawlPages(n);
              }}
              className="w-20 rounded-lg border border-line px-2 py-1.5 text-xs outline-none focus:border-action focus:ring-2 focus:ring-action/15"
            />
          </div>

          <label className="mt-4 flex items-center justify-between rounded-lg border border-line px-4 py-3">
            <span className="text-sm text-ink">Use Free ProxyScrape Proxies (last resort)</span>
            <input
              type="checkbox"
              checked={useFreeProxyscrapeProxies}
              onChange={(e) => setUseFreeProxyscrapeProxies(e.target.checked)}
              className="h-4 w-4 accent-action"
            />
          </label>
          <div className="mt-2 rounded-lg border border-watch/40 bg-watch-bg px-4 py-3 text-xs text-ink">
            <p className="font-medium text-watch">Before turning this on</p>
            <p className="mt-1 text-ink-soft">
              Only tried as the very last fallback, after direct HTTP, a real browser, and your own configured
              proxies have all failed to get past a block. Free public proxies are unreliable and can be slow or
              unsafe for sensitive data — this only ever fetches a single page through one to see if it gets past a
              block, never a full crawl, and nothing about it is persisted.
            </p>
          </div>

          <SectionSaveBar
            saving={!!sectionSaving.website_crawling}
            saved={!!sectionSaved.website_crawling}
            onSave={saveWebsiteCrawling}
          />
        </section>

        <section className="rounded-xl border border-line bg-white p-5">
          <h2 className="text-sm font-semibold text-ink">Audit Settings</h2>
          <p className="mt-1 text-xs text-ink-soft">
            Automatically audit and generate a PDF for every lead a search finds, instead of clicking Audit on
            each one manually.
          </p>
          <div className="mt-4 space-y-3">
            <label className="flex items-center justify-between rounded-lg border border-line px-4 py-3">
              <span className="text-sm text-ink">Automatic Audit</span>
              <input
                type="checkbox"
                checked={autoAuditEnabled}
                onChange={(e) => setAutoAuditEnabled(e.target.checked)}
                className="h-4 w-4 accent-action"
              />
            </label>
            <div className="rounded-lg border border-line px-4 py-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-ink">Maximum Concurrent Audits</span>
                <span className="text-xs text-ink-soft">How many leads audit at once</span>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {[1, 5, 10, 20].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => {
                      setMaxConcurrentAudits(n);
                      setCustomConcurrency("");
                    }}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                      maxConcurrentAudits === n && !customConcurrency
                        ? "border-action bg-action/10 text-action"
                        : "border-line text-ink-soft hover:border-ink-soft"
                    }`}
                  >
                    {n}
                  </button>
                ))}
                <input
                  type="number"
                  min={1}
                  max={50}
                  placeholder="Custom"
                  value={customConcurrency}
                  onChange={(e) => {
                    setCustomConcurrency(e.target.value);
                    const n = parseInt(e.target.value, 10);
                    if (n >= 1 && n <= 50) setMaxConcurrentAudits(n);
                  }}
                  className="w-20 rounded-lg border border-line px-2 py-1.5 text-xs outline-none focus:border-action focus:ring-2 focus:ring-action/15"
                />
              </div>
            </div>
          </div>
          <SectionSaveBar saving={!!sectionSaving.audit_settings} saved={!!sectionSaved.audit_settings} onSave={saveAuditSettings} />
        </section>

        <section className="rounded-xl border border-line bg-white p-5">
          <h2 className="text-sm font-semibold text-ink">Search Defaults</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-ink-soft">Default industry</span>
              <input value={defaultIndustry} onChange={(e) => setDefaultIndustry(e.target.value)} placeholder="e.g. HVAC" className="w-full rounded-lg border border-line px-3 py-2 text-sm outline-none focus:border-action focus:ring-2 focus:ring-action/15" />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-ink-soft">Default location</span>
              <input value={defaultLocation} onChange={(e) => setDefaultLocation(e.target.value)} placeholder="e.g. Lokoja, Kogi" className="w-full rounded-lg border border-line px-3 py-2 text-sm outline-none focus:border-action focus:ring-2 focus:ring-action/15" />
            </label>
          </div>
          <SectionSaveBar saving={!!sectionSaving.search_defaults} saved={!!sectionSaved.search_defaults} onSave={saveSearchDefaults} />
        </section>
      </div>
    </div>
  );
}
