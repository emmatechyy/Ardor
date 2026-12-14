import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/server";
import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { prisma } from "@/lib/prisma";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getSession();
  if (!user) redirect("/login");

  const [projects, memberships, notifications] = await Promise.all([
    (await import("@/services/project")).listUserProjects(user.id),
    prisma.organizationMember.findMany({
      where: { userId: user.id },
      include: { organization: { select: { id: true, name: true, slug: true } } },
    }),
    prisma.notification.findMany({ where: { userId: user.id, readAt: null }, orderBy: { createdAt: "desc" }, take: 10 }),
  ]);

  return (
    <div className="flex min-h-screen">
      <Sidebar user={user} projects={projects} organizations={memberships.map((m) => m.organization)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar user={user} unreadCount={notifications.length} notifications={notifications} />
        <main className="flex-1 px-4 pb-20 pt-4 sm:px-6 lg:px-8 lg:pb-8">{children}</main>
      </div>
    </div>
  );
}
