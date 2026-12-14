import { NextRequest, NextResponse } from "next/server";
import { requireProjectAccess, parseBody, handleRouteError } from "@/lib/auth/guards";
import { projectInput } from "@/lib/validation";
import { updateProject } from "@/services/project";

type Params = { params: Promise<{ projectId: string }> };

export async function GET(req: NextRequest, { params }: Params) {
  try {
    const { projectId } = await params;
    const { project } = await requireProjectAccess(req, projectId);
    const { prisma } = await import("@/lib/prisma");
    const full = await prisma.project.findUnique({
      where: { id: projectId },
      include: {
        organization: { select: { id: true, name: true } },
        categories: true,
        ecosystems: { include: { ecosystem: true } },
        members: { select: { id: true, role: true, title: true, user: { select: { id: true, name: true, email: true } } } },
      },
    });
    return NextResponse.json({ project: full });
  } catch (e) {
    return handleRouteError(e);
  }
}

export async function PUT(req: NextRequest, { params }: Params) {
  try {
    const { projectId } = await params;
    const { user, project: _p } = await requireProjectAccess(req, projectId);
    const input = await parseBody(req, projectInput);
    const project = await updateProject(user.id, projectId, input);
    return NextResponse.json({ project });
  } catch (e) {
    return handleRouteError(e);
  }
}

export async function DELETE(req: NextRequest, { params }: Params) {
  try {
    const { projectId } = await params;
    const { user, role } = await requireProjectAccess(req, projectId);
    if (role === "MEMBER") {
      return NextResponse.json({ error: "Only admins or owners can delete a project." }, { status: 403 });
    }
    const { prisma } = await import("@/lib/prisma");
    const { audit } = await import("@/lib/audit");
    await prisma.project.update({ where: { id: projectId }, data: { deletedAt: new Date() } });
    await audit({ userId: user.id, action: "project.delete", entityType: "project", entityId: projectId });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return handleRouteError(e);
  }
}
