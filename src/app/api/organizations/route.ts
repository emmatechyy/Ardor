import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser, parseBody, HttpError, handleRouteError, jsonError } from "@/lib/auth/guards";
import { createOrgSchema, inviteMemberSchema } from "@/lib/validation";
import { slugify } from "@/lib/utils";
import { audit } from "@/lib/audit";

/** Create an organization. The creator becomes OWNER. */
export async function POST(req: NextRequest) {
  try {
    const user = await requireUser(req);
    const body = await parseBody(req, createOrgSchema);

    // Unique slug generation.
    let slug = slugify(body.name);
    if (await prisma.organization.findUnique({ where: { slug } })) {
      slug = `${slug}-${Math.random().toString(36).slice(2, 6)}`;
    }

    const org = await prisma.organization.create({
      data: {
        name: body.name,
        slug,
        members: { create: { userId: user.id, role: "OWNER" } },
      },
      include: { members: true },
    });
    await audit({ userId: user.id, action: "org.create", entityType: "organization", entityId: org.id, orgId: org.id });
    return NextResponse.json({ organization: org }, { status: 201 });
  } catch (e) {
    return handleRouteError(e);
  }
}

/** List my memberships. */
export async function GET(req: NextRequest) {
  try {
    const user = await requireUser(req);
    const memberships = await prisma.organizationMember.findMany({
      where: { userId: user.id },
      include: {
        organization: {
          select: { id: true, name: true, slug: true, createdAt: true, _count: { select: { projects: true, members: true } } },
        },
      },
    });
    return NextResponse.json({ memberships });
  } catch (e) {
    return handleRouteError(e);
  }
}

/** Invite/add a member by email (must already have an ARDOR account). */
export async function PUT(req: NextRequest) {
  try {
    const user = await requireUser(req);
    const body = await parseBody(req, inviteMemberSchema.extend({ organizationId: (await import("zod")).z.string().min(1) }));
    const { organizationId, email, role } = body;

    const membership = await prisma.organizationMember.findUnique({
      where: { organizationId_userId: { organizationId, userId: user.id } },
    });
    if (!membership || membership.role === "MEMBER") {
      throw new HttpError(403, "Only admins or owners can add members.");
    }

    const invitee = await prisma.user.findFirst({ where: { email, deletedAt: null } });
    if (!invitee) return jsonError(404, "No ARDOR account exists with that email yet. They must sign up first.");

    await prisma.organizationMember.upsert({
      where: { organizationId_userId: { organizationId, userId: invitee.id } },
      create: { organizationId, userId: invitee.id, role },
      update: { role },
    });
    await audit({ userId: user.id, action: "org.member.add", entityType: "organization", entityId: organizationId, orgId: organizationId, metadata: { email, role } });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return handleRouteError(e);
  }
}
