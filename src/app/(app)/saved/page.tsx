import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/server";
import { listSaved } from "@/services/saved";
import Link from "next/link";
import { EmptyState } from "@/components/ui/states";
import { Bookmark } from "lucide-react";

export const metadata = { title: "Saved" };

const TYPE_LABEL: Record<string, string> = {
  PROJECT: "project",
  OPPORTUNITY: "opportunity",
  COMMUNITY: "community",
  ECOSYSTEM: "ecosystem",
  INSIGHT: "insight",
};

export default async function SavedPage() {
  const user = await getSession();
  if (!user) redirect("/login");
  const items = await listSaved(user.id);

  const grouped = items.reduce<Record<string, typeof items>>((acc, it) => {
    (acc[it.itemType] ??= []).push(it);
    return acc;
  }, {});

  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="text-xl font-semibold tracking-tight">Saved</h1>
      <p className="mt-1 text-sm text-muted">Your bookmarked projects, opportunities, communities and ecosystems.</p>

      {items.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            icon={Bookmark}
            title="Nothing saved yet"
            description="Use the Save button on any project, opportunity, community or ecosystem card."
            action={<Link href="/discover" className="rounded-md bg-accent px-4 py-2 text-sm font-semibold text-bg">Explore Discover</Link>}
          />
        </div>
      ) : (
        <div className="mt-6 space-y-8">
          {(["PROJECT", "OPPORTUNITY", "ECOSYSTEM", "COMMUNITY", "INSIGHT"] as const).map((type) => {
            const list = grouped[type];
            if (!list || list.length === 0) return null;
            return (
              <section key={type}>
                <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
                  {TYPE_LABEL[type]}s <span className="text-muted/50">({list.length})</span>
                </h2>
                <ul className="mt-3 space-y-2">
                  {list.map((it) => (
                    <li key={it.id}>
                      <Link href={it.href} className="card flex items-center justify-between gap-3 p-4 transition hover:bg-elevated">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">{it.title}</p>
                          {it.subtitle && <p className="mt-0.5 truncate text-xs text-muted">{it.subtitle}</p>}
                        </div>
                        <span className="shrink-0 text-2xs text-muted/60">{new Date(it.createdAt).toLocaleDateString()}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
