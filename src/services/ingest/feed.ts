/**
 * Minimal, dependency-free RSS 2.0 / Atom reader plus URL safety checks.
 * Feed content is UNTRUSTED: tags are stripped, lengths capped, URLs validated.
 */
export type FeedItem = {
  title: string;
  url: string;
  summary: string | null;
  publishedAt: Date | null;
};

const MAX_ITEMS = 50;
const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e.charAt(0) === "#") {
  const code = e.charAt(1).toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : "";
    }
    return ENTITIES[e.toLowerCase()] ?? m;
  });
}

function cleanText(raw: string, max: number): string {
  const unwrapped = raw.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1");
  const text = decodeEntities(unwrapped).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  return text.length > max ? text.slice(0, max - 1) + "…" : text;
}

function firstTag(block: string, name: string): string | null {
  const m = new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, "i").exec(block);
  return m?.[1] ?? null;
}

function safeHttpUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  try {
    const u = new URL(decodeEntities(raw.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")).trim());
    if ((u.protocol !== "https:" && u.protocol !== "http:") || u.username || u.password) return null;
    return u.href.length <= 2000 ? u.href : null;
  } catch {
    return null;
  }
}

function atomHref(block: string): string | null {
  let fallback: string | null = null;
  for (const tag of block.match(/<link\b[^>]*>/gi) ?? []) {
    const href = /\bhref\s*=\s*["']([^"']+)["']/i.exec(tag)?.[1];
    if (!href) continue;
    const rel = /\brel\s*=\s*["']([^"']+)["']/i.exec(tag)?.[1];
    if (!rel || rel === "alternate") return href;
    fallback ??= href;
  }
  return fallback;
}

export function parseFeed(xml: string, now: Date = new Date()): FeedItem[] {
  const blocks = xml.match(/<item\b[\s\S]*?<\/item>/gi) ?? xml.match(/<entry\b[\s\S]*?<\/entry>/gi) ?? [];
  const seen = new Set<string>();
  const items: FeedItem[] = [];
  for (const b of blocks) {
    const titleRaw = firstTag(b, "title");
    const url = safeHttpUrl(firstTag(b, "link")) ?? safeHttpUrl(atomHref(b)) ?? safeHttpUrl(firstTag(b, "guid"));
    const title = titleRaw ? cleanText(titleRaw, 200) : "";
    if (!title || !url || seen.has(url)) continue;
    seen.add(url);
    const summaryRaw = firstTag(b, "description") ?? firstTag(b, "summary") ?? firstTag(b, "content");
    const summary = summaryRaw ? cleanText(summaryRaw, 500) || null : null;
    const dateRaw = firstTag(b, "pubDate") ?? firstTag(b, "published") ?? firstTag(b, "updated") ?? firstTag(b, "dc:date");
    let publishedAt: Date | null = dateRaw ? new Date(cleanText(dateRaw, 64)) : null;
    if (publishedAt && (isNaN(publishedAt.getTime()) || publishedAt.getTime() > now.getTime() + 2 * 86_400_000)) publishedAt = null;
    items.push({ title, url, summary, publishedAt });
    if (items.length >= MAX_ITEMS) break;
  }
  return items;
}

/** https only, no credentials, no odd ports, no IP literals or local hostnames. */
export function isSafeFeedUrl(input: string): boolean {
  let u: URL;
  try {
    u = new URL(input);
  } catch {
    return false;
  }
  if (u.protocol !== "https:" || u.username || u.password) return false;
  if (u.port && u.port !== "443") return false;
  const h = u.hostname.toLowerCase();
  if (h === "localhost" || h.endsWith(".localhost") || h.endsWith(".local") || h.endsWith(".internal")) return false;
  if (h.includes(":") || h.startsWith("[")) return false;
  if (/^\d+\.\d+\.\d+\.\d+$/.test(h)) return false;
  return h.includes(".");
}
