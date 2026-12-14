"use client";

import { useState, useTransition } from "react";
import { Bookmark, BookmarkCheck } from "lucide-react";

/** Toggle save/bookmark for any ARDOR entity. */
export function SaveButton({
  itemType,
  refId,
  initiallySaved,
  size = 15,
  withLabel = false,
}: {
  itemType: "PROJECT" | "OPPORTUNITY" | "COMMUNITY" | "ECOSYSTEM" | "INSIGHT";
  refId: string;
  initiallySaved: boolean;
  size?: number;
  withLabel?: boolean;
}) {
  const [saved, setSaved] = useState(initiallySaved);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState(false);

  function toggle() {
    startTransition(async () => {
      try {
        if (saved) {
          const res = await fetch(`/api/saved?itemType=${itemType}&refId=${refId}`, { method: "DELETE" });
          if (!res.ok) throw new Error();
          setSaved(false);
        } else {
          const res = await fetch("/api/saved", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ itemType, refId }),
          });
          if (!res.ok) throw new Error();
          setSaved(true);
        }
        setError(false);
      } catch {
        setError(true);
      }
    });
  }

  const Icon = saved ? BookmarkCheck : Bookmark;
  return (
    <button
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggle();
      }}
      disabled={pending}
      aria-pressed={saved}
      aria-label={saved ? "Remove from saved" : "Save"}
      title={error ? "Could not update — try again" : saved ? "Saved" : "Save"}
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs transition ${
        saved ? "border-accent/40 bg-accent/10 text-accent" : "border-line text-muted hover:bg-elevated hover:text-fg"
      } ${error ? "border-danger/50 text-danger" : ""}`}
    >
      <Icon size={size} />
      {withLabel && <span>{saved ? "Saved" : "Save"}</span>}
    </button>
  );
}