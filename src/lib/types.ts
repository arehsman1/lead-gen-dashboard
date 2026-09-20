// ---------------------------------------------------------------------------
// Domain types — mirror the FastAPI backend's Pydantic response shapes
// field-for-field (snake_case, matching the JSON the API actually returns),
// so no mapping layer is needed between fetch and render.
// ---------------------------------------------------------------------------

export type SourceApi = "serpapi" | "apify" | "both" | "all";

export interface Proxy {
  id: string;
  name: string;
  api_url: string;
  status: "untested" | "alive" | "failed";
  last_checked: string | null;
  response_time_ms: number | null;
  created_at: string;
}

export type AuditStatus = "not_started" | "queued" | "running" | "complete" | "failed";
export type PdfStatus = "not_generated" | "generating" | "ready" | "failed";
export type EmailStatus = "no_email_found" | "not_generated" | "draft" | "ready" | "sent" | "failed" | "access_blocked";

export type OpportunityLevel = "high" | "medium" | "low";

export interface Business {
  id: string;
  user_id: string;
  search_id: string | null;
  name: string;
  industry: string | null;
  location: string | null;
  website: string | null;
  phone: string | null;
  phone_e164: string | null;
  whatsapp_status: "available" | "not_available" | "unknown";
  whatsapp_checked_at: string | null;
  whatsapp_last_error: string | null;
  address: string | null;
  google_maps_url: string | null;
  google_place_id: string | null;
  rating: number | null;
  review_count: number | null;
  source_api: SourceApi;
  public_email: string | null;
  date_found: string;
  audit_status: AuditStatus;
  pdf_status: PdfStatus;
  email_status: EmailStatus;
  // Bot-protection: what the last website crawl found — lets the UI
  // eventually distinguish "genuinely no email" from "site blocked us."
  website_access_status: string | null;
  opportunity_score: number | null;
  opportunity_level: OpportunityLevel | null;
  is_deleted: boolean;
  created_at: string;
  updated_at: string;
}

export interface DiscoveredEmail {
  id: string;
  business_id: string;
  email: string;
  source_page: string | null;
  is_primary: boolean;
  syntax_valid: boolean;
  domain_valid: boolean | null;
  mx_valid: boolean | null;
  is_disposable: boolean;
  catch_all: boolean | null;
  confidence_score: number;
  verification_status: "valid" | "risky" | "invalid" | "unknown";
  verified_at: string;
}

export interface PublicAuditReport {
  business_name: string;
  industry: string | null;
  location: string | null;
  website: string | null;
  scores: AuditScores;
  findings: AuditFinding[];
  recommended_services: string[];
  generated_at: string;
}

export type JobStage =
  | "searching"
  | "collecting"
  | "paginating"
  | "deduping"
  | "saving"
  | "scoring"
  | "auditing"
  | "generating_reports"
  | "completed"
  | "failed";

export const JOB_STAGE_LABELS: Record<JobStage, string> = {
  searching: "Searching Businesses",
  collecting: "Collecting Results",
  paginating: "Pagination",
  deduping: "Duplicate Removal",
  saving: "Saving Leads",
  scoring: "Lead Opportunity Scoring",
  auditing: "Automatic Auditing",
  generating_reports: "Generating Reports",
  completed: "Completed",
  failed: "Failed",
};

export interface SearchHistoryEntry {
  id: string;
  user_id: string;
  keyword: string;
  location: string;
  apis_used: SourceApi;
  result_count: number;
  status: "running" | "complete" | "failed";
  error_detail: string | null;
  started_at: string;
  finished_at: string | null;
  created_at: string;
  stage: JobStage;
  businesses_found: number;
  duplicates_removed: number;
  current_page: number | null;
  pages_processed: number | null;
}

export interface JobDetail extends SearchHistoryEntry {
  businesses_saved: number;
  audits_waiting: number;
  audits_running: number;
  audits_completed: number;
  audits_failed: number;
  overall_progress: number;
}

export type ScoreValue = number | null;

export interface AuditScores {
  website_score: ScoreValue;
  google_business_score: number;
  overall_score: number;
  opportunity_score: number;
}

export type FindingCategory =
  | "website_foundation"
  | "lead_generation"
  | "business_trust"
  | "technical_seo"
  | "google_business"
  | "reviews_trust"
  | "local_seo";

export type FindingSeverity = "strong" | "watch" | "critical";

export interface AuditFinding {
  id?: string;
  category: FindingCategory;
  item_key: string | null;
  label: string;
  detail: string;
  recommendation: string | null;
  severity: FindingSeverity;
}

export interface Audit {
  id: string;
  business_id: string;
  has_website: boolean;
  scores: AuditScores;
  findings: AuditFinding[];
  recommended_services: string[];
  created_at: string;
}

export interface GeneratedPdf {
  id: string;
  business_id: string;
  audit_id: string;
  storage_path: string | null;
  status: PdfStatus;
  created_at: string;
}

export interface GeneratedEmail {
  id: string;
  business_id: string;
  pdf_id: string | null;
  subject: string | null;
  body: string | null;
  status: EmailStatus;
  created_at: string;
}

export interface EmailHistoryEntry {
  id: string;
  business_id: string;
  businesses?: { name: string };
  recipient: string;
  subject: string | null;
  date_generated: string;
  date_sent: string | null;
  delivery_status: "Draft" | "Ready" | "Sent" | "Failed";
}

export interface ActivityLogEntry {
  id: string;
  business_id: string | null;
  action:
    | "Search Started"
    | "Search Completed"
    | "Audit Generated"
    | "PDF Generated"
    | "Email Generated"
    | "Email Sent"
    | "Email Failed";
  detail: string | null;
  status: "success" | "error" | "pending";
  created_at: string;
}

export interface DashboardTotals {
  total_businesses: number;
  total_audits: number;
  total_pdfs: number;
  total_emails_generated: number;
  total_emails_sent: number;
  total_leads_processed: number;
}

export type AiProvider = "openai" | "claude" | "gemini" | "grok";

// Curated defaults for the Settings model dropdown — mirrors
// PROVIDER_MODELS in app/services/ai_service.py on the backend. Not an
// enforced list; "Custom" lets you type any model string the provider
// actually accepts, since providers ship new models faster than this
// list can be kept current.
export const PROVIDER_MODELS: Record<AiProvider, string[]> = {
  openai: ["gpt-5.5", "gpt-5.4", "gpt-5.4-mini", "gpt-4o", "gpt-4o-mini"],
  claude: ["claude-opus-4-8", "claude-sonnet-4-6", "claude-haiku-4-5-20251001"],
  gemini: ["gemini-3.5-flash", "gemini-3.1-pro", "gemini-2.5-flash", "gemini-2.5-flash-lite"],
  grok: ["grok-4.5", "grok-4.3", "grok-4.20", "grok-4.1-fast"],
};

export const PROVIDER_LABELS: Record<AiProvider, string> = {
  openai: "OpenAI",
  claude: "Claude",
  gemini: "Gemini",
  grok: "Grok",
};

export interface SettingsOut {
  openai_api_key_set: boolean;
  claude_api_key_set: boolean;
  gemini_api_key_set: boolean;
  grok_api_key_set: boolean;
  ai_provider: AiProvider;
  ai_model: string | null;
  auto_audit_enabled: boolean;
  max_concurrent_audits: number;
  max_leads_per_search: number | null;
  max_crawl_pages: number;
  use_free_proxyscrape_proxies: boolean;
  browser_fallback_enabled: boolean;
  serpapi_key_set: boolean;
  apify_token_set: boolean;
  resend_api_key_set: boolean;
  telegram_bot_token_set: boolean;
  telegram_chat_id: string | null;
  whatsapp_provider: string | null;
  whatsapp_api_key_set: boolean;
  whatsapp_phone_number_id: string | null;
  whatsapp_webhook_url: string | null;
  default_industry: string | null;
  default_location: string | null;
  serpapi_enabled: boolean;
  apify_enabled: boolean;
  brand_name: string;
}

export interface Country {
  id: string;
  name: string;
  iso2: string;
  iso3: string;
}

export interface StateProvince {
  id: string;
  country_id: string;
  name: string;
  state_code: string;
}

export type ApiKeyProvider = "serpapi" | "apify";

export interface SavedApiKey {
  id: string;
  provider: ApiKeyProvider;
  name: string;
  created_at: string;
}
