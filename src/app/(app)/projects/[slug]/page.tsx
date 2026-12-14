import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth/server";
import { getMatchesForProject } from "@/services/matching";
import { getProjectIntelligence } from "@/services/intelligence";
import { listCampaigns, campaignProgress } from "@/services/campaign";
import { StatusBadge, Badge } from "@/components/ui/badge";
import { OpportunityCard } from "@/components/discovery/opportunity-card";
import { SaveButton } from "@/components/ui/save-button";
import { timeAgo, formatDate } from "@/lib/utils";

export default async function ProjectWorkspacePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const user = await getSession();
  if (!user) redirect("/login");

  const project = await prisma.project.findFirst({ where: { slug, deletedAt: null }, include: { organization: true, categories: true, ecosystems: { include: { ecosystem: true } } } });
  if (!project) notFound();

  // Access control: org member or project member only.
  const isOrgMember = await prisma.organizationMember.findFirst({ where: { organizationId: project.organizationId, userId: user.id } });
  const isProjectMember = await prisma.projectMember.findFirst({ where: { projectId: project.id, userId: user.id } });
  if (!isOrgMember && !isProjectMember) {
    // Fall back to public view if public.
    if (project.isPublic) redirect(`/discover/projects/${project.slug}`);
    notFound();
  }

  const [matches, intel, campaigns] = await Promise.all([
    getMatchesForProject(project.id),
    getProjectIntelligence(project.id),
    listCampaigns(project.id),
  ]);

  const savedOppIds = (await prisma.savedItem.findMany({ where: { userId: user.id, itemType: "OPPORTUNITY" }, select: { refId: true } })).map((s) => s.refId);

  return (
    <div className="mx-auto max-w-6xl">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          <span aria-hidden className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-line bg-elevated text-lg font-semibold text-muted">
            {project.name.slice(0, 1).toUpperCase()}
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-semibold tracking-tight">{project.name}</h1>
              <Badge tone={project.visibility === "public" ? "accent" : "default"}>{project.visibility}</Badge>
            </div>
            <p className="mt-0.5 text-sm text-muted">{project.shortDescription}</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              <StatusBadge status={project.stage} />
              <Badge>{project.industry}</Badge>
              {project.categories.map((c) => <Badge key={c.id}>{c.category}</Badge>)}
              {project.ecosystems.map((e) => <Badge key={e.ecosystem.id} tone="accent">{e.ecosystem.name}</Badge>)}
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <Link href={`/intelligence?project=${project.id}`} className="rounded-md border border-line px-3 py-1.5 text-xs text-muted hover:bg-elevated hover:text-fg">
            Intelligence →
          </Link>
          <Link href={`/distribution?project=${project.id}`} className="rounded-md border border-line px-3 py-1.5 text-xs text-muted hover:bg-elevated hover:text-fg">
            Distribution →
          </Link>
        </div>
      </div>

      {/* Recommendations */}
      <section className="mt-8">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Recommended opportunities</h2>
          <span className="text-2xs text-muted/60">deterministic matching engine · transparent scores</span>
        </div>
        {matches.length === 0 ? (
          <p className="card mt-3 p-4 text-sm text-muted">
            No opportunities matched yet — scores refresh automatically as sourced opportunities are added to ARDOR.{" "}
            <Link href="/discover?tab=opportunities" className="text-accent hover:underline">Browse all opportunities</Link>.
          </p>
        ) : (
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {matches.slice(0, 6).map((m) => (
              <div key={m.id} className="relative">
                <span className="absolute -top-2 right-3 z-10 rounded-full border border-accent/40 bg-accent/10 px-2 py-0.5 text-2xs font-semibold text-accent">
                  match {m.score}/100
                </span>
                <OpportunityCard opportunity={m.opportunity as never} saved={savedOppIds.includes(m.opportunityId)} />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Two-column: signals + campaigns */}
      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Market signals</h2>
          {intel.signals.length === 0 ? (
            <p className="card mt-3 p-4 text-sm text-muted">No signals yet. Signals appear when deadlines approach, competitors announce, or monitored sources change. Nothing is fabricated.</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {intel.signals.slice(0, 8).map((s) => (
                <li key={s.id} className="card p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium">{s.title}</p>
                    <Badge tone={s.severity === "URGENT" ? "danger" : s.severity === "IMPORTANT" ? "warning" : "default"}>{s.severity.toLowerCase()}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-muted">{s.whatHappened}</p>
                  {s.whyItMatters && <p className="mt-1.5 text-xs text-muted/80 italic">{s.whyItMatters}</p>}
                  <p className="mt-2 text-2xs text-muted/60">{timeAgo(s.occurredAt)}{s.sourceUrl && <> · <a href={s.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">source</a></>}</p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Campaigns</h2>
          {campaigns.length === 0 ? (
            <p className="card mt-3 p-4 text-sm text-muted">No campaigns yet. <Link href={`/distribution?project=${project.id}`} className="text-accent hover:underline">Create your first distribution campaign</Link>.</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {campaigns.map((c) => {
                const progress = campaignProgress(c);
                return (
                  <li key={c.id} className="card p-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-medium">{c.name}</p>
                      <Badge tone={c.status === "ACTIVE" ? "success" : c.status === "COMPLETED" ? "accent" : "default"}>{c.status.toLowerCase()}</Badge>
                    </div>
                    <p className="mt-1 text-xs text-muted">{c.objective}</p>
                    <div className="mt-2.5 flex items-center gap-2">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-line" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
                        <div className="h-full rounded-full bg-accent transition-[width]" style={{ width: `${progress}%` }} />
                      </div>
                      <span className="text-2xs text-muted">{progress}%</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {/* Competitors */}
      <section className="mt-8 mb-8">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Competitor watchlist</h2>
        {intel.competitors.length === 0 ? (
          <p className="card mt-3 p-4 text-sm text-muted">
            Not monitoring anyone yet. Add competitors under <Link href={`/intelligence?project=${project.id}`} className="text-accent hover:underline">Intelligence → Competitor Watch</Link>.
          </p>
        ) : (
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {intel.competitors.map((c) => (
              <div key={c.id} className="card p-4">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium">{c.name}</p>
                  {c.isArdorProject && <Badge tone="accent">on ARDOR</Badge>}
                </div>
                {c.website && <a href={c.website} target="_blank" rel="noopener noreferrer" className="mt-1 block truncate text-xs text-accent hover:underline">{c.website}</a>}
                {c.announcements.length > 0 ? (
                  <ul className="mt-2.5 space-y-1.5">
                    {c.announcements.slice(0, 2).map((a) => (
                      <li key={a.id} className="text-xs text-muted">
                        <span className="text-fg">{a.title}</span>
                        <span className="text-muted/60"> · {formatDate(a.announcedAt)}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-2xs text-muted/60">No recorded announcements.</p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
