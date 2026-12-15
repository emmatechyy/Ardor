import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { audit } from "@/lib/audit";
import { env } from "@/lib/env";
import { isSafeFeedUrl, parseFeed } from "./feed";

/**
 * Scheduled ingestion (phase 1): reads RSS/Atom feeds listed as enabled
 * `Integration` rows (kind "rss") and stores items as `EcosystemUpdate`
 * records with full provenance. Official sources are VERIFIED; everything
 * else stays UNVERIFIED. Nothing is ever deleted.
 */

const MAX_BYTES = 1_000_000;
const TIMEOUT_MS = 10_000;
const MAX_REDIRECTS = 3;

const configSchema = z.object({
  url: z.string().url().nullish(),
  ecosystemSlug: z.string().min(1),
  trust: z.enum(["official", "third_party"]).default("third_party"),
});

export type IngestResult = {
  integration: string;
  status: "ok" | "error" | "unconfigured";
  created: number;
  updated: number;
  error?: string;
};

async function readCapped(res: Response): Promise<string> {
  const reader = res.body?.getReader();
  if (!reader) return "";
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_BYTES) {
      await reader.cancel();
      throw new Error("response too large");
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks).toString("utf8");
}

async function fetchFeed(startUrl: string): Promise<string> {
  let url = startUrl;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    if (!isSafeFeedUrl(url)) throw new Error("unsafe feed url");
    const res = await fetch(url, {
      redirect: "manual",
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: {
        "user-agent": `ARDOR-ingest/0.1 (+${env.appUrl})`,
        accept: "application/rss+xml, application/atom+xml, application/xml;q=0.9, text/xml;q=0.8",
      },
    });
    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.get("location");
      if (!loc) throw new Error("redirect without location");
      url = new URL(loc, url).href;
      continue;
    }
    if (!res.ok) throw new Error(`http ${res.status}`);
    return readCapped(res);
  }
  throw new Error("too many redirects");
}

export async function runIngestion(): Promise<IngestResult[]> {
  const integrations = await prisma.integration.findMany({ where: { enabled: true, kind: "rss" } });
  const results: IngestResult[] = [];

  for (const integ of integrations) {
    const result: IngestResult = { integration: integ.name, status: "ok", created: 0, updated: 0 };
    try {
      const cfg = configSchema.safeParse(integ.config);
      if (!cfg.success || !cfg.data.url || !integ.sourceId) {
        result.status = "unconfigured";
      } else {
        const ecosystem = await prisma.ecosystem.findFirst({ where: { slug: cfg.data.ecosystemSlug, deletedAt: null } });
        if (!ecosystem) throw new Error(`ecosystem "${cfg.data.ecosystemSlug}" not found`);

        const items = parseFeed(await fetchFeed(cfg.data.url));
        const now = new Date();
        const existing = new Set(
          (await prisma.ecosystemUpdate.findMany({
            where: { sourceId: integ.sourceId, url: { in: items.map((i) => i.url) } },
            select: { url: true },
          })).map((e) => e.url),
        );
        const verification = cfg.data.trust === "official" ? "VERIFIED" : "UNVERIFIED";

        for (const item of items) {
          await prisma.ecosystemUpdate.upsert({
            where: { sourceId_url: { sourceId: integ.sourceId, url: item.url } },
            create: {
              ecosystemId: ecosystem.id,
              sourceId: integ.sourceId,
              title: item.title,
              summary: item.summary,
              url: item.url,
              publishedAt: item.publishedAt,
              dataOrigin: "INGESTED",
              freshness: "CURRENT",
              verification,
              sourceRetrievedAt: now,
              lastCheckedAt: now,
            },
            // Never overwrite verification: a reviewer may have set DISPUTED.
            update: { title: item.title, summary: item.summary, publishedAt: item.publishedAt, freshness: "CURRENT", lastCheckedAt: now },
          });
          if (existing.has(item.url)) result.updated++;
          else result.created++;
        }
      }
    } catch (e) {
      result.status = "error";
      result.error = e instanceof Error ? e.message.slice(0, 200) : "unknown error";
      console.error("[ingest] failed:", integ.name, e);
    }

    await prisma.integration.update({ where: { id: integ.id }, data: { lastRunAt: new Date(), lastStatus: result.status } });
    await audit({ action: "ingest.run", entityType: "Integration", entityId: integ.id, metadata: { ...result } });
    results.push(result);
  }
  return results;
}
