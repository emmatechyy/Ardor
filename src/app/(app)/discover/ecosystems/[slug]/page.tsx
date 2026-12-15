import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth/server";
import { SaveButton } from "@/components/ui/save-button";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";
import { ProjectCard } from "@/components/discovery/project-card";
import { OpportunityCard } from "@/components/discovery/opportunity-card";

export default async function EcosystemPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const ecosystem = await prisma.ecosystem.findFirst({
    where: { slug, deletedAt: null },
    include: {
      projects: { include: { project: { include: { categories: true, ecosystems: { include: { ecosystem: true } } } } } },
      opportunities: { include: { opportunity: { include: { source: true, categories: true, ecosystems: { include: { ecosystem: true } } } } } },
      communities: { include: { community: true } },
      updates: {
        where: { deletedAt: null },
        orderBy: [{ publishedAt: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }],
        take: 10,
        include: { source: true },
      },
    },
  });
  if (!ecosystem) notFound();

  const user = await getSession();
  const savedIds = user ? (await prisma.savedItem.findMany({ where: { userId: user.id }, select: { refId: true } })).map((s) => s.refId) : [];

  const publicProjects = ecosystem.projects
    .map((p) => p.project)
    .filter((p) => p.isPublic && p.deletedAt === null);

  return (
    <div className="mx-auto max-w-5xl">
      <Link href="/discover?tab=ecosystems" className="text-sm text-muted hover:text-fg">← Back to ecosystems</Link>

      <div className="card mt-4 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold tracking-tight">{ecosystem.name}</h1>
            <Badge tone="accent" className="mt-1.5">{ecosystem.kind.replace(/-/g, " ")}</Badge>
            {ecosystem.summary && <p className="mt-3 text-sm text-muted">{ecosystem.summary}</p>}
          </div>
          <div className="flex items-center gap-2">
            {ecosystem.website && (
              <a href={ecosystem.website} target="_blank" rel="noopener noreferrer" className="rounded-md border border-line px-3 py-1.5 text-xs text-muted hover:bg-elevated hover:text-fg">
                Website →
              </a>
            )}
            <SaveButton itemType="ECOSYSTEM" refId={ecosystem.id} initiallySaved={savedIds.includes(ecosystem.id)} withLabel />
          </div>
        </div>
      </div>

      <section className="mt-8">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Latest updates</h2>
        {ecosystem.updates.length === 0 ? (
          <p className="card mt-3 p-4 text-sm text-muted">No ingested updates yet.</p>
        ) : (
          <ul className="mt-3 space-y-3">
            {ecosystem.updates.map((u) => (
              <li key={u.id} className="card p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={u.verification} />
                  <span className="text-2xs text-muted">{formatDate(u.publishedAt ?? u.sourceRetrievedAt)} · {u.source.name}</span>
                </div>
                <a href={u.url} target="_blank" rel="noopener noreferrer" className="mt-2 block text-sm font-medium hover:text-accent">{u.title} →</a>
                {u.summary && <p className="mt-1 text-xs text-muted">{u.summary}</p>}
                <p className="mt-2 text-2xs text-muted">Checked {formatDate(u.lastCheckedAt)}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-8">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Projects ({publicProjects.length})</h2>
        {publicProjects.length === 0 ? (
          <p className="card mt-3 p-4 text-sm text-muted">No public projects linked to this ecosystem yet.</p>
        ) : (
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {publicProjects.map((p) => (
              <ProjectCard key={p.id} project={{ ...p, organization: { name: "" } } as never} saved={savedIds.includes(p.id)} />
            ))}
          </div>
        )}
      </section>

      <section className="mt-8">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Opportunities</h2>
        {ecosystem.opportunities.length === 0 ? (
          <p className="card mt-3 p-4 text-sm text-muted">No opportunities tagged for this ecosystem yet.</p>
        ) : (
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {ecosystem.opportunities.map(({ opportunity }) => (
              <OpportunityCard key={opportunity.id} opportunity={opportunity as never} saved={savedIds.includes(opportunity.id)} />
            ))}
          </div>
        )}
      </section>

      <section className="mt-8 mb-8">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Communities</h2>
        {ecosystem.communities.length === 0 ? (
          <p className="card mt-3 p-4 text-sm text-muted">No communities linked yet.</p>
        ) : (
          <ul className="mt-3 grid gap-3 sm:grid-cols-2">
            {ecosystem.communities.map(({ community }) => (
              <li key={community.id} className="card p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-medium">{community.name}</h3>
                    <p className="text-2xs text-muted">{community.platform} · {community.audienceType}</p>
                  </div>
                  <SaveButton itemType="COMMUNITY" refId={community.id} initiallySaved={savedIds.includes(community.id)} />
                </div>
                {community.joinUrl && (
                  <a href={community.joinUrl} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-xs text-accent hover:underline">
                    Visit community →
                  </a>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
