import { NextRequest, NextResponse } from "next/server";
import { requireUser, parseBody, handleRouteError, HttpError } from "@/lib/auth/guards";
import { projectInput } from "@/lib/validation";
import { createProject, listUserProjects } from "@/services/project";

export async function GET(req: NextRequest) {
  try {
    const user = await requireUser(req);
    return NextResponse.json({ projects: await listUserProjects(user.id) });
  } catch (e) {
    return handleRouteError(e);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireUser(req);
    const body = await parseBody(req, projectInput.extend({ organizationId: (await import("zod")).z.string().min(1) }));
    const { organizationId, ...input } = body;
    // Verify org membership server-side (never trust client claims).
    const { prisma } = await import("@/lib/prisma");
    const membership = await prisma.organizationMember.findUnique({
      where: { organizationId_userId: { organizationId, userId: user.id } },
    });
    if (!membership) throw new HttpError(403, "You are not a member of this organization.");
    const project = await createProject(user.id, organizationId, input);
    return NextResponse.json({ project }, { status: 201 });
  } catch (e) {
    return handleRouteError(e);
  }
}
