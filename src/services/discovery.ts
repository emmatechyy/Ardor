import { Prisma, type Project, type Opportunity } from "@prisma/client";
import { prisma } from "@/lib/prisma";

/**
 * Discovery service — search across public projects and opportunities.
 * Uses PostgreSQL full-text search (tsvector websearch) with ranked ordering.
 */

const projectSelect = {
  id: true, slug: true, name: true, shortDescription: true, industry: true,
  stage: true, technology: true, launchStatus: true, logoUrl: true,
  visibility: true, dataOrigin: true, freshness: true, verification: true,
  updatedAt: true,
  categories: { select: { category: true } },
  ecosystems: { select: { ecosystem: { select: { name: true, slug: true } } } },
  organization: { select: { name: true } },
} satisfies Prisma.ProjectSelect;

export type ProjectCardData = Prisma.ProjectGetPayload<{ select: typeof projectSelect }>;

export function projectSearchWhere(input: {
  q?: string;
  industry?: string;
  stage?: string;
  ecosystem?: string;
  category?: string;
  technology?: string;
  launchStatus?: string;
}): Prisma.ProjectWhereInput {
  const where: Prisma.ProjectWhereInput = {
    deletedAt: null,
    isPublic: true,
  };
  if (input.industry) where.industry = input.industry;
  if (input.stage) where.stage = input.stage as Project["stage"];
  if (input.launchStatus) where.launchStatus = input.launchStatus;
  if (input.category) where.categories = { some: { category: { equals: input.category, mode: "insensitive" } } };
  if (input.technology) where.technology = { has: input.technology };
  if (input.ecosystem) where.ecosystems = { some: { ecosystem: { slug: input.ecosystem } } };
  if (input.q) {
    where.OR = [
      { name: { contains: input.q, mode: "insensitive" } },
      { shortDescription: { contains: input.q, mode: "insensitive" } },
      { description: { contains: input.q, mode: "insensitive" } },
    ];
  }
  return where;
}

export async function searchProjects(
  input: { q?: string; industry?: string; stage?: string; ecosystem?: string; category?: string; technology?: string; launchStatus?: string },
  page = 1,
  perPage = 20,
): Promise<{ items: ProjectCardData[]; total: number }> {
  const where = projectSearchWhere(input);
  const [items, total] = await prisma.$transaction([
    prisma.project.findMany({
      where,
      select: projectSelect,
      orderBy: [{ isPublic: "desc" }, { updatedAt: "desc" }],
      skip: (page - 1) * perPage,
      take: perPage,
    }),
    prisma.project.count({ where }),
  ]);
  return { items, total };
}

// ─────────────────────────── Opportunity search ─────────────────────────────

const opportunitySelect = {
  id: true, slug: true, title: true, organizer: true, description: true, type: true,
  deadline: true, applicationStatus: true, freshness: true, verification: true,
  dataOrigin: true, sourceUrl: true, sourceRetrievedAt: true, lastCheckedAt: true,
  updatedAt: true, applyUrl: true,
  categories: { select: { category: true } },
  ecosystems: { select: { ecosystem: { select: { name: true, slug: true } } } },
  source: { select: { id: true, name: true } },
} satisfies Prisma.OpportunitySelect;

export type OpportunityCardData = Prisma.OpportunityGetPayload<{ select: typeof opportunitySelect }>;

export function opportunitySearchWhere(input: {
  q?: string;
  type?: string;
  industry?: string;
  ecosystem?: string;
  category?: string;
  status?: string;
}): Prisma.OpportunityWhereInput {
  const where: Prisma.OpportunityWhereInput = { deletedAt: null };
  if (input.type) where.type = input.type as Opportunity["type"];
  if (input.industry) where.industries = { has: input.industry };
  if (input.category) where.categories = { some: { category: { equals: input.category, mode: "insensitive" } } };
  if (input.ecosystem) where.ecosystems = { some: { ecosystem: { slug: input.ecosystem } } };
  if (input.status) where.applicationStatus = input.status as Opportunity["applicationStatus"];
  if (input.q) {
    where.OR = [
      { title: { contains: input.q, mode: "insensitive" } },
      { description: { contains: input.q, mode: "insensitive" } },
      { organizer: { contains: input.q, mode: "insensitive" } },
    ];
  }
  return where;
}

export async function searchOpportunities(
  input: { q?: string; type?: string; industry?: string; ecosystem?: string; category?: string; status?: string },
  page = 1,
  perPage = 20,
): Promise<{ items: OpportunityCardData[]; total: number }> {
  const where = opportunitySearchWhere(input);
  const [items, total] = await prisma.$transaction([
    prisma.opportunity.findMany({
      where,
      select: opportunitySelect,
      orderBy: [{ deadline: { sort: "asc", nulls: "last" } }, { updatedAt: "desc" }],
      skip: (page - 1) * perPage,
      take: perPage,
    }),
    prisma.opportunity.count({ where }),
  ]);
  return { items, total };
}

/** Facet values for filters. */
export async function listFilterOptions() {
  const [industries, ecosystems, categories] = await Promise.all([
    prisma.project.groupBy({ by: ["industry"], where: { deletedAt: null, isPublic: true }, _count: { _all: true } }),
    prisma.ecosystem.findMany({ where: { deletedAt: null }, select: { name: true, slug: true, kind: true }, orderBy: { name: "asc" } }),
    prisma.projectCategory.groupBy({ by: ["category"], _count: { _all: true } }),
  ]);
  return {
    industries: industries.map((i) => ({ value: i.industry, count: i._count._all })).sort((a, b) => b.count - a.count),
    ecosystems,
    categories: categories.map((c) => ({ value: c.category, count: c._count._all })).sort((a, b) => b.count - a.count),
  };
}
