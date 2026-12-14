export const metadata = { title: "Help & feedback" };

export default function HelpPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-xl font-semibold tracking-tight">Help & feedback</h1>

      <section className="card mt-6 p-5">
        <h2 className="text-sm font-semibold">How ARDOR works</h2>
        <ul className="mt-3 space-y-2.5 text-sm text-muted">
          <li><strong className="text-fg">Discover</strong> — browse public projects, sourced opportunities, ecosystems and communities. Every external record shows its source, retrieval date and verification status.</li>
          <li><strong className="text-fg">My Projects</strong> — register one or more projects. Your project profile powers personalized matching.</li>
          <li><strong className="text-fg">Intelligence</strong> — a deterministic matching engine scores opportunities against your profile and explains every point. Signals surface deadlines, competitor activity and monitored changes.</li>
          <li><strong className="text-fg">Distribution</strong> — organize campaigns: objective, audience, channels, activities with owners, deadlines, statuses and outcomes.</li>
          <li><strong className="text-fg">Saved</strong> — bookmark anything you want to track.</li>
        </ul>
      </section>

      <section className="card mt-4 p-5">
        <h2 className="text-sm font-semibold">Our data principles</h2>
        <ul className="mt-3 space-y-2.5 text-sm text-muted">
          <li>No fabricated records, deadlines or statistics — empty states are shown honestly.</li>
          <li>Every opportunity lists its official source and verification date.</li>
          <li>Match scores come from a transparent, deterministic scoring model — never invented confidence.</li>
          <li>Development seed data is clearly labelled as such.</li>
        </ul>
      </section>

      <section className="card mt-4 p-5">
        <h2 className="text-sm font-semibold">Feedback</h2>
        <p className="mt-2 text-sm text-muted">This is an MVP — rough edges are expected. Send feedback to <code className="rounded bg-elevated px-1.5 py-0.5">feedback@ardor.dev</code> describing what you were trying to do.</p>
      </section>
    </div>
  );
}
