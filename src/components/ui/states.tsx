import { Inbox, Loader2, AlertTriangle, SearchX } from "lucide-react";

export function EmptyState({ icon: Icon = Inbox, title, description, action }: { icon?: React.ComponentType<{ size?: number; className?: string }>; title: string; description?: string; action?: React.ReactNode }) {
  return (
    <div className="card flex flex-col items-center justify-center px-6 py-14 text-center">
      <Icon size={28} className="mb-3 text-muted/50" />
      <p className="text-sm font-medium">{title}</p>
      {description && <p className="mt-1 max-w-sm text-sm text-muted">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function LoadingRows({ rows = 3, label = "Loading…" }: { rows?: number; label?: string }) {
  return (
    <div role="status" aria-label={label} className="space-y-3">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="card animate-pulse p-4">
          <div className="h-4 w-1/3 rounded bg-line" />
          <div className="mt-3 h-3 w-2/3 rounded bg-line/60" />
          <div className="mt-2 h-3 w-1/2 rounded bg-line/40" />
        </div>
      ))}
    </div>
  );
}

export function ErrorState({ message, retry }: { message: string; retry?: React.ReactNode }) {
  return (
    <div className="card flex items-start gap-3 border-danger/40 bg-danger/5 p-4" role="alert">
      <AlertTriangle size={18} className="mt-0.5 shrink-0 text-danger" />
      <div className="min-w-0">
        <p className="text-sm font-medium text-danger">Something went wrong</p>
        <p className="mt-0.5 text-sm text-muted">{message}</p>
        {retry && <div className="mt-3">{retry}</div>}
      </div>
    </div>
  );
}

export function NoResults({ query }: { query?: string }) {
  return (
    <EmptyState
      icon={SearchX}
      title={query ? `No results for “${query}”` : "No results"}
      description="Try different filters or a broader search. ARDOR never fabricates records to fill empty lists."
    />
  );
}