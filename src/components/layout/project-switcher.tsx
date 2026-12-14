"use client";

import { useRouter } from "next/navigation";

/** Client-side project selector that navigates on change. */
export function ProjectSwitcher({
  projects,
  activeId,
  paramName = "project",
}: {
  projects: { id: string; name: string }[];
  activeId: string;
  paramName?: string;
}) {
  const router = useRouter();

  return (
    <select
      value={activeId}
      onChange={(e) => router.push(`?${paramName}=${e.target.value}`)}
      className="input-base w-auto text-sm"
      aria-label="Switch project"
    >
      {projects.map((p) => (
        <option key={p.id} value={p.id}>{p.name}</option>
      ))}
    </select>
  );
}