# ARDOR

**Discover what's next. Grow with direction.**

ARDOR is a Project Discovery and Distribution Intelligence Platform. It helps startups and established projects discover relevant opportunities, identify distribution channels, monitor their markets, and coordinate growth activities — with transparent, deterministic matching and full source provenance on every external record.

ARDOR focuses on discovery across the **Arc** blockchain ecosystem (Circle's EVM-compatible Layer 1) and the wider ecosystem beyond it. Arc is a discovery focus, not a technical dependency.

ARDOR is **not** a wallet, payment app, trading tool, or generic chatbot. It has no blockchain dependencies.

---

## Stack

| Layer      | Technology                                        |
| ---------- | ------------------------------------------------- |
| Frontend   | Next.js 15 (App Router), React 19, TypeScript (strict), Tailwind CSS, Lucide icons |
| Backend    | Next.js server-side API routes, service layer, Zod validation |
| Database   | PostgreSQL + Prisma ORM                           |
| Auth       | scrypt password hashing + JWT (jose) httpOnly session cookies, RBAC |
| Search     | PostgreSQL queries with filters (FTS-ready)      |
| AI         | Provider-independent service (OpenAI-compatible endpoint, optional; deterministic fallback always available) |
| Testing    | Vitest (unit) + scripted acceptance suite        |

## Quick start

```bash
# 1. Install dependencies
npm install

# 2. Start PostgreSQL (Docker)
docker compose up -d          # postgres on localhost:5432

# 3. Configure environment
cp .env.example .env
#    → set SESSION_SECRET to a random 32-byte value:  openssl rand -base64 32

# 4. Create schema + seed development data
npx prisma db push            # or: npx prisma migrate dev
npm run db:seed

# 5. Run
npm run dev                   # http://localhost:3000
```

Seed creates a demo account (**`demo@ardor.dev` / `ChangeMe_123!`**), a demo organization + project ("NovaAI"), real public programmes (MLH, ETHGlobal, Gitcoin, YC, Techstars, AWS Activate, Google for Startups) and communities — all clearly labelled `SEED` data in the UI.

## Scripts

| Command              | Purpose                          |
| -------------------- | -------------------------------- |
| `npm run dev`        | Dev server                       |
| `npm run build`      | Production build                 |
| `npm run start`      | Production server                |
| `npm run typecheck`  | Strict TypeScript check          |
| `npm test`           | Vitest unit tests (matching engine) |
| `npm run db:seed`    | Seed development data            |
| `npm run db:push`    | Sync schema to database          |
| `npm run db:migrate` | Create/apply migrations          |
| `npm run e2e`        | Playwright (requires a running app + DB) |

## Environment variables

| Variable               | Required | Description                                                                 |
| ---------------------- | -------- | --------------------------------------------------------------------------- |
| `DATABASE_URL`         | ✅       | PostgreSQL connection string                                                |
| `SESSION_SECRET`       | ✅       | 32+ byte random secret for JWT signing (`openssl rand -base64 32`)           |
| `NEXT_PUBLIC_APP_URL`  | –        | App URL used in links (default `http://localhost:3000`)                      |
| `AI_PROVIDER`          | –        | Label for AI provider (default `none`)                                      |
| `AI_BASE_URL`          | –        | OpenAI-compatible base URL (e.g. `https://api.openai.com/v1`)               |
| `AI_MODEL`             | –        | Model name (default `gpt-4o-mini`)                                          |
| `AI_API_KEY`           | –        | API key. **Unset ⇒ assistant answers deterministically from ARDOR data**    |
| `CRON_SECRET`          | –        | 16+ char secret that protects `/api/cron/ingest`. Unset ⇒ ingestion disabled |
| `ARC_FEED_URL`         | –        | Official Arc RSS/Atom feed (https). Applied by `npm run db:seed`            |
| `SEED_USER_EMAIL`     | –        | Demo account email for seeding (default `demo@ardor.dev`)                   |
| `SEED_USER_PASSWORD`   | –        | Demo account password (default `ChangeMe_123!`)                             |

## Scheduled ecosystem ingestion

`/api/cron/ingest` reads every enabled `Integration` row of kind `rss` and stores new items as `EcosystemUpdate` records (shown under *Latest updates* on the ecosystem page).

- Sources marked `trust: "official"` are stored `VERIFIED`; all others `UNVERIFIED`. Records are never deleted.
- Feeds are fetched over https only, with a 10 s timeout, a 1 MB cap, and no private/local hosts. Feed text is treated as untrusted.
- Nothing runs until you set `CRON_SECRET` and a feed URL (`ARC_FEED_URL`, then `npm run db:seed`).
- `vercel.json` schedules a daily run on Vercel. Elsewhere, call `GET /api/cron/ingest` with `Authorization: Bearer $CRON_SECRET`.

## Architecture

```
src/
  app/
    (auth)/            login, register
    (app)/             discover, projects, intelligence, distribution,
                       saved, assistant, settings, help, onboarding
    api/               REST endpoints (all validate input + enforce auth)
  components/          UI (sidebar, cards, boards, assistant)
  lib/
    auth/              scrypt, JWT sessions, org/project access guards
    matching/          deterministic scoring engine (unit-tested)
    validation.ts      Zod schemas for every input
    rate-limit.ts      per-instance fixed-window limiter
    audit.ts           append-only audit events
  services/            discovery, project, matching, intelligence,
                       campaign, saved, ai — business logic, no HTTP concerns
prisma/
  schema.prisma        24 models, indexes, soft deletes, provenance fields
  migrations/          canonical SQL migration
  seed.ts              clearly-marked development seed data
```

### Core differentiator — the matching engine

`src/lib/matching/engine.ts` is a **deterministic, transparent scoring model**: category overlap (+22), industry (+18), technology (+14), ecosystem (+14), stage compatibility (+12), growth-objective affinity (+12), audience (+4), location eligibility (+4), with negative penalties for stage/location mismatches and a hard gate that zeroes closed/expired opportunities. Every score ships with per-factor reasons — nothing is invented. Users can dismiss recommendations and leave feedback (persisted `ProjectMatch.verdict`/`feedback`).

### Data integrity principles

- Every externally-sourced record carries source name, original URL, retrieval/check timestamps, verification status and freshness state (`CURRENT`/`NEEDS_RECHECKING`/`POTENTIALLY_OUTDATED`/`EXPIRED`/`UNVERIFIED`).
- Manual opportunity submissions **require** an official source URL (enforced by Zod).
- Seed data is marked `dataOrigin: SEED` and visually badged in the UI.
- Empty states are honest — ARDOR never fabricates records, statistics, or deadlines.

### AI assistant

`src/services/ai.ts` is provider-independent and server-side only. Deterministic backend services own eligibility, dates, matching and permissions. When `AI_API_KEY` is unset, the assistant composes grounded answers directly from authorized ARDOR data (verified in acceptance TEST 11). When configured, the LLM **only rephrases retrieved data** under a strict system prompt that treats grounding data as untrusted content. The UI always labels whether an answer was deterministic or AI-generated.

### Security

- scrypt password hashing; JWT httpOnly `SameSite=Lax` cookies; `Secure` in production.
- Role-based authorization (`MEMBER`/`ADMIN`/`OWNER`) at organization and project level.
- Every API route re-verifies membership server-side — client IDs are never trusted (IDOR-safe, verified by TEST 12).
- Zod validation on all inputs; rate limiting on auth and AI endpoints.
- Secrets only via environment variables; none reach the client bundle.
- Security headers (X-Frame-Options, nosniff, referrer policy, permissions policy) in `next.config.ts`.
- Append-only `AuditEvent` trail for important actions.

## Deployment

**Vercel (recommended)**

1. Push the repo to GitHub and import into Vercel.
2. Provision managed PostgreSQL (Neon / Supabase / Vercel Postgres) and set `DATABASE_URL`.
3. Set `SESSION_SECRET` (random 32 bytes) and `NEXT_PUBLIC_APP_URL`.
4. Optionally set `AI_*` variables to enable LLM phrasing.
5. Run `npx prisma migrate deploy` against the production DB, then seed if desired.
6. Deploy. `npm run build` must pass (it does — verified).

**Self-hosted**

```bash
npm ci && npm run build && npm start   # behind a TLS-terminating proxy
```

## Acceptance tests

All 15 spec workflows verified against a running production build (see engineering report):

| # | Workflow | Status |
| - | -------- | ------ |
| 1 | Register, log in, create organization | ✅ |
| 2 | Register a project and complete its profile | ✅ |
| 3 | Discover and search projects | ✅ |
| 4 | Discover opportunities and inspect their sources | ✅ |
| 5 | Save a project or opportunity | ✅ |
| 6 | Project receives relevant opportunity recommendations | ✅ |
| 7 | Matching engine explains why an opportunity matches | ✅ |
| 8 | Monitor a competitor / followed project | ✅ |
| 9 | Create a distribution campaign | ✅ |
| 10 | Assign campaign activities and update statuses | ✅ |
| 11 | AI assistant answers using authorized ARDOR data | ✅ |
| 12 | Cross-organization private data is inaccessible | ✅ |
| 13 | Works on desktop, tablet, mobile (responsive layouts) | ✅ |
| 14 | Empty, loading, failed, success states display correctly | ✅ |
| 15 | Starts from documented setup instructions | ✅ |

## License

Proprietary — © ARDOR.
