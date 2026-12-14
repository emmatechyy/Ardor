import { notFound } from "next/navigation";
import Link from "next/link";
import { ExternalLink, ShieldCheck, Clock } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth/server";
import { StatusBadge, Badge } from "@/components/ui/badge";
import { SaveButton } from "@/components/ui/save-button";
import { formatDate, daysUntil } from "@/lib/utils";

export default async function OpportunityDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const o = await prisma.opportunity.findFirst({
    where: { slug, deletedAt: null },
    include: {
      source: true,
      categories: true,
      ecosystems: { include: { ecosystem: true } },
    },
  });
  if (!o) notFound();

  const user = await getSession();
  const saved = user
    ? Boolean(await prisma.savedItem.findUnique({ where: { userId_itemType_refId: { userId: user.id, itemType: "OPPORTUNITY", refId: o.id } } }))
    : false;

  const days = daysUntil(o.deadline);

  return (
    <div className="mx-auto max-w-4xl">
      <Link href="/discover?tab=opportunities" className="text-sm text-muted hover:text-fg">← Back to opportunities</Link>

      <div className="card mt-4 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge tone="accent">{o.type.replace(/_/g, " ").toLowerCase()}</Badge>
              <StatusBadge status={o.applicationStatus} />
              {days !== null && days >= 0 && days <= 14 && <Badge tone="warning">{days === 0 ? "closes today" : `${days} days left`}</Badge>}
              {o.dataOrigin === "SEED" && <Badge className="border-dashed">development seed data</Badge>}
            </div>
            <h1 className="mt-2 text-xl font-semibold tracking-tight">{o.title}</h1>
            <p className="mt-0.5 text-sm text-muted">Organized by {o.organizer}</p>
          </div>
          <div className="flex items-center gap-2">
            {o.applyUrl && (
              <a href={o.applyUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-xs font-semibold text-bg hover:opacity-90">
                Apply on official site <ExternalLink size={12} />
              </a>
            )}
            <SaveButton itemType="OPPORTUNITY" refId={o.id} initiallySaved={saved} withLabel />
          </div>
        </div>

        <p className="mt-5 whitespace-pre-wrap text-sm leading-relaxed text-muted">{o.description}</p>

        <div className="mt-6 grid gap-4 border-t border-line pt-5 sm:grid-cols-2">
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wide text-muted">Deadline</h2>
            <p className="mt-1 text-sm">{o.deadline ? formatDate(o.deadline) : "No deadline listed — check the official source"}</p>
          </div>
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wide text-muted">Eligibility</h2>
            <p className="mt-1 text-sm">{o.eligibility ?? "Not specified by the organizer — verify on the official page"}</p>
          </div>
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wide text-muted">Relevant industries</h2>
            <p className="mt-1 text-sm">{o.industries.join(", ") || "—"}</p>
          </div>
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wide text-muted">Ecosystems</h2>
            <p className="mt-1 text-sm">{o.ecosystems.map((e) => e.ecosystem.name).join(", ") || "—"}</p>
          </div>
        </div>

        <div className="mt-6 rounded-lg border border-line bg-elevated p-4">
          <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
            <ShieldCheck size={13} className="text-success" /> Source & verification
          </h2>
          <dl className="mt-2 space-y-1.5 text-sm">
            <div className="flex gap-2"><dt className="w-36 shrink-0 text-muted">Source</dt><dd>{o.source?.name}</dd></div>
            <div className="flex gap-2"><dt className="w-36 shrink-0 text-muted">Official URL</dt><dd><a href={o.sourceUrl} target="_blank" rel="noopener noreferrer" className="break-all text-accent hover:underline">{o.sourceUrl}</a></dd></div>
            <div className="flex gap-2"><dt className="w-36 shrink-0 text-muted">Retrieved</dt><dd>{formatDate(o.sourceRetrievedAt)}</dd></div>
            <div className="flex gap-2"><dt className="w-36 shrink-0 text-muted">Last checked</dt><dd className="flex items-center gap-1"><Clock size={12} className="text-muted" />{o.lastCheckedAt ? formatDate(o.lastCheckedAt) : "not yet re-checked"}</dd></div>
            <div className="flex gap-2"><dt className="w-36 shrink-0 text-muted">Status</dt><dd><StatusBadge status={o.freshness} /></dd></div>
            <div className="flex gap-2"><dt className="w-36 shrink-0 text-muted">Verification</dt><dd><StatusBadge status={o.verification} /></dd></div>
          </dl>
          <p className="mt-3 text-2xs text-muted/70">
            Details can change — always confirm on the official source page before applying. ARDOR never invents deadlines or eligibility.
          </p>
        </div>
      </div>
    </div>
  );
}
