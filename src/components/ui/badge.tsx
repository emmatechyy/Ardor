import { cn } from "@/lib/utils";

/** Status / type badge with restrained colors. */
const BADGE_COLORS: Record<string, string> = {
  default: "border-line bg-elevated text-muted",
  accent: "border-accent/30 bg-accent/10 text-accent",
  success: "border-success/30 bg-success/10 text-success",
  warning: "border-warning/30 bg-warning/10 text-warning",
  danger: "border-danger/30 bg-danger/10 text-danger",
};

export function Badge({ children, tone = "default", className }: { children: React.ReactNode; tone?: keyof typeof BADGE_COLORS; className?: string }) {
  return (
    <span className={cn("inline-flex items-center rounded-full border px-2 py-0.5 text-2xs font-medium", BADGE_COLORS[tone], className)}>
      {children}
    </span>
  );
}

const STATUS_TONES: Record<string, keyof typeof BADGE_COLORS> = {
  OPEN: "success",
  CLOSING_SOON: "warning",
  ROLLING: "accent",
  CLOSED: "danger",
  UNKNOWN: "default",
  CURRENT: "success",
  NEEDS_RECHECKING: "warning",
  POTENTIALLY_OUTDATED: "warning",
  EXPIRED: "danger",
  UNVERIFIED: "default",
  VERIFIED: "success",
  IDEA: "default",
  EARLY_STAGE: "accent",
  ESTABLISHED: "success",
};

export function StatusBadge({ status }: { status: string }) {
  const tone = STATUS_TONES[status] ?? "default";
  const label = status.replace(/_/g, " ").toLowerCase();
  return <Badge tone={tone}>{label}</Badge>;
}

export function FreshnessBadge({ freshness, origin }: { freshness: string; origin?: string }) {
  return (
    <span className="inline-flex items-center gap-1" title={origin ? `Data origin: ${origin}` : undefined}>
      <StatusBadge status={freshness} />
      {origin === "SEED" && <Badge tone="default" className="border-dashed">seed data</Badge>}
    </span>
  );
}
