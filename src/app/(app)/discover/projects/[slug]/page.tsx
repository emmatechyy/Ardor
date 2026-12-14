import { notFound } from "next/navigation";
import Link from "next/link";
import { ExternalLink, Globe, Github, Twitter } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth/server";
import { StatusBadge, Badge } from "@/components/ui/badge";
import { SaveButton } from "@/components/ui/save-button";
import { formatDate, timeAgo } from "@/lib/utils";
import { scoreMatch, type ProjectProfile, type OpportunityProfile } from "@/lib/matching/engine";
import { OpportunityCard } from "@/components/discovery/opportunity-card";

export default async function PublicProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const project = await prisma.project.findFirst({
    where: { slug, deletedAt: null, isPublic: true },
    include: {
      organization: { select: { name: true } },
      categories: true,
      ecosystems: { include: { ecosystem: true } },
      members: { select: { title: true, user: { select: { name: true } } } },
    },
  });
  if (!project) notFound();

  const user = await getSession();
  const savedIds = user ? (await prisma.savedItem.findMany({ where: { userId: user.id, itemType: "OPPORTUNITY" }, select: { refId: true } })).map((s) => s.refId) : [];

  // Related opportunities via the deterministic engine (read-only, computed on view).
  const profile: ProjectProfile = {
    name: project.name,
    industry: project.industry,
    stage: project.stage,
    technology: project.technology,
    categories: project.categories.map((c) => c.category),
    ecosystems: project.ecosystems.map((e) => e.ecosystem.name),
    growthObjective: project.growthObjective,
    location: project.location,
  };
  const allOpps = await prisma.opportunity.findMany({
    where: { deletedAt: null },
    include: { categories: true, ecosystems: { include: { ecosystem: true } }, source: true },
  });
  const scored = allOpps
    .map((o) => {
      const oppProfile: OpportunityProfile = {
        title: o.title, type: o.type, eligibility: o.eligibility, industries: o.industries,
        technologies: o.technologies, categories: o.categories.map((c) => c.category),
        ecosystems: o.ecosystems.map((e) => e.ecosystem.name), deadline: o.deadline,
        applicationStatus: o.applicationStatus,
        minStage: o.type === "ACCELERATOR" || o.type === "FUNDING_PROGRAM" ? "EARLY_STAGE" : null,
        audienceTags: o.type === "HACKATHON" || o.type === "DEVELOPER_PROGRAM" ? ["developers"] : [],
        locations: [],
      };
      return { opportunity: o, score: scoreMatch(profile, oppProfile) };
    })
    .filter((x) => x.score.score >= 40)
    .sort((a, b) => b.score.score - a.score.score)
    .slice(0, 6);

  const similar = await (await import("@/services/matching")).findSimilarProjects(project.id, 4);

  return (
    <div className="mx-auto max-w-4xl">
      <Link href="/discover?tab=projects" className="text-sm text-muted hover:text-fg">← Back to projects</Link>

      <div className="card mt-4 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <span aria-hidden className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg border border-line bg-elevated text-xl font-semibold text-muted">
              {project.name.slice(0, 1).toUpperCase()}
            </span>
            <div>
              <h1 className="text-xl font-semibold tracking-tight">{project.name}</h1>
              <p className="mt-0.5 text-sm text-muted">{project.shortDescription}</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <StatusBadge status={project.stage} />
                <Badge>{project.industry}</Badge>
                {project.categories.map((c) => <Badge key={c.id}>{c.category}</Badge>)}
                {project.ecosystems.map((e) => <Badge key={e.ecosystem.id} tone="accent">{e.ecosystem.name}</Badge>)}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {project.website && (
              <a href={project.website} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-md border border-line px-3 py-1.5 text-xs text-muted hover:bg-elevated hover:text-fg">
                <Globe size={13} /> Website
              </a>
            )}
            <SaveButton itemType="PROJECT" refId={project.id} initiallySaved={user ? savedIds.includes(project.id) : false} withLabel />
          </div>
        </div>

        {project.description && <p className="mt-5 whitespace-pre-wrap text-sm leading-relaxed text-muted">{project.description}</p>}

        <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-line pt-5 text-sm sm:grid-cols-4">
          <div><dt className="text-2xs uppercase tracking-wide text-muted">Stage</dt><dd className="mt-1">{project.stage.replace("_", " ").toLowerCase()}</dd></div>
          <div><dt className="text-2xs uppercase tracking-wide text-muted">Launch status</dt><dd className="mt-1">{project.launchStatus ?? "—"}</dd></div>
          <div><dt className="text-2xs uppercase tracking-wide text-muted">Technology</dt><dd className="mt-1">{project.technology.join(", ") || "—"}</dd></div>
          <div><dt className="text-2xs uppercase tracking-wide text-muted">Location</dt><dd className="mt-1">{project.location ?? "—"}</dd></div>
        </dl>
        <p className="mt-4 text-2xs text-muted/60">
          Listed by {project.organization.name} · last updated {timeAgo(project.updatedAt)}
          {project.dataOrigin === "SEED" && " · development seed data"}
        </p>
      </div>

      {/* Related opportunities */}
      <section className="mt-8">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Related opportunities</h2>
        <p className="mt-1 text-xs text-muted/70">Computed live by ARDOR&apos;s deterministic matching engine from this project&apos;s public profile.</p>
        {scored.length === 0 ? (
          <p className="card mt-3 p-4 text-sm text-muted">No opportunities currently clear the relevance threshold for this profile. ARDOR does not pad lists with irrelevant results.</p>
        ) : (
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {scored.map(({ opportunity, score }) => (
              <div key={opportunity.id} className="relative">
                <span className="absolute -top-2 right-3 z-10 rounded-full border border-accent/40 bg-accent/10 px-2 py-0.5 text-2xs font-semibold text-accent" title={score.reasons.map((r) => `${r.factor}: +${r.weight}`).join("\n")}>
                  match {score.score}/100
                </span>
                <OpportunityCard opportunity={opportunity as never} saved={savedIds.includes(opportunity.id)} />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Similar projects */}
      {similar.length > 0 && (
        <section className="mt-8 mb-8">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Similar projects</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {similar.map(({ project: p, score: similarity }) => (
              <Link key={p.id} href={`/discover/projects/${p.slug}`} className="card block p-4 transition hover:bg-elevated">
                <h3 className="text-sm font-medium">{p.name}</h3>
                <p className="mt-1 line-clamp-2 text-xs text-muted">{p.shortDescription}</p>
                <p className="mt-2 text-2xs text-muted/60">similarity {similarity > 4 ? "high" : similarity > 1 ? "medium" : "low"} · {p.industry}</p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
