import { NextRequest, NextResponse } from "next/server";
import { requireProjectAccess, handleRouteError, parseBody } from "@/lib/auth/guards";
import { campaignInput } from "@/lib/validation";
import { createCampaign, listCampaigns, campaignProgress } from "@/services/campaign";

type Params = { params: Promise<{ projectId: string }> };

export async function GET(req: NextRequest, { params }: Params) {
  try {
    const { projectId } = await params;
    await requireProjectAccess(req, projectId);
    const campaigns = await listCampaigns(projectId);
    return NextResponse.json({ campaigns: campaigns.map((c) => ({ ...c, progress: campaignProgress(c) })) });
  } catch (e) {
    return handleRouteError(e);
  }
}

export async function POST(req: NextRequest, { params }: Params) {
  try {
    const { projectId } = await params;
    await requireProjectAccess(req, projectId);
    const input = await parseBody(req, campaignInput.omit({ projectId: true }));
    const campaign = await createCampaign(projectId, input);
    return NextResponse.json({ campaign }, { status: 201 });
  } catch (e) {
    return handleRouteError(e);
  }
}
