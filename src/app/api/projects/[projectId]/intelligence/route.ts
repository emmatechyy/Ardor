import { NextRequest, NextResponse } from "next/server";
import { requireProjectAccess, handleRouteError, parseBody } from "@/lib/auth/guards";
import { getProjectIntelligence } from "@/services/intelligence";
import { prisma } from "@/lib/prisma";
import { competitorInput, announcementInput } from "@/lib/validation";

type Params = { params: Promise<{ projectId: string }> };

/** GET: full intelligence bundle (signals, insights, competitors, top matches). */
export async function GET(req: NextRequest, { params }: Params) {
  try {
    const { projectId } = await params;
    await requireProjectAccess(req, projectId);
    const data = await getProjectIntelligence(projectId);
    return NextResponse.json(data);
  } catch (e) {
    return handleRouteError(e);
  }
}

/** POST: add a competitor to the watchlist. */
export async function POST(req: NextRequest, { params }: Params) {
  try {
    const { projectId } = await params;
    const { user } = await requireProjectAccess(req, projectId);
    const body = await parseBody(req, competitorInput.omit({ projectId: true }));

    // If the competitor name matches a public ARDOR project, link it.
    const linked = await prisma.project.findFirst({
      where: { name: { equals: body.name, mode: "insensitive" }, deletedAt: null, isPublic: true },
    });

    const competitor = await prisma.competitor.upsert({
      where: { projectId_name: { projectId, name: body.name } },
      create: {
        projectId,
        name: body.name,
        website: body.website || null,
        notes: body.notes || null,
        competitorProjectId: linked?.id ?? null,
        isArdorProject: Boolean(linked),
      },
      update: { website: body.website || null, notes: body.notes || null },
    });
    const { audit } = await import("@/lib/audit");
    await audit({ userId: user.id, action: "competitor.add", entityType: "project", entityId: projectId, metadata: { name: body.name } });
    return NextResponse.json({ competitor }, { status: 201 });
  } catch (e) {
    return handleRouteError(e);
  }
}
