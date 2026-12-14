import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
      <p className="text-5xl font-bold text-accent">404</p>
      <h1 className="text-lg font-semibold">Page not found</h1>
      <p className="max-w-sm text-sm text-muted">The page you&apos;re looking for doesn&apos;t exist or you may not have access to it.</p>
      <Link href="/discover" className="rounded-md bg-accent px-4 py-2 text-sm font-semibold text-bg hover:opacity-90">
        Back to Discover
      </Link>
    </div>
  );
}
