import { prisma } from "@/lib/prisma";

/**
 * ARDOR runs as a standalone app with no logins or registration.
 * Every visitor acts as this single built-in user, created on first use.
 */
const DEFAULT_EMAIL = "owner@ardor.local";

export async function getDefaultUser() {
  return prisma.user.upsert({
    where: { email: DEFAULT_EMAIL },
    update: {},
    create: { email: DEFAULT_EMAIL, name: "Guest", passwordHash: "!" },
  });
}
