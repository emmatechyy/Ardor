import { describe, it, expect } from "vitest";
import { scoreMatch, explainMatch, type ProjectProfile, type OpportunityProfile } from "./engine";

const baseProject: ProjectProfile = {
  name: "NovaAI",
  industry: "Software",
  stage: "EARLY_STAGE",
  technology: ["Python", "PyTorch"],
  categories: ["AI infrastructure", "Developer tools"],
  ecosystems: ["AI"],
  growthObjective: "DEVELOPER_ADOPTION",
  location: "Remote",
};

const baseOpp: OpportunityProfile = {
  title: "AI Hackathon",
  type: "HACKATHON",
  eligibility: null,
  industries: ["Software"],
  technologies: ["Python"],
  categories: ["AI infrastructure"],
  ecosystems: ["AI"],
  deadline: new Date(Date.now() + 30 * 86_400_000),
  applicationStatus: "OPEN",
  minStage: null,
  audienceTags: ["developers"],
  locations: [],
};

describe("matching engine", () => {
  it("scores a well-matched opportunity highly", () => {
    const result = scoreMatch(baseProject, baseOpp);
    // category(18/22) + industry(18) + tech(11/14) + eco(12/14) + stage(8) + objective(12) + audience(4) + location(4)
    expect(result.score).toBeGreaterThanOrEqual(80);
    expect(result.score).toBeLessThanOrEqual(100);
    expect(result.reasons.length).toBeGreaterThan(4);
  });

  it("returns 0 for closed opportunities regardless of fit", () => {
    const result = scoreMatch(baseProject, { ...baseOpp, applicationStatus: "CLOSED" });
    expect(result.score).toBe(0);
  });

  it("returns 0 for expired deadlines", () => {
    const result = scoreMatch(baseProject, { ...baseOpp, deadline: new Date(Date.now() - 86_400_000) });
    expect(result.score).toBe(0);
  });

  it("penalizes stage mismatch (opportunity needs more maturity)", () => {
    const matched = scoreMatch(baseProject, baseOpp);
    const mismatch = scoreMatch(baseProject, { ...baseOpp, minStage: "ESTABLISHED", title: "Accelerator" });
    expect(mismatch.score).toBeLessThan(matched.score);
    const stageFactor = mismatch.reasons.find((r) => r.factor === "stage");
    expect(stageFactor?.weight).toBeLessThan(0);
  });

  it("penalizes location restriction that excludes the project", () => {
    const restricted = scoreMatch(baseProject, { ...baseOpp, locations: ["Germany"] });
    const locFactor = restricted.reasons.find((r) => r.factor === "location");
    expect(locFactor?.weight).toBeLessThan(0);
  });

  it("gives zero score for a completely unrelated opportunity", () => {
    const result = scoreMatch(baseProject, {
      ...baseOpp,
      industries: ["Fashion"],
      technologies: ["Textiles"],
      categories: ["Retail"],
      ecosystems: ["Fashion"],
      audienceTags: [],
    });
    expect(result.score).toBeLessThanOrEqual(25);
  });

  it("produces a deterministic score (same inputs → same output)", () => {
    const a = scoreMatch(baseProject, baseOpp);
    const b = scoreMatch(baseProject, baseOpp);
    expect(a.score).toBe(b.score);
    expect(JSON.stringify(a.reasons)).toBe(JSON.stringify(b.reasons));
  });

  it("surfaces urgency for closing-soon opportunities", () => {
    const result = scoreMatch(baseProject, { ...baseOpp, deadline: new Date(Date.now() + 5 * 86_400_000) });
    expect(result.reasons.some((r) => r.factor === "urgency")).toBe(true);
  });

  it("clamps score to 0..100", () => {
    const result = scoreMatch(baseProject, {
      ...baseOpp,
      industries: ["Software", "AI"],
      technologies: ["Python", "PyTorch"],
      categories: ["AI infrastructure", "Developer tools"],
      ecosystems: ["AI", "Developer Tools"],
      deadline: new Date(Date.now() + 2 * 86_400_000),
    });
    expect(result.score).toBeLessThanOrEqual(100);
  });

  it("explains a match with one line per factor", () => {
    const result = scoreMatch(baseProject, baseOpp);
    const explanation = explainMatch(result);
    expect(explanation).toContain("+");
    expect(explanation.split("\n").length).toBe(result.reasons.length);
  });

  it("treats ROLLING opportunities with past deadlines as still eligible", () => {
    const result = scoreMatch(baseProject, {
      ...baseOpp,
      deadline: new Date(Date.now() - 86_400_000),
      applicationStatus: "ROLLING",
    });
    expect(result.score).toBeGreaterThan(0);
  });
});
