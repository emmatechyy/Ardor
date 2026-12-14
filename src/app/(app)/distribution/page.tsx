import { redirect } from "next/navigation";
import Link from "next/link";
import { getSession } from "@/lib/auth/server";
import { ProjectSwitcher } from "@/components/layout/project-switcher";
import { listUserProjects } from "@/services/project";
import { listCampaigns, campaignProgress } from "@/services/campaign";
import { prisma } from "@/lib/prisma";
import { EmptyState } from "@/components/ui/states";
import { Badge } from "@/components/ui/badge";
import { NewCampaignButton } from "@/components/distribution/new-campaign-button";
import { CampaignBoard } from "@/components/distribution/campaign-board";

export const metadata = { title: "Distribution" };

export default async function DistributionPage({ searchParams }: { searchParams: Promise<{ project?: string }> }) {
  const user = await getSession();
  if (!user) redirect("/login");
  const sp = await searchParams;

  const projects = await listUserProjects(user.id);
  if (projects.length === 0) {
    return (
      <div className="mx-auto max-w-3xl pt-8">
        <EmptyState
          title="Distribution planning needs a project"
          description="Register a project first, then create campaigns to coordinate how you reach your audience."
          action={<Link href="/projects" className="rounded-md bg-accent px-4 py-2 text-sm font-semibold text-bg">Go to My Projects</Link>}
        />
      </div>
    );
  }

  const active = projects.find((p) => p.id === sp.project) ?? projects[0]!;
  const campaigns = await listCampaigns(active.id);
  const members = await prisma.projectMember.findMany({ where: { projectId: active.id }, select: { userId: true, user: { select: { name: true } } } });

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Distribution</h1>
          <p className="mt-1 text-sm text-muted">Plan and coordinate how <span className="text-fg">{active.name}</span> reaches its audience. ARDOR organizes legitimate outreach — it never sends messages automatically.</p>
        </div>
        <div className="flex items-center gap-2">
          <ProjectSwitcher projects={projects.map((p) => ({ id: p.id, name: p.name }))} activeId={active.id} />
          <NewCampaignButton projectId={active.id} />
        </div>
      </div>

      {campaigns.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            title="No campaigns yet"
            description="A campaign groups your outreach: objective, audience, channels, activities and outcomes."
            action={<NewCampaignButton projectId={active.id} />}
          />
        </div>
      ) : (
        <div className="mt-6 space-y-5">
          {campaigns.map((c) => (
            <div key={c.id} className="card p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-semibold">{c.name}</h2>
                    <Badge tone={c.status === "ACTIVE" ? "success" : c.status === "COMPLETED" ? "accent" : c.status === "PAUSED" ? "warning" : "default"}>{c.status.toLowerCase()}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-muted">{c.objective} · audience: {c.targetAudience}</p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-2" style={{ minWidth: 120 }}>
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-line" role="progressbar" aria-valuenow={campaignProgress(c)} aria-valuemin={0} aria-valuemax={100}>
                      <div className="h-full rounded-full bg-accent" style={{ width: `${campaignProgress(c)}%` }} />
                    </div>
                    <span className="text-2xs text-muted">{campaignProgress(c)}%</span>
                  </div>
                </div>
              </div>
              <CampaignBoard
                projectId={active.id}
                campaignId={c.id}
                status={c.status}
                activities={c.activities.map((a) => ({ ...a, dueDate: a.dueDate?.toISOString() ?? null }))}
                members={members.map((m) => ({ id: m.userId, name: m.user.name }))}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
