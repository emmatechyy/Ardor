import { z } from "zod";

/** Central environment access. Never import process.env directly elsewhere. */
function optional(key: string): string | undefined {
  const v = process.env[key];
  return v && v.length > 0 ? v : undefined;
}

export const env = {
  get databaseUrl(): string {
    const url = optional("DATABASE_URL");
    if (!url) throw new Error("DATABASE_URL is not set. See .env.example.");
    return url;
  },
  get sessionSecret(): string {
    const s = optional("SESSION_SECRET");
    if (!s) throw new Error("SESSION_SECRET is not set. See .env.example.");
    return s;
  },
  get appUrl(): string {
    return optional("NEXT_PUBLIC_APP_URL") ?? "http://localhost:3000";
  },
  /** Shared secret for the scheduled ingestion endpoint. Undefined (disabled) if unset or too short. */
  get cronSecret(): string | undefined {
    const s = optional("CRON_SECRET");
    return s && s.length >= 16 ? s : undefined;
  },
  get isProd(): boolean {
    return process.env.NODE_ENV === "production";
  },
  ai: {
    get baseUrl(): string | undefined { return optional("AI_BASE_URL"); },
    get apiKey(): string | undefined { return optional("AI_API_KEY"); },
    get model(): string { return optional("AI_MODEL") ?? "gpt-4o-mini"; },
    get provider(): string { return optional("AI_PROVIDER") ?? "none"; },
    get configured(): boolean {
      return Boolean(optional("AI_API_KEY") && optional("AI_BASE_URL"));
    },
  },
};

export const envShape = z.object({
  DATABASE_URL: z.string().min(1),
  SESSION_SECRET: z.string().min(16),
});
