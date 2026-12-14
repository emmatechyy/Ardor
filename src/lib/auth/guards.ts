import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { readSessionToken, getSessionToken } from "@/lib/auth/session";
import type { UserRole } from "@prisma/client";

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export function jsonError(status: number, message: string): NextResponse {
  return NextResponse.json({ error: message }, { status });
}

export function handleRouteError(e: unknown): NextResponse {
  if (e instanceof HttpError) return jsonError(e.status, e.message);
  console.error("[api] unhandled error:", e);
  return jsonError(500, "Something went wrong. Please try again.");
}

/** Authenticated user for API routes. */
export async function requireUser(req: NextRequest) {
  const token = getSessionToken(req);
  if (!token) throw new HttpError(401, "Authentication required.");
  const payload = await readSessionToken(token);
  if (!payload) throw new HttpError(401, "Invalid or expired session.");
  const user = await prisma.user.findFirst({
    where: { id: payload.userId, deletedAt: null },
  });
  if (!user) throw new HttpError(401, "Account not found.");
  return user;
}

const ROLE_RANK: Record<UserRole, number> = { MEMBER: 0, ADMIN: 1, OWNER: 2 };

/** Organization access check with role floor. Prevents cross-org access (IDOR). */
export async function requireOrgAccess(
  req: NextRequest,
  organizationId: string,
  minRole: UserRole = "MEMBER",
) {
  const user = await requireUser(req);
  const membership = await prisma.organizationMember.findUnique({
    where: { organizationId_userId: { organizationId, userId: user.id } },
  });
  if (!membership) throw new HttpError(403, "You do not have access to this organization.");
  if (ROLE_RANK[membership.role] < ROLE_RANK[minRole]) {
    throw new HttpError(403, `This action requires the ${minRole} role or higher.`);
  }
  return { user, membership };
}

/** Project access via org membership or direct project membership. */
export async function requireProjectAccess(req: NextRequest, projectId: string) {
  const user = await requireUser(req);
  const project = await prisma.project.findFirst({
    where: { id: projectId, deletedAt: null },
  });
  if (!project) throw new HttpError(404, "Project not found.");
  const orgMembership = await prisma.organizationMember.findUnique({
    where: { organizationId_userId: { organizationId: project.organizationId, userId: user.id } },
  });
  const projectMembership = orgMembership
    ? null
    : await prisma.projectMember.findUnique({
        where: { projectId_userId: { projectId, userId: user.id } },
      });
  if (!orgMembership && !projectMembership) {
    throw new HttpError(403, "You do not have access to this project.");
  }
  const role = orgMembership?.role ?? projectMembership?.role ?? "MEMBER";
  return { user, project, role };
}

/** Body parsing with zod; throws a 400 HttpError with a clean message on invalid input. */
export async function parseBody<T>(req: NextRequest, schema: { safeParse: (v: unknown) => { success: true; data: T } | { success: false; error: { issues: { path: (string | number)[]; message: string }[] } } }): Promise<T> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    throw new HttpError(400, "Request body must be valid JSON.");
  }
  const result = schema.safeParse(raw);
  if (!result.success) {
    const first = result.error.issues[0];
    const field = first ? (first.path.length ? `${first.path.join(".")}: ` : "") : "";
    throw new HttpError(400, first ? `${field}${first.message}` : "Invalid request body.");
  }
  return result.data;
}
