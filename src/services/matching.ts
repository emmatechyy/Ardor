import { prisma } from "@/lib/prisma";
import { scoreMatch, type ProjectProfile, type OpportunityProfile } from "@/lib/matching/engine";
import type { Project, Opportunity } from "@prisma/client";

/**
 * Matching service — computes and persists ProjectMatch rows using the
 * deterministic engine. Refreshes recommendations for one project.
 */

export async function computeProjectProfile(projectId: string): Promise<ProjectProfile | null> {
  const p = await prisma.project.findUnique({
    where: { id: projectId },
    include: { categories: true, ecosystems: { include: { ecosystem: true } } },
  });
  if (!p) return null;
  return {
    name: p.name,
    industry: p.industry,
    stage: p.stage,
    technology: p.technology,
    categories: p.categories.map((c) => c.category),
    ecosystems: p.ecosystems.map((e) => e.ecosystem.name),
    growthObjective: p.growthObjective,
    location: p.location,
  };
}

function toOppProfile(o: Opportunity, categories: string[], ecosystems: string[]): OpportunityProfile {
  // Audience tags are derived from opportunity type — deterministic mapping.
  const audienceTags: string[] = [];
  if (o.type === "HACKATHON" || o.type === "DEVELOPER_PROGRAM") audienceTags.push("developers");
  if (o.type === "EVENT") audienceTags.push("general");
  // minStage heuristic: accelerators/incubators typically want traction; grants accept early-stage.
  let minStage: OpportunityProfile["minStage"] = null;
  if (o.type === "ACCELERATOR" || o.type === "FUNDING_PROGRAM") minStage = "EARLY_STAGE";
  return {
    title: o.title,
    type: o.type,
    eligibility: o.eligibility,
    industries: o.industries,
    technologies: o.technologies,
    categories,
    ecosystems,
    deadline: o.deadline,
    applicationStatus: o.applicationStatus,
    minStage,
    audienceTags,
    locations: [],
  };
}

export interface ScoredOpportunity {
  opportunityId: string;
  score: number;
  reasons: { factor: string; weight: number; detail: string }[];
}

/** Score every open opportunity against a project and persist matches. */
export async function refreshMatchesForProject(projectId: string): Promise<ScoredOpportunity[]> {
  const profile = await computeProjectProfile(projectId);
  if (!profile) throw new Error("Project not found");

  const opportunities = await prisma.opportunity.findMany({
    where: { deletedAt: null },
    include: {
      categories: true,
      ecosystems: { include: { ecosystem: true } },
    },
  });

  const scored = opportunities
    .map((o) => {
      const result = scoreMatch(profile, toOppProfile(o, o.categories.map((c) => c.category), o.ecosystems.map((e) => e.ecosystem.name)));
      return { opportunityId: o.id, ...result };
    })
    .sort((a, b) => b.score - a.score);

  // Persist (upsert) matches ≥ threshold 40.
  for (const s of scored) {
    await prisma.projectMatch.upsert({
      where: { projectId_opportunityId: { projectId, opportunityId: s.opportunityId } },
      create: { projectId, opportunityId: s.opportunityId, score: s.score, reasons: s.reasons as never },
      update: { score: s.score, reasons: s.reasons as never },
    });
  }

  return scored;
}

/** Read persisted matches with opportunity data, honoring verdicts. */
export async function getMatchesForProject(projectId: string, opts: { includeDismissed?: boolean } = {}) {
  const matches = await prisma.projectMatch.findMany({
    where: {
      projectId,
      ...(opts.includeDismissed ? {} : { verdict: "RECOMMENDED" }),
    },
    include: { opportunity: { include: { source: true, categories: true, ecosystems: { include: { ecosystem: true } } } } },
    orderBy: { score: "desc" },
    take: 50,
  });
  return matches.filter((m) => m.opportunity.deletedAt === null && m.score >= 40);
}

/** Similar projects: category + industry + ecosystem overlap (deterministic). */
export async function findSimilarProjects(projectId: string, limit = 5) {
  const me = await prisma.project.findUnique({
    where: { id: projectId },
    include: { categories: true, ecosystems: true },
  });
  if (!me) return [];
  const myCats = me.categories.map((c) => c.category);
  const myEcos = me.ecosystems.map((e) => e.ecosystemId);

  const candidates = await prisma.project.findMany({
    where: {
      id: { not: projectId },
      deletedAt: null,
      visibility: { in: ["public", "org"] },
    },
    select: { id: true, name: true, slug: true, shortDescription: true, industry: true, stage: true, categories: true, ecosystems: true, updatedAt: true },
    take: 200,
  });

  return candidates
    .map((c) => {
      let score = 0;
      const catOverlap = c.categories.filter((cc) => myCats.some((m) => m.toLowerCase() === cc.category.toLowerCase())).length;
      const ecoOverlap = c.ecosystems.filter((ce) => myEcos.includes(ce.ecosystemId)).length;
      if (c.industry === me.industry) score += 3;
      score += catOverlap * 2 + ecoOverlap;
      return { project: c, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

/** Dismiss / restore a match — user feedback loop. */
export async function setMatchVerdict(projectId: string, opportunityId: string, userId: string, verdict: "RECOMMENDED" | "DISMISSED" | "APPLIED" | "SAVED", feedback?: string) {
  return prisma.projectMatch.update({
    where: { projectId_opportunityId: { projectId, opportunityId } },
    data: { verdict, dismissedAt: verdict === "DISMISSED" ? new Date() : null, feedback: feedback || null },
  });
}
