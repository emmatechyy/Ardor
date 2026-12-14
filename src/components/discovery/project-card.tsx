import Link from "next/link";
import { StatusBadge } from "@/components/ui/badge";
import { SaveButton } from "@/components/ui/save-button";
import { truncate, timeAgo } from "@/lib/utils";
import type { ProjectCardData } from "@/services/discovery";

export function ProjectCard({ project, saved }: { project: ProjectCardData; saved: boolean }) {
  return (
    <Link
      href={`/discover/projects/${project.slug}`}
      className="card group block p-4 transition hover:border-line/80 hover:bg-elevated"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span
            aria-hidden
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-line bg-elevated text-sm font-semibold text-muted"
          >
            {project.name.slice(0, 1).toUpperCase()}
          </span>
          <div className="min-w-0">
            <h3 className="truncate text-sm font-medium group-hover:text-fg">{project.name}</h3>
            <p className="text-2xs text-muted">{project.industry}</p>
          </div>
        </div>
        <SaveButton itemType="PROJECT" refId={project.id} initiallySaved={saved} />
      </div>
      <p className="mt-2.5 text-sm text-muted">{truncate(project.shortDescription, 120)}</p>
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <StatusBadge status={project.stage} />
        {project.categories.slice(0, 3).map((c) => (
          <span key={c.category} className="rounded-full border border-line bg-elevated px-2 py-0.5 text-2xs text-muted">
            {c.category}
          </span>
        ))}
        {project.ecosystems.slice(0, 2).map((e) => (
          <span key={e.ecosystem.slug} className="rounded-full border border-line bg-elevated px-2 py-0.5 text-2xs text-muted">
            {e.ecosystem.name}
          </span>
        ))}
      </div>
      <p className="mt-3 text-2xs text-muted/60">Updated {timeAgo(project.updatedAt)}</p>
    </Link>
  );
}
