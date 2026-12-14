import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/server";
import { LoginCard } from "@/components/auth/login-card";

export const metadata = { title: "Log in" };

export default async function LoginPage() {
  const session = await getSession();
  if (session) redirect("/discover");
  return <LoginCard />;
}
