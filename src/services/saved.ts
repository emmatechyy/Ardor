import { prisma } from "@/lib/prisma";
import { HttpError } from "@/lib/auth/guards";

/** Saved items service (bookmarking with polymorphic refs). */

export async function saveItem(userId: string, itemType: string, refId: string, note?: string) {
  // Validate target exists before saving.
  switch (itemType) {
    case "PROJECT": {
      const exists = await prisma.project.findFirst({ where: { id: refId, deletedAt: null } });
      if (!exists) throw new HttpError(404, "Project not found.");
      break;
    }
    case "OPPORTUNITY": {
      const exists = await prisma.opportunity.findFirst({ where: { id: refId, deletedAt: null } });
      if (!exists) throw new HttpError(404, "Opportunity not found.");
      break;
    }
    case "COMMUNITY": {
      const exists = await prisma.community.findFirst({ where: { id: refId, deletedAt: null } });
      if (!exists) throw new HttpError(404, "Community not found.");
      break;
    }
    case "ECOSYSTEM": {
      const exists = await prisma.ecosystem.findFirst({ where: { id: refId, deletedAt: null } });
      if (!exists) throw new HttpError(404, "Ecosystem not found.");
      break;
    }
    case "INSIGHT": {
      const exists = await prisma.insight.findFirst({ where: { id: refId } });
      if (!exists) throw new HttpError(404, "Insight not found.");
      break;
    }
    default:
      throw new HttpError(400, "Invalid item type.");
  }

  return prisma.savedItem.upsert({
    where: { userId_itemType_refId: { userId, itemType: itemType as never, refId } },
    create: { userId, itemType: itemType as never, refId, note: note || null },
    update: { note: note || undefined },
  });
}

export async function unsaveItem(userId: string, itemType: string, refId: string) {
  await prisma.savedItem.deleteMany({ where: { userId, itemType: itemType as never, refId } });
}

export async function isSaved(userId: string, itemType: string, refId: string): Promise<boolean> {
  const found = await prisma.savedItem.findUnique({
    where: { userId_itemType_refId: { userId, itemType: itemType as never, refId } },
  });
  return Boolean(found);
}

export async function listSaved(userId: string) {
  const items = await prisma.savedItem.findMany({ where: { userId }, orderBy: { createdAt: "desc" } });

  // Batch-resolve polymorphic refs per type.
  const byType: Record<string, string[]> = {};
  for (const it of items) {
    (byType[it.itemType] ??= []).push(it.refId);
  }

  const [projects, opportunities, communities, ecosystems, insights] = await Promise.all([
    byType.PROJECT ? prisma.project.findMany({ where: { id: { in: byType.PROJECT }, deletedAt: null }, select: { id: true, name: true, slug: true, shortDescription: true, stage: true } }) : [],
    byType.OPPORTUNITY ? prisma.opportunity.findMany({ where: { id: { in: byType.OPPORTUNITY }, deletedAt: null }, select: { id: true, title: true, slug: true, description: true, deadline: true, type: true } }) : [],
    byType.COMMUNITY ? prisma.community.findMany({ where: { id: { in: byType.COMMUNITY }, deletedAt: null }, select: { id: true, name: true, slug: true, platform: true, category: true, joinUrl: true } }) : [],
    byType.ECOSYSTEM ? prisma.ecosystem.findMany({ where: { id: { in: byType.ECOSYSTEM }, deletedAt: null }, select: { id: true, name: true, slug: true, kind: true } }) : [],
    byType.INSIGHT ? prisma.insight.findMany({ where: { id: { in: byType.INSIGHT } }, select: { id: true, whatHappened: true, projectId: true, occurredAt: true } }) : [],
  ]);

  const resolve = <T extends { id: string }>(list: T[], id: string): T | undefined =>
    list.find((x) => x.id === id);

  return items.map((it) => {
    let title = "Deleted or unavailable";
    let subtitle: string | undefined;
    let href = "#";
    if (it.itemType === "PROJECT") {
      const p = resolve(projects, it.refId);
      if (p) { title = p.name; subtitle = p.shortDescription; href = `/projects/${p.slug}`; }
    } else if (it.itemType === "OPPORTUNITY") {
      const o = resolve(opportunities, it.refId);
      if (o) { title = o.title; subtitle = o.description.slice(0, 140); href = `/discover/opportunities/${o.slug}`; }
    } else if (it.itemType === "COMMUNITY") {
      const c = resolve(communities, it.refId);
      if (c) { title = c.name; subtitle = `${c.platform} · ${c.category}`; href = `/discover/communities/${c.slug}`; }
    } else if (it.itemType === "ECOSYSTEM") {
      const e = resolve(ecosystems, it.refId);
      if (e) { title = e.name; subtitle = e.kind; href = `/discover/ecosystems/${e.slug}`; }
    } else if (it.itemType === "INSIGHT") {
      const i = resolve(insights, it.refId);
      if (i) { title = i.whatHappened; subtitle = "Insight"; href = `#`; }
    }
    return { ...it, title, subtitle, href };
  });
}
