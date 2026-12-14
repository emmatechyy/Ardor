import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/server";
import { RegisterCard } from "@/components/auth/register-card";

export const metadata = { title: "Create account" };

export default async function RegisterPage() {
  const session = await getSession();
  if (session) redirect("/discover");
  return <RegisterCard />;
}
