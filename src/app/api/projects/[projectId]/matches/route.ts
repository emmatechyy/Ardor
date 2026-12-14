import { NextRequest, NextResponse } from "next/server";
import { requireProjectAccess, handleRouteError } from "@/lib/auth/guards";
import { refreshMatchesForProject, getMatchesForProject, findSimilarProjects, setMatchVerdict } from "@/services/matching";

type Params = { params: Promise<{ projectId: string }> };

/** GET: persisted matches for a project (with explanations). */
export async function GET(req: NextRequest, { params }: Params) {
  try {
    const { projectId } = await params;
    await requireProjectAccess(req, projectId);
    const matches = await getMatchesForProject(projectId);
    return NextResponse.json({ matches });
  } catch (e) {
    return handleRouteError(e);
  }
}

/** POST: recompute the deterministic match scores now. */
export async function POST(req: NextRequest, { params }: Params) {
  try {
    const { projectId } = await params;
    await requireProjectAccess(req, projectId);
    const scored = await refreshMatchesForProject(projectId);
    const matches = await getMatchesForProject(projectId);
    return NextResponse.json({ computed: scored.length, matches });
  } catch (e) {
    return handleRouteError(e);
  }
}

/** PATCH: feedback on a single match (dismiss/apply/save). */
export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    const { projectId } = await params;
    const { user } = await requireProjectAccess(req, projectId);
    const body = (await req.json()) as { opportunityId?: string; verdict?: string; feedback?: string };
    if (!body.opportunityId || !body.verdict || !["RECOMMENDED", "DISMISSED", "APPLIED", "SAVED"].includes(body.verdict)) {
      return NextResponse.json({ error: "opportunityId and a valid verdict are required." }, { status: 400 });
    }
    await setMatchVerdict(projectId, body.opportunityId, user.id, body.verdict as "DISMISSED", body.feedback);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return handleRouteError(e);
  }
}
