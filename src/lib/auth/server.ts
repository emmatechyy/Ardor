import { getDefaultUser } from "@/lib/auth/default-user";

/** Standalone mode: every visitor is the built-in default user. */
export async function getSession() {
  const user = await getDefaultUser();
  return { id: user.id, name: user.name, email: user.email };
}
