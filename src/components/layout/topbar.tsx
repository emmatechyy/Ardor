"use client";

import { Bell, LogOut, Sparkles } from "lucide-react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { SessionUser } from "./types";

export interface TopbarNotification {
  id: string;
  title: string;
  body: string;
  url: string | null;
  createdAt: Date;
}

export function Topbar({ user, unreadCount, notifications }: { user: SessionUser; unreadCount: number; notifications: TopbarNotification[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-line bg-surface/95 px-4 backdrop-blur sm:px-6">
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">Discover what&apos;s next. Grow with direction.</p>
      </div>
      <button
        onClick={() => setOpen(!open)}
        className="relative rounded-md p-2 text-muted hover:bg-elevated hover:text-fg"
        aria-label={`Notifications${unreadCount ? ` (${unreadCount} unread)` : ""}`}
      >
        <Bell size={17} />
        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-2xs font-bold text-bg">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-4 top-14 z-50 w-80 rounded-lg border border-line bg-elevated p-2 shadow-pop">
          <p className="px-2 py-1 text-xs font-medium text-muted">Notifications</p>
          {notifications.length === 0 ? (
            <p className="px-2 py-3 text-sm text-muted">No unread notifications. Signals and deadline alerts will appear here.</p>
          ) : (
            <ul className="max-h-72 overflow-y-auto">
              {notifications.map((n) => (
                <li key={n.id}>
                  <Link href={n.url ?? "#"} className="block rounded-md p-2 hover:bg-surface">
                    <p className="text-sm font-medium">{n.title}</p>
                    <p className="text-xs text-muted">{n.body}</p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <Link
        href="/assistant"
        className="hidden items-center gap-2 rounded-md border border-line px-3 py-1.5 text-sm text-muted hover:bg-elevated hover:text-fg sm:flex"
      >
        <Sparkles size={15} className="text-accent" />
        Assistant
      </Link>

      <div className="hidden items-center gap-2 border-l border-line pl-3 sm:flex">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-elevated text-xs font-semibold text-muted" aria-hidden>
          {user.name.slice(0, 1).toUpperCase()}
        </span>
        <span className="text-sm">{user.name.split(" ")[0]}</span>
        <button onClick={logout} className="rounded p-1.5 text-muted hover:bg-elevated hover:text-fg" aria-label="Log out">
          <LogOut size={15} />
        </button>
      </div>
    </header>
  );
}