import { NextRequest, NextResponse } from "next/server";
import { requireProjectAccess, handleRouteError, parseBody } from "@/lib/auth/guards";
import { campaignInput, activityInput } from "@/lib/validation";
import { updateCampaign, getCampaign, addActivity, campaignProgress } from "@/services/campaign";
import { prisma } from "@/lib/prisma";

type Params = { params: Promise<{ projectId: string; campaignId: string }> };

export async function GET(req: NextRequest, { params }: Params) {
  try {
    const { projectId, campaignId } = await params;
    await requireProjectAccess(req, projectId);
    const campaign = await getCampaign(projectId, campaignId);
    if (!campaign) return NextResponse.json({ error: "Campaign not found." }, { status: 404 });
    return NextResponse.json({ campaign: { ...campaign, progress: campaignProgress(campaign) } });
  } catch (e) {
    return handleRouteError(e);
  }
}

export async function PUT(req: NextRequest, { params }: Params) {
  try {
    const { projectId, campaignId } = await params;
    await requireProjectAccess(req, projectId);
    const input = await parseBody(req, campaignInput.partial().omit({ projectId: true }));
    const campaign = await updateCampaign(projectId, campaignId, input);
    return NextResponse.json({ campaign });
  } catch (e) {
    return handleRouteError(e);
  }
}

/** POST: add an activity to the campaign. */
export async function POST(req: NextRequest, { params }: Params) {
  try {
    const { projectId, campaignId } = await params;
    await requireProjectAccess(req, projectId);
    const input = await parseBody(req, activityInput);
    const activity = await addActivity(campaignId, projectId, input);
    return NextResponse.json({ activity }, { status: 201 });
  } catch (e) {
    return handleRouteError(e);
  }
}

/** PATCH: update activity status. */
export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    const { projectId } = await params;
    await requireProjectAccess(req, projectId);
    const body = (await req.json()) as { activityId?: string; status?: string; outcome?: string };
    if (!body.activityId || !body.status || !["TODO", "IN_PROGRESS", "DONE", "BLOCKED", "CANCELLED"].includes(body.status)) {
      return NextResponse.json({ error: "activityId and valid status required." }, { status: 400 });
    }
    const { updateActivityStatus } = await import("@/services/campaign");
    const activity = await updateActivityStatus(projectId, body.activityId, { status: body.status as "TODO", outcome: body.outcome });
    return NextResponse.json({ activity });
  } catch (e) {
    return handleRouteError(e);
  }
}
