import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/server";
import { listUserProjects } from "@/services/project";
import { Assistant } from "@/components/ai/assistant";

export const metadata = { title: "Assistant" };

export default async function AssistantPage() {
  const user = await getSession();
  if (!user) redirect("/login");
  const projects = await listUserProjects(user.id);

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-xl font-semibold tracking-tight">AI Assistant</h1>
      <p className="mt-1 text-sm text-muted">
        Ask about opportunities, matches, signals or growth planning for your project. Answers are grounded in your authorized ARDOR data — the assistant never invents opportunities or deadlines.
      </p>
      <Assistant projects={projects.map((p) => ({ id: p.id, name: p.name }))} />
    </div>
  );
}