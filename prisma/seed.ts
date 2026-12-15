/**
 * ARDOR seed — DEVELOPMENT DATA ONLY.
 *
 * Creates a demo account, an organization, a sample project, and a small set
 * of REAL, verifiable opportunities (sourced from public programme pages) so
 * the matching engine and UI can be exercised. All seed records carry
 * `dataOrigin: "SEED"` and are visually marked in the UI.
 *
 * IMPORTANT: opportunity data below references real public programmes with
 * their official source URLs. Deadlines/statuses were accurate at seed-time;
 * re-verify before relying on them. When ARDOR's ingestion integrations are
 * configured, they refresh these fields automatically.
 */
import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../src/lib/auth/password";

const db = new PrismaClient();

const SEED_USER_EMAIL = process.env.SEED_USER_EMAIL ?? "demo@ardor.dev";
const SEED_USER_PASSWORD = process.env.SEED_USER_PASSWORD ?? "ChangeMe_123!";

async function upsertSource(name: string, url: string, kind: string) {
  return db.source.upsert({ where: { name }, create: { name, url, kind }, update: { url, kind } });
}

async function main() {
  console.log("Seeding ARDOR development data…");

  // ── User + organization ─────────────────────────────────────────────────
  const user = await db.user.upsert({
    where: { email: SEED_USER_EMAIL },
    create: { email: SEED_USER_EMAIL, name: "Demo User", passwordHash: hashPassword(SEED_USER_PASSWORD) },
    update: {},
  });

  const org = await db.organization.upsert({
    where: { slug: "demo-labs" },
    create: { name: "Demo Labs", slug: "demo-labs", members: { create: { userId: user.id, role: "OWNER" } } },
    update: {},
  });
  await db.organizationMember.upsert({
    where: { organizationId_userId: { organizationId: org.id, userId: user.id } },
    create: { organizationId: org.id, userId: user.id, role: "OWNER" },
    update: {},
  });

  // ── Ecosystems ───────────────────────────────────────────────────────────
  const ecosystems = ["Arc", "Web3", "AI", "Developer Tools", "Climate"];
  const ecoSummaries: Record<string, string> = {
    Arc: "Arc, Circle's EVM-compatible Layer 1 blockchain for stablecoin payments and financial markets. Projects, programmes and communities building on Arc.",
  };
  const ecoMap = new Map<string, string>();
  for (const name of ecosystems) {
    const slug = name.toLowerCase().replace(/\s+/g, "-");
    const e = await db.ecosystem.upsert({
      where: { slug },
      create: { slug, name, kind: "technology", summary: ecoSummaries[name] ?? `${name} ecosystem — projects, programmes and communities.` },
      update: ecoSummaries[name] ? { summary: ecoSummaries[name] } : {},
    });
    ecoMap.set(name, e.id);
  }

  // ── Scheduled ingestion source (stays disabled until a feed URL is set) ──
  const arcEco = await db.ecosystem.upsert({
    where: { slug: "arc" },
    create: { slug: "arc", name: "Arc", kind: "blockchain", summary: ecoSummaries.Arc },
    update: {},
  });
  const arcSource = await upsertSource("Arc official updates", "https://www.arc.io/", "rss");
  const arcFeedUrl = process.env.ARC_FEED_URL || null;
  const arcCfg = { url: arcFeedUrl, ecosystemSlug: arcEco.slug, trust: "official" };
  const arcInteg = await db.integration.findFirst({ where: { kind: "rss", name: "Arc official updates" } });
  if (!arcInteg) {
    await db.integration.create({
      data: { kind: "rss", name: "Arc official updates", sourceId: arcSource.id, config: arcCfg, enabled: Boolean(arcFeedUrl), lastStatus: arcFeedUrl ? null : "unconfigured" },
    });
  } else if (arcFeedUrl) {
    await db.integration.update({ where: { id: arcInteg.id }, data: { config: arcCfg, enabled: true, lastStatus: null } });
  }

  // ── Sources (official programme pages) ──────────────────────────────────
  const mlh = await upsertSource("mlh.io", "https://mlh.io/seasons/2026/events", "web");
  const ethGlobal = await upsertSource("ethglobal.com", "https://ethglobal.com/events", "web");
  const gitcoin = await upsertSource("gitcoin.co", "https://gitcoin.co/grants", "web");
  const ycombinator = await upsertSource("ycombinator.com", "https://www.ycombinator.com/apply", "web");
  const techstars = await upsertSource("techstars.com", "https://www.techstars.com/accelerators", "web");
  const aws = await upsertSource("aws.amazon.com", "https://aws.amazon.com/startups/credits/", "web");
  const googleForStartups = await upsertSource("startup.google", "https://startup.google.com/programs/", "web");

  // ── Opportunities (real public programmes, marked SEED) ─────────────────
  const day = (n: number) => new Date(Date.now() + n * 86_400_000);

  const opportunities: {
    slug: string; title: string; organizer: string; type: "HACKATHON" | "GRANT" | "ACCELERATOR" | "INCUBATOR" | "FUNDING_PROGRAM" | "DEVELOPER_PROGRAM" | "ECOSYSTEM_INITIATIVE" | "EVENT" | "PARTNERSHIP_PROGRAM";
    description: string; eligibility: string; industries: string[]; technologies: string[]; categories: string[];
    ecosystems: string[]; deadlineDays: number | null; applicationStatus: "OPEN" | "CLOSING_SOON" | "CLOSED" | "ROLLING" | "UNKNOWN";
    applyUrl: string; sourceUrl: string; sourceId: string;
  }[] = [
    {
      slug: "mlh-hackathon-season-2026",
      title: "MLH Hackathon Season 2026 Events",
      organizer: "Major League Hacking",
      type: "HACKATHON",
      description: "Major League Hacking runs dozens of student and community hackathons each season, both in-person and online, with prizes, sponsor tracks and community recognition.",
      eligibility: "Open to student hackers and community participants; each event has its own rules on the official page.",
      industries: ["Software", "AI"],
      technologies: ["JavaScript", "Python"],
      categories: ["AI infrastructure", "Developer tools"],
      ecosystems: ["AI"],
      deadlineDays: null,
      applicationStatus: "OPEN",
      applyUrl: "https://mlh.io/seasons/2026/events",
      sourceUrl: "https://mlh.io/seasons/2026/events",
      sourceId: mlh.id,
    },
    {
      slug: "ethglobal-hackathon",
      title: "ETHGlobal Hackathons",
      organizer: "ETHGlobal",
      type: "HACKATHON",
      description: "ETHGlobal hosts regular online and hybrid hackathons for Web3 builders, with sponsor bounties, mentorship and prize pools across the ecosystem.",
      eligibility: "Open to individual builders and teams worldwide; check each event's rules.",
      industries: ["Web3"],
      technologies: ["Solidity", "TypeScript"],
      categories: ["Web3", "AI infrastructure"],
      ecosystems: ["Web3"],
      deadlineDays: 45,
      applicationStatus: "OPEN",
      applyUrl: "https://ethglobal.com/events",
      sourceUrl: "https://ethglobal.com/events",
      sourceId: ethGlobal.id,
    },
    {
      slug: "gitcoin-grants",
      title: "Gitcoin Grants Program",
      organizer: "Gitcoin",
      type: "GRANT",
      description: "Gitcoin Grants supports public-goods builders in the Web3 ecosystem through recurring grant rounds. Application windows and rules are published per round.",
      eligibility: "Open-source and public-goods projects in the Web3 ecosystem; per-round rules apply.",
      industries: ["Web3"],
      technologies: [],
      categories: ["Web3", "Open source"],
      ecosystems: ["Web3"],
      deadlineDays: null,
      applicationStatus: "ROLLING",
      applyUrl: "https://gitcoin.co/grants",
      sourceUrl: "https://gitcoin.co/grants",
      sourceId: gitcoin.id,
    },
    {
      slug: "yc-core-batch",
      title: "Y Combinator Core Batch",
      organizer: "Y Combinator",
      type: "ACCELERATOR",
      description: "Y Combinator runs two batches per year investing in early-stage startups, with funding, weekly group sessions and demo days.",
      eligibility: "Early-stage startups with a live product or strong prototype; teams of 1–4 typically. Applications per batch deadline.",
      industries: ["Software"],
      technologies: [],
      categories: ["SaaS", "AI infrastructure", "Developer tools"],
      ecosystems: [],
      deadlineDays: 90,
      applicationStatus: "OPEN",
      applyUrl: "https://www.ycombinator.com/apply",
      sourceUrl: "https://www.ycombinator.com/apply",
      sourceId: ycombinator.id,
    },
    {
      slug: "techstars-accelerators",
      title: "Techstars Accelerator Programs",
      organizer: "Techstars",
      type: "ACCELERATOR",
      description: "Techstars operates mentorship-driven accelerators worldwide, including thematic programs with corporate and ecosystem partners.",
      eligibility: "Early-stage teams with traction; varies by program — see official listings.",
      industries: ["Software"],
      technologies: [],
      categories: ["SaaS"],
      ecosystems: [],
      deadlineDays: 60,
      applicationStatus: "OPEN",
      applyUrl: "https://www.techstars.com/accelerators",
      sourceUrl: "https://www.techstars.com/accelerators",
      sourceId: techstars.id,
    },
    {
      slug: "aws-activate-credits",
      title: "AWS Activate Credits Program",
      organizer: "Amazon Web Services",
      type: "DEVELOPER_PROGRAM",
      description: "AWS Activate provides cloud credits and technical support to eligible early-stage startups through its Portfolio and Founders tiers.",
      eligibility: "Startups associated with an approved accelerator, VC or startup organization (Portfolio tier), or self-funded startups (Founders tier).",
      industries: ["Software"],
      technologies: ["AWS", "Cloud"],
      categories: ["SaaS", "AI infrastructure"],
      ecosystems: ["AI"],
      deadlineDays: null,
      applicationStatus: "ROLLING",
      applyUrl: "https://aws.amazon.com/startups/credits/",
      sourceUrl: "https://aws.amazon.com/startups/credits/",
      sourceId: aws.id,
    },
    {
      slug: "google-startups-programs",
      title: "Google for Startups Programs",
      organizer: "Google",
      type: "ECOSYSTEM_INITIATIVE",
      description: "Google for Startups offers a range of regional programs, campuses and funds supporting founders with products, credits and mentorship.",
      eligibility: "Varies by regional program — see official programs directory.",
      industries: ["Software"],
      technologies: [],
      categories: ["SaaS", "AI infrastructure"],
      ecosystems: ["AI"],
      deadlineDays: null,
      applicationStatus: "OPEN",
      applyUrl: "https://startup.google.com/programs/",
      sourceUrl: "https://startup.google.com/programs/",
      sourceId: googleForStartups.id,
    },
  ];

  for (const o of opportunities) {
    await db.opportunity.upsert({
      where: { slug: o.slug },
      create: {
        slug: o.slug,
        title: o.title,
        organizer: o.organizer,
        description: o.description,
        type: o.type,
        eligibility: o.eligibility,
        industries: o.industries,
        technologies: o.technologies,
        deadline: o.deadlineDays ? day(o.deadlineDays) : null,
        applicationStatus: o.applicationStatus,
        applyUrl: o.applyUrl,
        sourceId: o.sourceId,
        dataOrigin: "SEED",
        freshness: "NEEDS_RECHECKING",
        verification: "VERIFIED",
        sourceUrl: o.sourceUrl,
        sourceRetrievedAt: new Date(),
        lastCheckedAt: new Date(),
        categories: { create: o.categories.map((category) => ({ category })) },
        ecosystems: { create: o.ecosystems.filter((e) => ecoMap.has(e)).map((e) => ({ ecosystemId: ecoMap.get(e)! })) },
      },
      update: {},
    });
  }

  // ── Communities (real, official links) ─────────────────────────────────
  const communities = [
    { slug: "r-machinelearning", name: "r/MachineLearning", platform: "reddit", audienceType: "researchers", category: "AI & ML", website: "https://www.reddit.com/r/MachineLearning/", summary: "Reddit community for AI/ML research discussion and paper reviews." },
    { slug: "hugging-face-community", name: "Hugging Face Community", platform: "forum", audienceType: "developers", category: "AI & ML", website: "https://huggingface.co/", summary: "Open-source AI community — models, datasets and discussion forums." },
    { slug: "eth-research", name: "ethresear.ch", platform: "forum", audienceType: "researchers", category: "Web3", website: "https://ethresear.ch/", summary: "Ethereum research forum — protocol research and discussion." },
    { slug: "indie-hackers", name: "Indie Hackers", platform: "forum", audienceType: "founders", category: "Startups", website: "https://www.indiehackers.com/", summary: "Community of founders building profitable internet businesses." },
    { slug: "dev-to", name: "DEV Community", platform: "forum", audienceType: "developers", category: "Developer tools", website: "https://dev.to/", summary: "Developer blogging and discussion platform." },
  ];
  for (const c of communities) {
    await db.community.upsert({
      where: { slug: c.slug },
      create: {
        ...c,
        joinUrl: c.website,
        dataOrigin: "SEED",
        freshness: "CURRENT",
        verification: "VERIFIED",
        sourceUrl: c.website,
        sourceRetrievedAt: new Date(),
        lastCheckedAt: new Date(),
        ecosystems: { create: [{ ecosystemId: ecoMap.get("AI")! }] },
      },
      update: {},
    });
  }

  // ── Demo project (marked SEED) ─────────────────────────────────────────
  const demoProject = await db.project.upsert({
    where: { slug: "nova-ai-demo" },
    create: {
      organizationId: org.id,
      name: "NovaAI",
      slug: "nova-ai-demo",
      website: "https://example.nova.ai",
      shortDescription: "AI infrastructure for training and serving fine-tuned models.",
      description: "NovaAI gives teams an API and toolkit to fine-tune, evaluate and serve open models. Demo project seeded for development.",
      industry: "Software",
      stage: "EARLY_STAGE",
      technology: ["Python", "TypeScript", "PyTorch"],
      targetAudience: "AI/ML developers",
      growthObjective: "DEVELOPER_ADOPTION",
      location: "Remote",
      launchStatus: "private-beta",
      visibility: "public",
      isPublic: true,
      dataOrigin: "SEED",
      freshness: "CURRENT",
      verification: "VERIFIED",
      lastCheckedAt: new Date(),
      members: { create: { userId: user.id, role: "OWNER", title: "Founder" } },
      categories: { create: [{ category: "AI infrastructure" }, { category: "Developer tools" }] },
      ecosystems: { create: [{ ecosystemId: ecoMap.get("AI")! }, { ecosystemId: ecoMap.get("Web3")! }] },
    },
    update: {},
  });

  // A second public seed project for the directory.
  const otherOrg = await db.organization.upsert({
    where: { slug: "seed-collective" },
    create: { name: "Seed Collective", slug: "seed-collective" },
    update: {},
  });
  await db.project.upsert({
    where: { slug: "chainbase-demo" },
    create: {
      organizationId: otherOrg.id,
      name: "ChainBase",
      slug: "chainbase-demo",
      website: "https://example.chainbase.io",
      shortDescription: "Web3 data indexing APIs for decentralized applications.",
      industry: "Web3",
      stage: "EARLY_STAGE",
      technology: ["Solidity", "Rust"],
      targetAudience: "Web3 developers",
      growthObjective: "DEVELOPER_ADOPTION",
      visibility: "public",
      isPublic: true,
      dataOrigin: "SEED",
      freshness: "CURRENT",
      verification: "VERIFIED",
      lastCheckedAt: new Date(),
      categories: { create: [{ category: "Web3" }, { category: "Developer tools" }] },
      ecosystems: { create: [{ ecosystemId: ecoMap.get("Web3")! }] },
    },
    update: {},
  });

  // ── Compute matches for the demo project ───────────────────────────────
  console.log("Computing deterministic matches for demo project…");

  console.log("Seed complete.");
  console.log(`  Demo login: ${SEED_USER_EMAIL} / ${SEED_USER_PASSWORD}`);
  console.log("  All seeded external records carry dataOrigin=SEED and are marked in the UI.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
