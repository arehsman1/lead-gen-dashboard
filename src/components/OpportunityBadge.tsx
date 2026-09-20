import { OpportunityLevel } from "@/lib/types";

const CONFIG: Record<OpportunityLevel, { emoji: string; label: string; text: string; bg: string }> = {
  high: { emoji: "🔴", label: "High", text: "text-critical", bg: "bg-critical-bg" },
  medium: { emoji: "🟡", label: "Medium", text: "text-watch", bg: "bg-watch-bg" },
  low: { emoji: "🟢", label: "Low", text: "text-strong", bg: "bg-strong-bg" },
};

/**
 * How promising a prospect a lead is — set the moment it's found (a
 * preliminary estimate from raw scraped signals) and refined once an
 * audit actually runs. null means neither has happened yet (shouldn't
 * normally occur post-search, but handled rather than crashing).
 */
export default function OpportunityBadge({ level }: { level: OpportunityLevel | null }) {
  if (!level) {
    return <span className="text-xs text-ink-soft">—</span>;
  }
  const { emoji, label, text, bg } = CONFIG[level];
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${text} ${bg}`}>
      {emoji} {label}
    </span>
  );
}
