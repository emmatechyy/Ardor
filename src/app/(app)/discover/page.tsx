import { searchProjects, searchOpportunities } from "@/services/discovery";
import { getMatchesForProject } from "@/services/matching";
import { prisma } from "@/lib/prisma";
import { ProjectCard } from "@/components/discovery/project-card";
import { OpportunityCard } from "@/components/discovery/opportunity-card";
import { EmptyState, NoResults } from "@/components/ui/states";
import { Compass } from "lucide-react";
import Link from "next/link";
import { SaveButton } from "@/components/ui/save-button";

export const metadata = { title: "Discover" };

const TABS = [
  { key: "projects", label: "Projects" },
  { key: "opportunities", label: "Opportunities" },
  { key: "ecosystems", label: "Ecosystems" },
  { key: "communities", label: "Communities" },
] as const;

export default async function DiscoverPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; q?: string; industry?: string; stage?: string; type?: string; ecosystem?: string; category?: string }>;
}) {
  const sp = await searchParams;
  const tab = (TABS.find((t) => t.key === sp.tab)?.key ?? "projects") as "projects" | "opportunities" | "ecosystems" | "communities";

  const buildHref = (params: Record<string, string | undefined>) => {
    const usp = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v) usp.set(k, v);
    return `/discover?${usp.toString()}`;
  };

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Discover</h1>
          <p className="mt-1 text-sm text-muted">Find projects, opportunities, ecosystems and communities — every record shows its source.</p>
        </div>
      </div>

      {/* Search + tabs */}
      <form action="/discover" method="get" className="mt-5 flex flex-col gap-3 sm:flex-row">
        <input type="hidden" name="tab" value={tab} />
        <input
          type="search"
          name="q"
          defaultValue={sp.q ?? ""}
          placeholder={`Search ${tab}…`}
          aria-label="Search"
          className="input-base flex-1"
        />
        <button type="submit" className="rounded-md bg-accent px-4 py-2 text-sm font-semibold text-bg hover:opacity-90">
          Search
        </button>
      </form>

      <nav className="mt-4 flex gap-1 overflow-x-auto border-b border-line pb-px" aria-label="Discovery categories">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={buildHref({ tab: t.key, q: sp.q })}
            className={`whitespace-nowrap rounded-t-md px-3 py-2 text-sm transition ${
              tab === t.key ? "border border-b-0 border-line bg-surface text-fg" : "text-muted hover:text-fg"
            }`}
          >
            {t.label}
          </Link>
        ))}
      </nav>

      <div className="mt-6">
        <DiscoverTab tab={tab} sp={sp} />
      </div>
    </div>
  );
}

async function DiscoverTab({ tab, sp }: { tab: string; sp: { q?: string; industry?: string; stage?: string; type?: string; ecosystem?: string; category?: string } }) {
  const { getSession } = await import("@/lib/auth/server");
  const user = await getSession();
  const savedIds = user ? (await prisma.savedItem.findMany({ where: { userId: user.id }, select: { refId: true } })).map((s) => s.refId) : [];
  const isSaved = (id: string) => savedIds.includes(id);

  if (tab === "projects") {
    const { items, total } = await searchProjects({ q: sp.q, industry: sp.industry, stage: sp.stage, ecosystem: sp.ecosystem, category: sp.category });
    if (total === 0) return sp.q || sp.industry ? <NoResults query={sp.q} /> : <EmptyState icon={Compass} title="No public projects yet" description="Projects appear here when teams publish them. You can add yours under My Projects → New project (visibility: public)." />;
    return (
      <div className="grid gap-3 sm:grid-cols-2">
        {items.map((p) => (
          <ProjectCard key={p.id} project={p} saved={isSaved(p.id)} />
        ))}
      </div>
    );
  }

  if (tab === "opportunities") {
    const { items, total } = await searchOpportunities({ q: sp.q, type: sp.type, ecosystem: sp.ecosystem, category: sp.category });
    if (total === 0) return sp.q ? <NoResults query={sp.q} /> : <EmptyState icon={Compass} title="No opportunities in the dataset yet" description="ARDOR lists only verified, sourced opportunities. Add one via Submit an opportunity, or configure an ingestion integration (see Settings)." />;
    return (
      <div className="grid gap-3 sm:grid-cols-2">
        {items.map((o) => (
          <OpportunityCard key={o.id} opportunity={o} saved={isSaved(o.id)} />
        ))}
      </div>
    );
  }

  if (tab === "ecosystems") {
    const ecosystems = await prisma.ecosystem.findMany({
      where: { deletedAt: null },
      include: { _count: { select: { projects: true, opportunities: true, communities: true } } },
      orderBy: { name: "asc" },
    });
    if (ecosystems.length === 0) return <EmptyState icon={Compass} title="No ecosystems yet" />;
    return (
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {ecosystems.map((e) => (
          <Link key={e.id} href={`/discover/ecosystems/${e.slug}`} className="card block p-4 transition hover:bg-elevated">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-sm font-medium">{e.name}</h3>
                <p className="text-2xs text-muted">{e.kind.replace("-", " ")}</p>
              </div>
              <SaveButton itemType="ECOSYSTEM" refId={e.id} initiallySaved={isSaved(e.id)} />
            </div>
            {e.summary && <p className="mt-2 text-sm text-muted">{e.summary}</p>}
            <p className="mt-3 text-2xs text-muted/60">
              {e._count.projects} project{e._count.projects === 1 ? "" : "s"} · {e._count.opportunities} opportunit{e._count.opportunities === 1 ? "y" : "ies"} · {e._count.communities} communit{e._count.communities === 1 ? "y" : "ies"}
            </p>
          </Link>
        ))}
      </div>
    );
  }

  // communities
  const communities = await prisma.community.findMany({
    where: { deletedAt: null },
    include: { _count: { select: { channels: true } }, ecosystems: { include: { ecosystem: true } } },
    orderBy: { name: "asc" },
  });
  if (communities.length === 0) return <EmptyState icon={Compass} title="No communities in the dataset yet" description="Communities require an official link and verification date — submit one via the form or configure ingestion." />;
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {communities.map((c) => (
        <div key={c.id} className="card p-4">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="truncate text-sm font-medium">{c.name}</h3>
              <p className="text-2xs text-muted">{c.platform} · {c.audienceType}</p>
            </div>
            <SaveButton itemType="COMMUNITY" refId={c.id} initiallySaved={isSaved(c.id)} />
          </div>
          {c.summary && <p className="mt-2 line-clamp-2 text-sm text-muted">{c.summary}</p>}
          <div className="mt-3 flex flex-wrap gap-1.5">
            <span className="rounded-full border border-line bg-elevated px-2 py-0.5 text-2xs text-muted">{c.category}</span>
            {c.ecosystems.slice(0, 2).map((e) => (
              <span key={e.ecosystem.slug} className="rounded-full border border-line bg-elevated px-2 py-0.5 text-2xs text-muted">{e.ecosystem.name}</span>
            ))}
          </div>
          <div className="mt-3 flex items-center justify-between text-2xs text-muted/70">
            <span>verified {c.lastCheckedAt ? new Date(c.lastCheckedAt).toLocaleDateString() : "—"}</span>
            {c.joinUrl && (
              <a href={c.joinUrl} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">
                Visit →
              </a>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
