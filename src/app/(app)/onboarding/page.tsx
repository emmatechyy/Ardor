import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/server";
import { prisma } from "@/lib/prisma";
import { CreateOrgForm } from "@/components/onboarding/create-org-form";

export const metadata = { title: "Get started" };

export default async function OnboardingPage() {
  const user = await getSession();
  if (!user) redirect("/login");

  const memberships = await prisma.organizationMember.findMany({
    where: { userId: user.id },
    include: { organization: { select: { id: true, name: true } } },
  });

  if (memberships.length > 0) {
    redirect("/discover");
  }

  return (
    <div className="mx-auto max-w-lg pt-16">
      <h1 className="text-xl font-semibold tracking-tight">Create your organization</h1>
      <p className="mt-1 text-sm text-muted">
        An organization is your team&apos;s workspace — it owns your projects and controls access.
      </p>
      <div className="mt-6">
        <CreateOrgForm />
      </div>
    </div>
  );
}