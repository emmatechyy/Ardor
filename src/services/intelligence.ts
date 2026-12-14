import { prisma } from "@/lib/prisma";
import { refreshMatchesForProject } from "@/services/matching";

/**
 * Intelligence service — market signals, competitor watch, insights.
 * Signals are generated from REAL stored events (deadline proximity,
 * stored competitor announcements, opportunity discovery). Nothing is
 * fabricated; when no external integrations are configured, signals come
 * from internal data only and say so.
 */

export async function generateDeadlineSignals(projectId: string): Promise<number> {
  const matches = await prisma.projectMatch.findMany({
    where: { projectId, verdict: { in: ["RECOMMENDED", "SAVED", "APPLIED"] } },
    include: { opportunity: true },
  });
  let created = 0;
  for (const m of matches) {
    const opp = m.opportunity;
    if (!opp.deadline) continue;
    const days = Math.ceil((opp.deadline.getTime() - Date.now()) / 86_400_000);
    const severity = days <= 7 ? "URGENT" : days <= 14 ? "IMPORTANT" : "INFO";
    if (days < 0 || days > 21) continue;
    const exists = await prisma.projectSignal.findFirst({
      where: { projectId, type: "DEADLINE_APPROACHING", title: { contains: opp.title } },
    });
    if (exists) continue;
    await prisma.projectSignal.create({
      data: {
        projectId,
        type: "DEADLINE_APPROACHING",
        severity,
        title: `Deadline approaching: ${opp.title}`,
        whatHappened: `${opp.title} (${opp.organizer}) closes ${days === 0 ? "today" : `in ${days} day${days === 1 ? "" : "s"}`} on ${opp.deadline.toDateString()}.`,
        whyItMatters: `This opportunity matched your project with a score of ${m.score}/100 and you haven't dismissed it.`,
        sourceUrl: opp.sourceUrl,
        occurredAt: new Date(),
      },
    });
    await prisma.notification.create({
      data: {
        userId: (await prisma.projectMember.findFirst({ where: { projectId, role: "OWNER" } }))?.userId ?? "",
        title: `Deadline in ${days}d: ${opp.title}`,
        body: "A matched opportunity is closing soon.",
        url: `/discover/opportunities/${opp.slug}`,
      },
    }).catch(() => undefined);
    created++;
  }
  return created;
}

export async function recordCompetitorAnnouncement(
  projectId: string,
  competitorId: string,
  input: { title: string; summary?: string; url?: string; announcedAt: Date },
) {
  const competitor = await prisma.competitor.findFirst({ where: { id: competitorId, projectId } });
  if (!competitor) throw new Error("Competitor not found for this project.");

  const announcement = await prisma.competitorAnnouncement.create({
    data: {
      competitorId,
      title: input.title,
      summary: input.summary || null,
      url: input.url || null,
      announcedAt: input.announcedAt,
    },
  });

  await prisma.projectSignal.create({
    data: {
      projectId,
      type: "COMPETITOR_ANNOUNCEMENT",
      severity: "IMPORTANT",
      title: `${competitor.name}: ${input.title}`,
      whatHappened: `Competitor ${competitor.name} ${input.summary ? `— ${input.summary}` : `announced: ${input.title}`}`,
      whyItMatters: "You are monitoring this competitor. Review the announcement and assess impact on your positioning.",
      sourceUrl: input.url,
      occurredAt: input.announcedAt,
    },
  });

  return announcement;
}

export async function getProjectIntelligence(projectId: string) {
  // Refresh deadline-derived signals on read (cheap, bounded to matches).
  await generateDeadlineSignals(projectId).catch(() => 0);

  const [signals, insights, competitors, matches] = await Promise.all([
    prisma.projectSignal.findMany({ where: { projectId }, orderBy: { occurredAt: "desc" }, take: 50 }),
    prisma.insight.findMany({ where: { projectId, status: "ACTIVE" }, orderBy: { occurredAt: "desc" }, take: 20 }),
    prisma.competitor.findMany({
      where: { projectId },
      include: { announcements: { orderBy: { announcedAt: "desc" }, take: 10 }, competitorProject: { select: { slug: true, name: true } } },
      orderBy: { createdAt: "asc" },
    }),
    prisma.projectMatch.findMany({
      where: { projectId, verdict: "RECOMMENDED" },
      orderBy: { score: "desc" },
      take: 10,
      include: { opportunity: true },
    }),
  ]);
  return { signals, insights, competitors, matches };
}

/** Intelligence overview for the dashboard: outstanding items needing attention. */
export async function getOutstandingActions(projectId: string) {
  const [unreadSignals, dueActivities, closingOpportunities] = await Promise.all([
    prisma.projectSignal.count({ where: { projectId, readAt: null } }),
    prisma.campaignActivity.count({
      where: {
        status: { in: ["TODO", "IN_PROGRESS"] },
        campaign: { projectId },
        OR: [{ dueDate: { lte: new Date(Date.now() + 3 * 86_400_000) } }, { dueDate: null }],
      },
    }),
    prisma.projectMatch.count({
      where: {
        projectId,
        verdict: "RECOMMENDED",
        opportunity: { deadline: { lte: new Date(Date.now() + 14 * 86_400_000), gte: new Date() } },
      },
    }),
  ]);
  return { unreadSignals, dueActivities, closingOpportunities };
}
