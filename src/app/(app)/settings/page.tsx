import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/server";
import { prisma } from "@/lib/prisma";
import Link from "next/link";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const user = await getSession();
  if (!user) redirect("/login");

  const memberships = await prisma.organizationMember.findMany({
    where: { userId: user.id },
    include: { organization: { select: { id: true, name: true, slug: true, _count: { select: { projects: true, members: true } } } }, user: { select: { name: true, email: true } } },
  });

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-xl font-semibold tracking-tight">Settings</h1>

      <section className="card mt-6 p-5">
        <h2 className="text-sm font-semibold">Organizations</h2>
        {memberships.length === 0 ? (
          <p className="mt-2 text-sm text-muted">No organizations yet. <Link href="/onboarding" className="text-accent hover:underline">Create one</Link>.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {memberships.map((m) => (
              <li key={m.id} className="flex items-center justify-between rounded-md border border-line bg-bg px-3 py-2.5">
                <div>
                  <p className="text-sm font-medium">{m.organization.name}</p>
                  <p className="text-2xs text-muted">{m.organization._count.projects} projects · {m.organization._count.members} members</p>
                </div>
                <span className="rounded-full border border-line px-2 py-0.5 text-2xs text-muted">{m.role.toLowerCase()}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card mt-4 p-5">
        <h2 className="text-sm font-semibold">Integrations</h2>
        <p className="mt-1 text-sm text-muted">ARDOR supports source adapters (RSS feeds, official APIs, approved web sources) for ingesting opportunities and monitoring markets.</p>
        <div className="mt-3 rounded-md border border-dashed border-line p-4">
          <p className="text-sm font-medium">No ingestion integrations configured</p>
          <p className="mt-1 text-xs text-muted">
            To add one, set the source configuration in your environment (see <code className="rounded bg-elevated px-1">README → Ingestion</code>) or submit opportunities manually — manual submissions always require an official source URL.
          </p>
          <Link href="/help" className="mt-2 inline-block text-xs text-accent hover:underline">How ingestion works →</Link>
        </div>
      </section>

      <section className="card mt-4 p-5">
        <h2 className="text-sm font-semibold">AI provider</h2>
        <p className="mt-1 text-sm text-muted">
          ARDOR&apos;s assistant works without any external provider by composing deterministic answers from your data. To enable LLM phrasing, set <code className="rounded bg-elevated px-1 text-2xs">AI_BASE_URL</code> and <code className="rounded bg-elevated px-1 text-2xs">AI_API_KEY</code> (any OpenAI-compatible endpoint).
        </p>
      </section>

      <section className="card mt-4 mb-8 p-5">
        <h2 className="text-sm font-semibold">Data & privacy</h2>
        <p className="mt-1 text-sm text-muted">
          You can request deletion of your account and associated data by contacting support from your account email. Deleting a project is available on the project page for owners and admins.
        </p>
      </section>
    </div>
  );
}