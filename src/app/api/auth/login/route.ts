import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyPassword } from "@/lib/auth/password";
import { createSessionToken, sessionCookieOptions } from "@/lib/auth/session";
import { loginSchema } from "@/lib/validation";
import { jsonError, parseBody } from "@/lib/auth/guards";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { audit } from "@/lib/audit";

export async function POST(req: NextRequest) {
  const limited = rateLimit(`login:${clientIp(req)}`, 10, 60_000);
  if (limited !== null) return jsonError(429, `Too many attempts. Try again in ${limited}s.`);

  const body = await parseBody(req, loginSchema).catch(() => null);
  if (!body) return jsonError(400, "Invalid login details.");

  const user = await prisma.user.findFirst({ where: { email: body.email, deletedAt: null } });
  // Constant-ish response: never reveal whether email exists.
  if (!user || !verifyPassword(body.password, user.passwordHash)) {
    return jsonError(401, "Incorrect email or password.");
  }

  const token = await createSessionToken({ userId: user.id });
  const res = NextResponse.json({ user: { id: user.id, name: user.name, email: user.email } });
  res.cookies.set({ ...sessionCookieOptions(), value: token });
  await audit({ userId: user.id, action: "user.login", entityType: "user", entityId: user.id });
  return res;
}
