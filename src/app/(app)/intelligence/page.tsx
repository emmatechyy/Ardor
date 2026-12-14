import { redirect } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth/server";
import { ProjectSwitcher } from "@/components/layout/project-switcher";
import { getProjectIntelligence } from "@/services/intelligence";
import { listUserProjects } from "@/services/project";
import { EmptyState } from "@/components/ui/states";
import { Badge } from "@/components/ui/badge";
import { CompetitorManager } from "@/components/intelligence/competitor-manager";
import { timeAgo } from "@/lib/utils";

export const metadata = { title: "Intelligence" };

export default async function IntelligencePage({ searchParams }: { searchParams: Promise<{ project?: string }> }) {
  const user = await getSession();
  if (!user) redirect("/login");
  const sp = await searchParams;

  const projects = await listUserProjects(user.id);
  if (projects.length === 0) {
    return (
      <div className="mx-auto max-w-3xl pt-8">
        <EmptyState
          title="Intelligence needs a project"
          description="Register a project first — ARDOR's matching engine and signals are computed per project profile."
          action={<Link href="/projects" className="rounded-md bg-accent px-4 py-2 text-sm font-semibold text-bg">Go to My Projects</Link>}
        />
      </div>
    );
  }

  const active = projects.find((p) => p.id === sp.project) ?? projects[0]!;
  const intel = await getProjectIntelligence(active.id);

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Intelligence</h1>
          <p className="mt-1 text-sm text-muted">What changed, why it matters, and what to do next — for <span className="text-fg">{active.name}</span>.</p>
        </div>
        {/* Project selector */}
        <ProjectSwitcher projects={projects.map((p) => ({ id: p.id, name: p.name }))} activeId={active.id} />
      </div>

      {/* Tabs: Recommended | Market Signals | Competitor Watch | Insights */}
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {/* Market signals */}
        <section className="card p-5">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Market signals</h2>
          <p className="mt-1 text-2xs text-muted/70">Events from ARDOR data: approaching deadlines, competitor announcements, monitored changes.</p>
          {intel.signals.length === 0 ? (
            <p className="mt-4 text-sm text-muted">No signals yet. Signals accrue as deadlines approach and monitored activity is recorded — nothing is invented.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {intel.signals.slice(0, 10).map((s) => (
                <li key={s.id} className="border-b border-line pb-3 last:border-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium">{s.title}</p>
                    <Badge tone={s.severity === "URGENT" ? "danger" : s.severity === "IMPORTANT" ? "warning" : "default"}>{s.severity.toLowerCase()}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-muted">{s.whatHappened}</p>
                  {s.whyItMatters && <p className="mt-1 text-xs italic text-muted/80">{s.whyItMatters}</p>}
                  <p className="mt-1.5 text-2xs text-muted/60">{timeAgo(s.occurredAt)}</p>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Competitor watch */}
        <section className="card p-5">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Competitor watch</h2>
          <p className="mt-1 text-2xs text-muted/70">Track announcements and public activity. Announcements are recorded manually or via configured integrations — never invented.</p>
          <CompetitorManager projectId={active.id} competitors={intel.competitors} />
        </section>
      </div>

      {/* Insights */}
      <section className="mt-6 card p-5">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Insights</h2>
        <p className="mt-1 text-2xs text-muted/70">Every insight states what happened, why it matters, its source, when, and a recommended next step.</p>
        {intel.insights.length === 0 ? (
          <p className="mt-4 text-sm text-muted">
            No AI-generated insights yet. Ask the assistant to summarize recent activity for this project — insights are generated only from data ARDOR can verify.
          </p>
        ) : (
          <ul className="mt-4 space-y-4">
            {intel.insights.map((i) => (
              <li key={i.id} className="border-b border-line pb-4 last:border-0 last:pb-0">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium">{i.whatHappened}</p>
                  {i.isAiGenerated ? <Badge tone="warning">AI-generated</Badge> : <Badge tone="success">verified</Badge>}
                </div>
                <p className="mt-1 text-xs text-muted"><span className="text-muted/70">Why it matters:</span> {i.whyItMatters}</p>
                <p className="mt-0.5 text-xs text-muted"><span className="text-muted/70">Relevance:</span> {i.relevance}</p>
                <p className="mt-0.5 text-xs text-accent">Next step: {i.nextStep}</p>
                <p className="mt-1 text-2xs text-muted/60">{timeAgo(i.occurredAt)}{i.sourceUrl && <> · <a className="text-accent hover:underline" href={i.sourceUrl} target="_blank" rel="noopener noreferrer">source</a></>}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
