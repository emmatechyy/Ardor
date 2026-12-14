import { NextRequest, NextResponse } from "next/server";
import { requireProjectAccess, handleRouteError, parseBody, HttpError } from "@/lib/auth/guards";
import { recordCompetitorAnnouncement } from "@/services/intelligence";
import { announcementInput } from "@/lib/validation";
import { prisma } from "@/lib/prisma";

type Params = { params: Promise<{ projectId: string; competitorId: string }> };

/** POST: record a competitor announcement (with source). */
export async function POST(req: NextRequest, { params }: Params) {
  try {
    const { projectId, competitorId } = await params;
    const { user } = await requireProjectAccess(req, projectId);
    const input = await parseBody(req, announcementInput);
    const announcement = await recordCompetitorAnnouncement(projectId, competitorId, {
      title: input.title,
      summary: input.summary || undefined,
      url: input.url || undefined,
      announcedAt: new Date(input.announcedAt),
    });
    const { audit } = await import("@/lib/audit");
    await audit({ userId: user.id, action: "competitor.announcement.add", entityType: "competitor", entityId: competitorId });
    return NextResponse.json({ announcement }, { status: 201 });
  } catch (e) {
    return handleRouteError(e);
  }
}

/** DELETE: remove a competitor from the watchlist. */
export async function DELETE(req: NextRequest, { params }: Params) {
  try {
    const { projectId, competitorId } = await params;
    const { user } = await requireProjectAccess(req, projectId);
    await prisma.competitor.deleteMany({ where: { id: competitorId, projectId } });
    const { audit } = await import("@/lib/audit");
    await audit({ userId: user.id, action: "competitor.remove", entityType: "competitor", entityId: competitorId });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return handleRouteError(e);
  }
}
