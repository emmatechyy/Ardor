import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { StatusBadge, Badge } from "@/components/ui/badge";
import { SaveButton } from "@/components/ui/save-button";
import { daysUntil, formatDate } from "@/lib/utils";
import type { OpportunityCardData } from "@/services/discovery";

const TYPE_LABELS: Record<string, string> = {
  HACKATHON: "hackathon",
  GRANT: "grant",
  ACCELERATOR: "accelerator",
  INCUBATOR: "incubator",
  FUNDING_PROGRAM: "funding programme",
  DEVELOPER_PROGRAM: "developer programme",
  ECOSYSTEM_INITIATIVE: "ecosystem initiative",
  EVENT: "event",
  PARTNERSHIP_PROGRAM: "partnership programme",
};

export function OpportunityCard({ opportunity: o, saved }: { opportunity: OpportunityCardData; saved: boolean }) {
  const days = daysUntil(o.deadline);
  return (
    <Link href={`/discover/opportunities/${o.slug}`} className="card group block p-4 transition hover:border-line/80 hover:bg-elevated">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge tone="accent">{TYPE_LABELS[o.type] ?? o.type.toLowerCase()}</Badge>
            <StatusBadge status={o.applicationStatus} />
            {days !== null && days >= 0 && days <= 14 && <Badge tone="warning">{days === 0 ? "closes today" : `${days}d left`}</Badge>}
          </div>
          <h3 className="mt-2 truncate text-sm font-medium">{o.title}</h3>
          <p className="text-2xs text-muted">{o.organizer}</p>
        </div>
        <SaveButton itemType="OPPORTUNITY" refId={o.id} initiallySaved={saved} />
      </div>
      <p className="mt-2.5 line-clamp-2 text-sm text-muted">{o.description}</p>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-2xs text-muted/70">
        <span>
          {o.deadline ? `Deadline ${formatDate(o.deadline)}` : "No deadline listed"} · Source: {o.source?.name ?? "—"}
        </span>
        <span className="flex items-center gap-1">
          verified {formatDate(o.lastCheckedAt ?? o.sourceRetrievedAt)} <ExternalLink size={11} />
        </span>
      </div>
    </Link>
  );
}