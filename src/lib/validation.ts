import { z } from "zod";

// ───────────────────────────── Auth ─────────────────────────────────────────

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email address."),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(128)
    .regex(/[a-zA-Z]/, "Password must contain a letter.")
    .regex(/[0-9]/, "Password must contain a number."),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1, "Password is required."),
});

// ─────────────────────────── Organizations ──────────────────────────────────

export const createOrgSchema = z.object({
  name: z.string().trim().min(2).max(80),
});

export const inviteMemberSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  role: z.enum(["MEMBER", "ADMIN", "OWNER"]).default("MEMBER"),
});

// ───────────────────────────── Projects ─────────────────────────────────────

export const projectInput = z.object({
  name: z.string().trim().min(2, "Project name is required.").max(100),
  website: z.string().trim().url("Enter a valid URL (including https://).").max(255).optional().or(z.literal("")),
  shortDescription: z.string().trim().min(10, "Add at least 10 characters describing the project.").max(280),
  description: z.string().trim().max(4000).optional().or(z.literal("")),
  industry: z.string().trim().min(2).max(80),
  categories: z.array(z.string().trim().min(1).max(50)).max(6, "Pick up to 6 categories.").default([]),
  ecosystems: z.array(z.string().trim().min(1).max(50)).max(6).default([]),
  stage: z.enum(["IDEA", "EARLY_STAGE", "ESTABLISHED"]),
  technology: z.array(z.string().trim().min(1).max(40)).max(10).default([]),
  targetAudience: z.string().trim().max(120).optional().or(z.literal("")),
  growthObjective: z
    .enum(["DEVELOPER_ADOPTION", "USER_ADOPTION", "PARTNERSHIPS", "FUNDING", "BRAND_AWARENESS", "COMMUNITY_GROWTH", "MARKET_EXPANSION"])
    .optional()
    .nullable(),
  location: z.string().trim().max(80).optional().or(z.literal("")),
  launchStatus: z.enum(["pre-launch", "launched", "private-beta", "public-beta"]).optional().or(z.literal("")),
  visibility: z.enum(["private", "org", "public"]).default("private"),
  links: z
    .array(z.object({ label: z.string().trim().min(1).max(40), url: z.string().trim().url().max(255) }))
    .max(8)
    .default([]),
});

export const updateProjectSchema = projectInput;

// ─────────────────────────── Opportunities ─────────────────────────────────

export const opportunityInput = z.object({
  title: z.string().trim().min(3).max(160),
  organizer: z.string().trim().min(2).max(120),
  description: z.string().trim().min(10).max(4000),
  type: z.enum([
    "HACKATHON", "GRANT", "ACCELERATOR", "INCUBATOR", "FUNDING_PROGRAM",
    "DEVELOPER_PROGRAM", "ECOSYSTEM_INITIATIVE", "EVENT", "PARTNERSHIP_PROGRAM",
  ]),
  eligibility: z.string().trim().max(2000).optional().or(z.literal("")),
  industries: z.array(z.string().trim().min(1).max(80)).max(10).default([]),
  technologies: z.array(z.string().trim().min(1).max(60)).max(10).default([]),
  categories: z.array(z.string().trim().min(1).max(50)).max(8).default([]),
  ecosystems: z.array(z.string().trim().min(1).max(60)).max(6).default([]),
  deadline: z.string().datetime().optional().nullable(),
  applicationStatus: z.enum(["OPEN", "CLOSING_SOON", "CLOSED", "ROLLING", "UNKNOWN"]).default("UNKNOWN"),
  applyUrl: z.string().trim().url().max(255).optional().or(z.literal("")),
  sourceUrl: z.string().trim().url("A source URL is required — ARDOR never lists opportunities without provenance.").max(255),
});

// ──────────────────────────── Communities ──────────────────────────────────

export const communityInput = z.object({
  name: z.string().trim().min(2).max(120),
  platform: z.enum(["discord", "reddit", "github", "slack", "x", "forum", "telegram", "newsletter", "other"]),
  audienceType: z.enum(["developers", "founders", "designers", "researchers", "general"]),
  category: z.string().trim().min(2).max(60),
  website: z.string().trim().url().max(255).optional().or(z.literal("")),
  joinUrl: z.string().trim().url().max(255).optional().or(z.literal("")),
  summary: z.string().trim().max(1000).optional().or(z.literal("")),
  ecosystems: z.array(z.string().trim().min(1).max(60)).max(6).default([]),
});

// ──────────────────────────── Campaigns ────────────────────────────────────

export const campaignInput = z.object({
  projectId: z.string().min(1),
  name: z.string().trim().min(2, "Campaign name is required.").max(120),
  objective: z.string().trim().min(3).max(500),
  targetAudience: z.string().trim().min(2).max(200),
  status: z.enum(["DRAFT", "PLANNED", "ACTIVE", "PAUSED", "COMPLETED"]).default("DRAFT"),
  startDate: z.string().datetime().optional().nullable(),
  endDate: z.string().datetime().optional().nullable(),
  notes: z.string().trim().max(4000).optional().or(z.literal("")),
  results: z.string().trim().max(4000).optional().or(z.literal("")),
});

export const activityInput = z.object({
  title: z.string().trim().min(2).max(200),
  details: z.string().trim().max(2000).optional().or(z.literal("")),
  assigneeId: z.string().optional().nullable(),
  dueDate: z.string().datetime().optional().nullable(),
  status: z.enum(["TODO", "IN_PROGRESS", "DONE", "BLOCKED", "CANCELLED"]).default("TODO"),
  outcome: z.string().trim().max(2000).optional().or(z.literal("")),
});

export const activityStatusInput = z.object({
  status: z.enum(["TODO", "IN_PROGRESS", "DONE", "BLOCKED", "CANCELLED"]),
  outcome: z.string().trim().max(2000).optional().or(z.literal("")),
});

export const channelInput = z.object({
  projectId: z.string().min(1),
  name: z.string().trim().min(2).max(100),
  kind: z.enum(["community", "newsletter", "social", "event", "content", "direct-outreach"]),
  communityId: z.string().optional().nullable(),
  notes: z.string().trim().max(1000).optional().or(z.literal("")),
});

// ────────────────────────── Monitoring / saved ─────────────────────────────

export const competitorInput = z.object({
  projectId: z.string().min(1),
  name: z.string().trim().min(2).max(120),
  website: z.string().trim().url().max(255).optional().or(z.literal("")),
  notes: z.string().trim().max(2000).optional().or(z.literal("")),
});

export const announcementInput = z.object({
  title: z.string().trim().min(3).max(200),
  summary: z.string().trim().max(1000).optional().or(z.literal("")),
  url: z.string().trim().url().max(255).optional().or(z.literal("")),
  announcedAt: z.string().datetime(),
});

export const monitoringRuleInput = z.object({
  projectId: z.string().min(1),
  targetType: z.enum(["PROJECT", "OPPORTUNITY", "ECOSYSTEM", "COMMUNITY", "SOURCE", "COMPETITOR"]),
  targetId: z.string().optional().nullable(),
  signalTypes: z
    .array(z.enum(["OPPORTUNITY_DISCOVERED", "DEADLINE_APPROACHING", "COMPETITOR_ANNOUNCEMENT", "PROJECT_UPDATED", "ECOSYSTEM_NEWS", "SAVED_ITEM_UPDATED", "MATCH_FOUND"]))
    .min(1)
    .max(7),
  enabled: z.boolean().default(true),
});

export const saveItemInput = z.object({
  itemType: z.enum(["PROJECT", "OPPORTUNITY", "COMMUNITY", "ECOSYSTEM", "INSIGHT"]),
  refId: z.string().min(1),
  note: z.string().trim().max(500).optional().or(z.literal("")),
});

// ─────────────────────────────── AI ─────────────────────────────────────────

export const aiQuerySchema = z.object({
  projectId: z.string().optional().nullable(),
  prompt: z.string().trim().min(3, "Ask a question first.").max(1000),
});

export const matchFeedbackSchema = z.object({
  verdict: z.enum(["RECOMMENDED", "DISMISSED", "APPLIED", "SAVED"]),
  feedback: z.string().trim().max(500).optional().or(z.literal("")),
});
