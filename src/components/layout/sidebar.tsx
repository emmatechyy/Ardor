"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  Compass, LayoutGrid, Radar, Share2, Bookmark, Settings, LifeBuoy, User,
  ChevronsLeft, ChevronsRight, PanelLeft,
} from "lucide-react";
import type { SessionUser, SidebarProject } from "./types";

const NAV = [
  { href: "/discover", label: "Discover", icon: Compass },
  { href: "/projects", label: "My Projects", icon: LayoutGrid },
  { href: "/intelligence", label: "Intelligence", icon: Radar },
  { href: "/distribution", label: "Distribution", icon: Share2 },
  { href: "/saved", label: "Saved", icon: Bookmark },
] as const;

const BOTTOM = [
  { href: "/settings", label: "Settings", icon: Settings },
  { href: "/help", label: "Help & feedback", icon: LifeBuoy },
  { href: "/settings/profile", label: "Profile", icon: User },
] as const;

export function Sidebar({
  user,
  projects,
  organizations,
}: {
  user: SessionUser;
  projects: SidebarProject[];
  organizations: { id: string; name: string; slug: string }[];
}) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  const isActive = (href: string) => pathname === href || pathname.startsWith(href + "/");

  return (
    <>
      {/* Mobile drawer (hidden on lg) */}
      <input type="checkbox" id="sidebar-toggle" className="peer hidden" />
      {/* Desktop / tablet sidebar */}
      <aside
        className={`${collapsed ? "w-16" : "w-60"} sticky top-0 hidden h-screen shrink-0 flex-col border-r border-line bg-surface transition-[width] md:flex`}
        aria-label="Primary"
      >
        <div className="flex h-14 items-center gap-2 border-b border-line px-4">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-accent text-sm font-bold text-bg">A</span>
          {!collapsed && <span className="text-sm font-semibold tracking-tight">ARDOR</span>}
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="ml-auto rounded p-1 text-muted hover:bg-elevated hover:text-fg"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? <ChevronsRight size={16} /> : <ChevronsLeft size={16} />}
          </button>
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto p-2">
          {NAV.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                title={collapsed ? item.label : undefined}
                className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm transition ${
                  active ? "bg-elevated text-fg" : "text-muted hover:bg-elevated hover:text-fg"
                }`}
              >
                <Icon size={17} className={active ? "text-accent" : ""} />
                {!collapsed && item.label}
              </Link>
            );
          })}

          {!collapsed && projects.length > 0 && (
            <div className="pt-4">
              <p className="px-3 pb-1 text-2xs font-medium uppercase tracking-wider text-muted/70">Projects</p>
              {projects.slice(0, 5).map((p) => (
                <Link
                  key={p.id}
                  href={`/projects/${p.slug}`}
                  className={`block truncate rounded-md px-3 py-1.5 text-2xs text-muted hover:bg-elevated hover:text-fg ${isActive("/projects/" + p.slug) ? "bg-elevated text-fg" : ""}`}
                  title={p.name}
                >
                  {p.name}
                </Link>
              ))}
            </div>
          )}
        </nav>

        <div className="space-y-0.5 border-t border-line p-2">
          {BOTTOM.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                title={collapsed ? item.label : undefined}
                className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-muted hover:bg-elevated hover:text-fg"
              >
                <Icon size={17} />
                {!collapsed && item.label}
              </Link>
            );
          })}
          {!collapsed && (
            <div className="px-3 pt-2 text-2xs text-muted/60 truncate">{user.email}</div>
          )}
        </div>
      </aside>

      {/* Mobile bottom nav */}
      <nav className="fixed inset-x-0 bottom-0 z-40 flex border-t border-line bg-surface md:hidden" aria-label="Mobile">
        {NAV.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-2xs ${active ? "text-accent" : "text-muted"}`}
            >
              <Icon size={18} />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </>
  );
}