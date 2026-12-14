import Link from "next/link";
import { Plus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth/server";
import { EmptyState } from "@/components/ui/states";
import { NewProjectButton } from "@/components/projects/new-project-button";

export const metadata = { title: "My Projects" };

export default async function MyProjectsPage() {
  const user = await getSession();
  if (!user) return null;
  const { listUserProjects } = await import("@/services/project");
  const projects = await listUserProjects(user.id);

  const orgs = await prisma.organizationMember.findMany({
    where: { userId: user.id },
    include: { organization: { select: { id: true, name: true } } },
  });

  return (
    <div className="mx-auto max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">My Projects</h1>
          <p className="mt-1 text-sm text-muted">Create and manage the projects you&apos;re growing with ARDOR.</p>
        </div>
        <NewProjectButton organizations={orgs.map((o) => o.organization)} />
      </div>

      {projects.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            title="No projects yet"
            description="Register your first project to unlock personalized matching, intelligence and distribution planning."
            action={<NewProjectButton organizations={orgs.map((o) => o.organization)} />}
          />
        </div>
      ) : (
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((p) => (
            <Link key={p.id} href={`/projects/${p.slug}`} className="card group block p-4 transition hover:bg-elevated">
              <div className="flex items-start justify-between">
                <h3 className="text-sm font-medium">{p.name}</h3>
                <span className={`rounded-full border px-2 py-0.5 text-2xs ${p.visibility === "public" ? "border-accent/30 text-accent" : "text-muted"}`}>
                  {p.visibility}
                </span>
              </div>
              <p className="mt-1.5 line-clamp-2 text-xs text-muted">{p.shortDescription}</p>
              <p className="mt-3 text-2xs text-muted/60">{p.industry} · {p.stage.replace("_", " ").toLowerCase()}</p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
