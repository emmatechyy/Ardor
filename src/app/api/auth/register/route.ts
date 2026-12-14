import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth/password";
import { createSessionToken, sessionCookieOptions } from "@/lib/auth/session";
import { registerSchema } from "@/lib/validation";
import { jsonError, parseBody } from "@/lib/auth/guards";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { audit } from "@/lib/audit";

export async function POST(req: NextRequest) {
  const limited = rateLimit(`register:${clientIp(req)}`, 5, 60_000);
  if (limited !== null) return jsonError(429, `Too many attempts. Try again in ${limited}s.`);

  const body = await parseBody(req, registerSchema).catch(() => null);
  if (!body) return jsonError(400, "Invalid registration details.");

  const existing = await prisma.user.findFirst({ where: { email: body.email, deletedAt: null } });
  if (existing) return jsonError(409, "An account with this email already exists.");

  const user = await prisma.user.create({
    data: { name: body.name, email: body.email, passwordHash: hashPassword(body.password) },
  });

  const token = await createSessionToken({ userId: user.id });
  const res = NextResponse.json({ user: { id: user.id, name: user.name, email: user.email } }, { status: 201 });
  res.cookies.set({ ...sessionCookieOptions(), value: token });
  await audit({ userId: user.id, action: "user.register", entityType: "user", entityId: user.id });
  return res;
}
