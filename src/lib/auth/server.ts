import { cookies } from "next/headers";
import { getDefaultUser } from "@/lib/auth/default-user";

/** Standalone mode: every visitor is the built-in default user. */
export async function getSession() {
  // Reading cookies makes pages render per request instead of at build time.
  await cookies();
  const user = await getDefaultUser();
  return { id: user.id, name: user.name, email: user.email };
}
