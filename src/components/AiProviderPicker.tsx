"use client";

import { useState } from "react";
import { CheckCircle2, Loader2, RefreshCw, XCircle } from "lucide-react";
import { AiProvider, PROVIDER_LABELS, PROVIDER_MODELS, SettingsOut } from "@/lib/types";

type TestState = "idle" | "testing" | "ok" | "fail";
type RefreshState = "idle" | "loading" | "error";

const PROVIDERS: AiProvider[] = ["openai", "claude", "gemini", "grok"];

const KEY_SET_FIELD: Record<AiProvider, keyof SettingsOut> = {
  openai: "openai_api_key_set",
  claude: "claude_api_key_set",
  gemini: "gemini_api_key_set",
  grok: "grok_api_key_set",
};

/**
 * Provider first, model second — picking a provider (button row, like the
 * Lead Search data-source picker) reveals that provider's own API key
 * input and a model dropdown scoped to just that provider's own models,
 * so you can't end up with an OpenAI key paired with a Gemini model name
 * by accident. "Custom model" is a free-text escape hatch since providers
 * ship new models faster than the curated dropdown list can track.
 */
export default function AiProviderPicker({
  settings,
  provider,
  onProviderChange,
  model,
  onModelChange,
  keyValue,
  onKeyValueChange,
  onTest,
  onRefreshModels,
  onSave,
  saving,
  saved,
}: {
  settings: SettingsOut | null;
  provider: AiProvider;
  onProviderChange: (p: AiProvider) => void;
  model: string;
  onModelChange: (m: string) => void;
  keyValue: string;
  onKeyValueChange: (v: string) => void;
  onTest: () => Promise<{ ok: boolean; message: string }>;
  onRefreshModels: () => Promise<string[]>;
  onSave: () => Promise<void>;
  saving: boolean;
  saved: boolean;
}) {
  const [testState, setTestState] = useState<TestState>("idle");
  const [testMessage, setTestMessage] = useState("");
  const [liveModels, setLiveModels] = useState<string[] | null>(null);
  const [refreshState, setRefreshState] = useState<RefreshState>("idle");
  const [refreshError, setRefreshError] = useState("");

  const curatedModels = PROVIDER_MODELS[provider];
  const availableModels = liveModels ?? curatedModels;
  const isCustomModel = model !== "" && !availableModels.includes(model);
  const keySet = settings ? Boolean(settings[KEY_SET_FIELD[provider]]) : false;

  async function handleRefreshModels() {
    setRefreshState("loading");
    setRefreshError("");
    try {
      const models = await onRefreshModels();
      if (models.length === 0) {
        setRefreshError("No chat models found for this key");
        setRefreshState("error");
        return;
      }
      setLiveModels(models);
      setRefreshState("idle");
    } catch (e) {
      setRefreshError(e instanceof Error ? e.message : "Could not fetch models — check the key above is valid");
      setRefreshState("error");
    }
  }

  async function handleTest() {
    setTestState("testing");
    try {
      const result = await onTest();
      setTestState(result.ok ? "ok" : "fail");
      setTestMessage(result.message);
    } catch {
      setTestState("fail");
      setTestMessage("Request failed");
    }
  }

  return (
    <section className="rounded-xl border border-line bg-white p-5">
      <h2 className="text-sm font-semibold text-ink">AI Provider</h2>
      <p className="mt-1 text-xs text-ink-soft">
        Which model writes audit summaries and outreach emails. Pick a provider, then a model for that provider —
        this avoids pairing the wrong key with the wrong model by accident.
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        {PROVIDERS.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => {
              onProviderChange(p);
              setTestState("idle");
              setLiveModels(null);
              setRefreshState("idle");
            }}
            className={`rounded-lg border px-3.5 py-2 text-sm font-medium transition-colors ${
              provider === p ? "border-action bg-action/10 text-action" : "border-line text-ink-soft hover:border-ink-soft"
            }`}
          >
            {PROVIDER_LABELS[p]}
          </button>
        ))}
      </div>

      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
        <label className="w-40 shrink-0 text-sm font-medium text-ink">{PROVIDER_LABELS[provider]} API Key</label>
        <input
          type="password"
          value={keyValue}
          onChange={(e) => onKeyValueChange(e.target.value)}
          placeholder={keySet ? "•••••••••• (saved)" : "paste key"}
          className="flex-1 rounded-lg border border-line px-3 py-2 text-sm outline-none focus:border-action focus:ring-2 focus:ring-action/15"
        />
        <button
          type="button"
          onClick={handleTest}
          className="flex w-32 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-line px-3 py-2 text-xs font-medium text-ink-soft hover:border-action hover:text-action"
        >
          {testState === "testing" && <Loader2 size={13} className="animate-spin" />}
          {testState === "ok" && <CheckCircle2 size={13} className="text-strong" />}
          {testState === "fail" && <XCircle size={13} className="text-critical" />}
          {testState === "idle" ? "Test connection" : testState === "testing" ? "Testing…" : testState === "ok" ? "Connected" : "Failed"}
        </button>
      </div>
      {testState === "fail" && testMessage && <p className="mt-1.5 text-xs text-critical">{testMessage}</p>}

      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
        <label className="w-40 shrink-0 text-sm font-medium text-ink">Model</label>
        <select
          value={isCustomModel ? "__custom__" : model || availableModels[0]}
          onChange={(e) => onModelChange(e.target.value === "__custom__" ? "" : e.target.value)}
          className="flex-1 rounded-lg border border-line bg-white py-2 px-3 text-sm outline-none focus:border-action focus:ring-2 focus:ring-action/15"
        >
          {availableModels.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
          <option value="__custom__">Custom…</option>
        </select>
        <button
          type="button"
          onClick={handleRefreshModels}
          disabled={refreshState === "loading"}
          title="Ask the provider which models this key can actually use, instead of the built-in list"
          className="flex w-32 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-line px-3 py-2 text-xs font-medium text-ink-soft hover:border-action hover:text-action disabled:opacity-60"
        >
          <RefreshCw size={13} className={refreshState === "loading" ? "animate-spin" : ""} />
          {refreshState === "loading" ? "Fetching…" : "Refresh"}
        </button>
      </div>
      {liveModels && refreshState === "idle" && (
        <p className="mt-1.5 text-xs text-strong">
          Showing {liveModels.length} model{liveModels.length === 1 ? "" : "s"} from your account.
        </p>
      )}
      {refreshState === "error" && <p className="mt-1.5 text-xs text-critical">{refreshError}</p>}
      {(isCustomModel || model === "") && (
        <input
          value={model}
          onChange={(e) => onModelChange(e.target.value)}
          placeholder="exact model string, e.g. gpt-5.4-nano"
          className="mt-2 w-full rounded-lg border border-line px-3 py-2 text-sm outline-none focus:border-action focus:ring-2 focus:ring-action/15 sm:ml-[10.5rem] sm:w-[calc(100%-10.5rem)]"
        />
      )}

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
    </section>
  );
}
