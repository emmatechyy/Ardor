/**
 * ARDOR Matching Engine — deterministic, transparent scoring.
 *
 * Scores a project against an opportunity using real, explainable factors.
 * NO invented confidence numbers: every point is traceable to a factor
 * with a weight and a human-readable reason. Deterministic and unit-tested.
 */

export interface ProjectProfile {
  name: string;
  industry: string;
  stage: "IDEA" | "EARLY_STAGE" | "ESTABLISHED";
  technology: string[];
  categories: string[];
  ecosystems: string[];
  growthObjective:
    | "DEVELOPER_ADOPTION"
    | "USER_ADOPTION"
    | "PARTNERSHIPS"
    | "FUNDING"
    | "BRAND_AWARENESS"
    | "COMMUNITY_GROWTH"
    | "MARKET_EXPANSION"
    | null;
  location: string | null;
}

export interface OpportunityProfile {
  title: string;
  type:
    | "HACKATHON"
    | "GRANT"
    | "ACCELERATOR"
    | "INCUBATOR"
    | "FUNDING_PROGRAM"
    | "DEVELOPER_PROGRAM"
    | "ECOSYSTEM_INITIATIVE"
    | "EVENT"
    | "PARTNERSHIP_PROGRAM";
  eligibility: string | null;
  industries: string[];
  technologies: string[];
  categories: string[];
  ecosystems: string[];
  deadline: Date | null;
  applicationStatus: "OPEN" | "CLOSING_SOON" | "CLOSED" | "ROLLING" | "UNKNOWN";
  minStage: "IDEA" | "EARLY_STAGE" | "ESTABLISHED" | null; // null = open to all
  audienceTags: string[];
  locations: string[]; // empty = global
}

export interface MatchFactor {
  factor: string;
  weight: number; // points contributed (can be negative)
  detail: string;
}

export interface MatchResult {
  score: number; // 0..100
  reasons: MatchFactor[];
}

/** Max attainable when every positive factor fires. */
const MAX_SCORE = 100;

function includesIgnoreCase(haystack: string[], needle: string): boolean {
  const n = needle.toLowerCase().trim();
  return haystack.some((h) => h.toLowerCase().trim().includes(n) || n.includes(h.toLowerCase().trim()));
}

function overlap(a: string[], b: string[]): string[] {
  const lower = new Set(b.map((x) => x.toLowerCase().trim()));
  return a.filter((x) => lower.has(x.toLowerCase().trim()));
}

/** Which opportunity types help which growth objectives. */
const OBJECTIVE_TYPE_AFFINITY: Record<string, string[]> = {
  DEVELOPER_ADOPTION: ["HACKATHON", "DEVELOPER_PROGRAM", "EVENT", "ECOSYSTEM_INITIATIVE"],
  USER_ADOPTION: ["EVENT", "ECOSYSTEM_INITIATIVE", "PARTNERSHIP_PROGRAM"],
  PARTNERSHIPS: ["PARTNERSHIP_PROGRAM", "ECOSYSTEM_INITIATIVE", "ACCELERATOR"],
  FUNDING: ["GRANT", "FUNDING_PROGRAM", "ACCELERATOR", "INCUBATOR"],
  BRAND_AWARENESS: ["EVENT", "HACKATHON", "ECOSYSTEM_INITIATIVE"],
  COMMUNITY_GROWTH: ["ECOSYSTEM_INITIATIVE", "EVENT", "DEVELOPER_PROGRAM"],
  MARKET_EXPANSION: ["PARTNERSHIP_PROGRAM", "ECOSYSTEM_INITIATIVE", "ACCELERATOR"],
};

const STAGE_RANK = { IDEA: 0, EARLY_STAGE: 1, ESTABLISHED: 2 } as const;

/**
 * Deterministic scoring. Factors:
 *  - Category overlap (+22)
 *  - Industry overlap (+18)
 *  - Technology overlap (+14)
 *  - Ecosystem overlap (+14)
 *  - Stage compatibility (+12)
 *  - Growth-objective affinity (+12)
 *  - Audience compatibility (+4)
 *  - Location eligibility (+4)
 *  - Deadline validity (modifies: expired → ineligible)
 */
export function scoreMatch(project: ProjectProfile, opp: OpportunityProfile): MatchResult {
  const reasons: MatchFactor[] = [];
  let score = 0;

  // 1) Deadline / status hard gate — never recommend closed or expired items.
  const expired = opp.deadline ? opp.deadline.getTime() < Date.now() : false;
  if (opp.applicationStatus === "CLOSED" || (expired && opp.applicationStatus !== "ROLLING")) {
    return { score: 0, reasons: [{ factor: "availability", weight: 0, detail: "This opportunity is closed or expired." }] };
  }

  // 2) Category overlap (+22)
  const catOverlap = overlap(project.categories, opp.categories);
  if (catOverlap.length > 0) {
    const weight = catOverlap.length >= 2 ? 22 : 18;
    score += weight;
    reasons.push({
      factor: "category",
      weight,
      detail: `Matches the project's category: ${catOverlap.join(", ")}.`,
    });
  }

  // 3) Industry overlap (+18)
  const indOverlap = overlap([project.industry], opp.industries);
  if (indOverlap.length > 0) {
    score += 18;
    reasons.push({
      factor: "industry",
      weight: 18,
      detail: `Relevant to the project's industry (${project.industry}).`,
    });
  }

  // 4) Technology overlap (+14)
  const techOverlap = overlap(project.technology, opp.technologies);
  if (techOverlap.length > 0) {
    const weight = techOverlap.length >= 2 ? 14 : 11;
    score += weight;
    reasons.push({
      factor: "technology",
      weight,
      detail: `Uses overlapping technology: ${techOverlap.join(", ")}.`,
    });
  }

  // 5) Ecosystem overlap (+14)
  const ecoOverlap = overlap(project.ecosystems, opp.ecosystems);
  if (ecoOverlap.length > 0) {
    const weight = ecoOverlap.length >= 2 ? 14 : 12;
    score += weight;
    reasons.push({
      factor: "ecosystem",
      weight,
      detail: `In the project's ecosystem: ${ecoOverlap.join(", ")}.`,
    });
  }

  // 6) Stage compatibility (+12)
  if (opp.minStage) {
    if (STAGE_RANK[project.stage] >= STAGE_RANK[opp.minStage]) {
      score += 12;
      reasons.push({
        factor: "stage",
        weight: 12,
        detail: `Accepts projects at or beyond the ${opp.minStage.replace("_", " ").toLowerCase()} stage.`,
      });
    } else {
      score -= 10;
      reasons.push({
        factor: "stage",
        weight: -10,
        detail: `Targets ${opp.minStage.replace("_", " ").toLowerCase()}+ teams; your project may be too early.`,
      });
    }
  } else {
    score += 8;
    reasons.push({
      factor: "stage",
      weight: 8,
      detail: "Open to all project stages.",
    });
  }

  // 7) Growth-objective affinity (+12)
  if (project.growthObjective) {
    const affinity = OBJECTIVE_TYPE_AFFINITY[project.growthObjective] ?? [];
    if (affinity.includes(opp.type)) {
      score += 12;
      reasons.push({
        factor: "objective",
        weight: 12,
        detail: `Aligned with the project's growth objective (${project.growthObjective.replace(/_/g, " ").toLowerCase()}).`,
      });
    }
  }

  // 8) Audience compatibility (+4)
  if (project.growthObjective === "DEVELOPER_ADOPTION" && opp.audienceTags.includes("developers")) {
    score += 4;
    reasons.push({ factor: "audience", weight: 4, detail: "Targets developers, matching your audience." });
  }

  // 9) Location eligibility (+4)
  if (opp.locations.length === 0 || includesIgnoreCase(opp.locations, project.location ?? "remote")) {
    score += 4;
    reasons.push({ factor: "location", weight: 4, detail: opp.locations.length === 0 ? "Open to teams worldwide." : `Eligible in ${project.location}.` });
  } else {
    score -= 6;
    reasons.push({
      factor: "location",
      weight: -6,
      detail: `Restricted to: ${opp.locations.join(", ")}; the project's location may not qualify.`,
    });
  }

  // Closing-soon opportunities surface slightly higher (urgency tie-breaker, not fabrication).
  if (opp.deadline) {
    const days = Math.ceil((opp.deadline.getTime() - Date.now()) / 86_400_000);
    if (days >= 0 && days <= 14) {
      score += 2;
      reasons.push({ factor: "urgency", weight: 2, detail: `Deadline in ${days} day${days === 1 ? "" : "s"} — apply soon.` });
    }
  }

  return { score: Math.max(0, Math.min(MAX_SCORE, Math.round(score))), reasons };
}

/** Human-readable multi-line explanation for a match score. */
export function explainMatch(result: MatchResult): string {
  const positive = result.reasons.filter((r) => r.weight > 0);
  const negative = result.reasons.filter((r) => r.weight <= 0);
  const lines: string[] = [];
  for (const r of positive) lines.push(`+${r.weight} · ${r.detail}`);
  for (const r of negative) lines.push(`${r.weight} · ${r.detail}`);
  return lines.join("\n");
}
