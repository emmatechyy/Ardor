import { prisma } from "@/lib/prisma";
import { uniqueSlug } from "@/lib/utils";
import { HttpError } from "@/lib/auth/guards";
import { audit } from "@/lib/audit";
import type { z } from "zod";
import type { projectInput } from "@/lib/validation";

type ProjectInput = z.infer<typeof projectInput>;

/** Project service — create, update, membership, visibility. */

export async function createProject(userId: string, organizationId: string, input: ProjectInput) {
  const org = await prisma.organization.findFirst({ where: { id: organizationId, deletedAt: null } });
  if (!org) throw new HttpError(404, "Organization not found.");

  const slug = uniqueSlug(input.name);

  const project = await prisma.project.create({
    data: {
      organizationId,
      name: input.name,
      slug,
      website: input.website || null,
      shortDescription: input.shortDescription,
      description: input.description || null,
      industry: input.industry,
      stage: input.stage,
      technology: input.technology,
      targetAudience: input.targetAudience || null,
      growthObjective: input.growthObjective ?? null,
      location: input.location || null,
      launchStatus: input.launchStatus || null,
      visibility: input.visibility,
      isPublic: input.visibility === "public",
      dataOrigin: "MANUAL",
      freshness: "CURRENT",
      verification: "VERIFIED",
      lastCheckedAt: new Date(),
      members: { create: { userId, role: "OWNER" } },
      categories: {
        create: input.categories.map((category) => ({ category })),
      },
      ecosystems: {
        create: input.ecosystems.length
          ? await Promise.all(
              input.ecosystems.map(async (name) => {
                const existing = await prisma.ecosystem.findFirst({ where: { name: { equals: name, mode: "insensitive" } } });
                const eco = existing ?? (await prisma.ecosystem.create({ data: { name, slug: uniqueSlug(name), kind: "technology" } }));
                return { ecosystemId: eco.id };
              }),
            )
          : [],
      },
    },
    include: { categories: true, ecosystems: { include: { ecosystem: true } }, members: true },
  });

  await audit({ userId, action: "project.create", entityType: "project", entityId: project.id, orgId: organizationId });
  return project;
}

export async function updateProject(userId: string, projectId: string, input: ProjectInput) {
  const existing = await prisma.project.findFirst({ where: { id: projectId, deletedAt: null } });
  if (!existing) throw new HttpError(404, "Project not found.");

  // Replace categories / ecosystems atomically.
  const ecosystemLinks = input.ecosystems.length
    ? await Promise.all(
        input.ecosystems.map(async (name) => {
          const eco =
            (await prisma.ecosystem.findFirst({ where: { name: { equals: name, mode: "insensitive" } } })) ??
            (await prisma.ecosystem.create({ data: { name, slug: uniqueSlug(name), kind: "technology" } }));
          return eco.id;
        }),
      )
    : [];

  const project = await prisma.$transaction(async (tx) => {
    await tx.projectCategory.deleteMany({ where: { projectId } });
    await tx.projectEcosystem.deleteMany({ where: { projectId } });
    return tx.project.update({
      where: { id: projectId },
      data: {
        name: input.name,
        website: input.website || null,
        shortDescription: input.shortDescription,
        description: input.description || null,
        industry: input.industry,
        stage: input.stage,
        technology: input.technology,
        targetAudience: input.targetAudience || null,
        growthObjective: input.growthObjective ?? null,
        location: input.location || null,
        launchStatus: input.launchStatus || null,
        visibility: input.visibility,
        isPublic: input.visibility === "public",
        categories: { create: input.categories.map((category) => ({ category })) },
        ecosystems: { create: ecosystemLinks.map((ecosystemId) => ({ ecosystemId })) },
      },
      include: { categories: true, ecosystems: { include: { ecosystem: true } } },
    });
  });

  await audit({ userId, action: "project.update", entityType: "project", entityId: projectId, orgId: existing.organizationId });
  return project;
}

export async function getProjectForView(projectSlug: string, viewerUserId: string | null) {
  const project = await prisma.project.findFirst({
    where: { slug: projectSlug, deletedAt: null },
    include: {
      organization: { select: { id: true, name: true } },
      categories: true,
      ecosystems: { include: { ecosystem: true } },
      members: { select: { id: true, userId: true, role: true, title: true, user: { select: { name: true } } } },
    },
  });
  if (!project) return null;

  const isMember = viewerUserId
    ? await prisma.projectMember.findFirst({ where: { projectId: project.id, userId: viewerUserId } })
    : null;
  const isOrgMember = viewerUserId
    ? await prisma.organizationMember.findFirst({
        where: { organizationId: project.organizationId, userId: viewerUserId },
      })
    : null;

  const canViewFull = project.visibility === "public" || project.visibility === "org" || Boolean(isMember || isOrgMember);
  if (!canViewFull) return { project: null, canAccess: false as const };

  return { project, canAccess: true as const };
}

export async function listUserProjects(userId: string) {
  const memberships = await prisma.organizationMember.findMany({ where: { userId }, select: { organizationId: true } });
  const orgIds = memberships.map((m) => m.organizationId);
  return prisma.project.findMany({
    where: { organizationId: { in: orgIds }, deletedAt: null },
    select: {
      id: true, slug: true, name: true, shortDescription: true, stage: true,
      industry: true, visibility: true, updatedAt: true, organizationId: true,
    },
    orderBy: { updatedAt: "desc" },
  });
}
