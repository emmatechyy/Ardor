import { NextRequest, NextResponse } from "next/server";
import { requireUser, handleRouteError, parseBody } from "@/lib/auth/guards";
import { aiQuerySchema } from "@/lib/validation";
import { answerAiQuery } from "@/services/ai";
import { rateLimit } from "@/lib/rate-limit";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const user = await requireUser(req);
    const limited = rateLimit(`ai:${user.id}`, 20, 60_000);
    if (limited !== null) return NextResponse.json({ error: `Rate limited. Try again in ${limited}s.` }, { status: 429 });
    const input = await parseBody(req, aiQuerySchema);

    // Verify project access when a projectId is given (never trust client).
    let projectId = input.projectId ?? null;
    if (projectId) {
      const membership =
        (await prisma.organizationMember.findMany({
          where: { userId: user.id },
          select: { organizationId: true },
        }));
      const orgIds = membership.map((m) => m.organizationId);
      const accessible = await prisma.project.findFirst({ where: { id: projectId, organizationId: { in: orgIds }, deletedAt: null } });
      if (!accessible) projectId = null;
    }

    const result = await answerAiQuery(user.id, input.prompt, projectId);
    return NextResponse.json(result);
  } catch (e) {
    return handleRouteError(e);
  }
}
