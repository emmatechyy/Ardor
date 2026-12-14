import { cookies } from "next/headers";
import { readSessionToken, SESSION_COOKIE } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

/** Server-side session helper for server components / server actions. */
export async function getSession() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const payload = await readSessionToken(token);
  if (!payload) return null;
  const user = await prisma.user.findFirst({
    where: { id: payload.userId, deletedAt: null },
    select: { id: true, name: true, email: true },
  });
  return user;
}
