import { prisma } from "@/lib/prisma";
import { HttpError } from "@/lib/auth/guards";
import type { z } from "zod";
import type { campaignInput, activityInput } from "@/lib/validation";

type CampaignInput = z.infer<typeof campaignInput>;
type ActivityInput = z.infer<typeof activityInput>;

/** Campaign service — distribution planning and coordination. */

export async function createCampaign(projectId: string, input: Omit<CampaignInput, "projectId">) {
  const campaign = await prisma.campaign.create({
    data: {
      projectId,
      name: input.name,
      objective: input.objective,
      targetAudience: input.targetAudience,
      status: input.status,
      startDate: input.startDate ? new Date(input.startDate) : null,
      endDate: input.endDate ? new Date(input.endDate) : null,
      notes: input.notes || null,
      results: input.results || null,
    },
  });
  return campaign;
}

export async function updateCampaign(projectId: string, campaignId: string, input: Partial<CampaignInput> & { status?: CampaignInput["status"] }) {
  const existing = await prisma.campaign.findFirst({ where: { id: campaignId, projectId } });
  if (!existing) throw new HttpError(404, "Campaign not found.");
  return prisma.campaign.update({
    where: { id: campaignId },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.objective !== undefined ? { objective: input.objective } : {}),
      ...(input.targetAudience !== undefined ? { targetAudience: input.targetAudience } : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
      ...(input.startDate !== undefined ? { startDate: input.startDate ? new Date(input.startDate) : null } : {}),
      ...(input.endDate !== undefined ? { endDate: input.endDate ? new Date(input.endDate) : null } : {}),
      ...(input.notes !== undefined ? { notes: input.notes || null } : {}),
      ...(input.results !== undefined ? { results: input.results || null } : {}),
    },
  });
}

export async function listCampaigns(projectId: string) {
  return prisma.campaign.findMany({
    where: { projectId },
    include: {
      activities: { orderBy: { createdAt: "desc" } },
      channels: { include: { channel: true } },
    },
    orderBy: { updatedAt: "desc" },
  });
}

export async function getCampaign(projectId: string, campaignId: string) {
  return prisma.campaign.findFirst({
    where: { id: campaignId, projectId },
    include: {
      activities: { orderBy: [{ status: "asc" }, { createdAt: "desc" }] },
      channels: { include: { channel: { include: { community: true } } } },
    },
  });
}

export async function addActivity(campaignId: string, projectId: string, input: ActivityInput) {
  const campaign = await prisma.campaign.findFirst({ where: { id: campaignId, projectId } });
  if (!campaign) throw new HttpError(404, "Campaign not found.");
  if (input.assigneeId) {
    const member = await prisma.projectMember.findFirst({ where: { projectId, userId: input.assigneeId } });
    if (!member) throw new HttpError(400, "Assignee must be a project member.");
  }
  return prisma.campaignActivity.create({
    data: {
      campaignId,
      title: input.title,
      details: input.details || null,
      assigneeId: input.assigneeId || null,
      dueDate: input.dueDate ? new Date(input.dueDate) : null,
      status: input.status,
      outcome: input.outcome || null,
    },
  });
}

export async function updateActivityStatus(projectId: string, activityId: string, input: { status: ActivityInput["status"]; outcome?: string }) {
  const activity = await prisma.campaignActivity.findFirst({
    where: { id: activityId, campaign: { projectId } },
  });
  if (!activity) throw new HttpError(404, "Activity not found.");
  return prisma.campaignActivity.update({
    where: { id: activityId },
    data: {
      status: input.status,
      ...(input.outcome !== undefined ? { outcome: input.outcome || null } : {}),
    },
  });
}

/** Campaign progress: percentage of activities done (real data, no fabrication). */
export function campaignProgress(campaign: { activities: { status: string }[] }): number {
  if (campaign.activities.length === 0) return 0;
  const done = campaign.activities.filter((a) => a.status === "DONE").length;
  return Math.round((done / campaign.activities.length) * 100);
}
