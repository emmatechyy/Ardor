import { describe, it, expect } from "vitest";
import { parseFeed, isSafeFeedUrl } from "./feed";

const NOW = new Date("2026-12-15T00:00:00Z");

describe("parseFeed", () => {
  it("parses RSS items, strips markup and decodes entities", () => {
    const xml = `<rss><channel><item><title><![CDATA[Arc &amp; Friends]]></title>
      <link>https://example.com/a</link><description>&lt;p&gt;Hello &lt;b&gt;world&lt;/b&gt;&lt;/p&gt;</description>
      <pubDate>Tue, 15 Sep 2026 12:00:00 GMT</pubDate></item></channel></rss>`;
    const [item] = parseFeed(xml, NOW);
    expect(item.title).toBe("Arc & Friends");
    expect(item.url).toBe("https://example.com/a");
    expect(item.summary).toBe("Hello world");
    expect(item.publishedAt?.toISOString()).toBe("2026-09-15T12:00:00.000Z");
  });

  it("parses Atom entries using the alternate link", () => {
    const xml = `<feed><entry><title>Launch</title><link rel="self" href="https://example.com/self"/>
      <link rel="alternate" href="https://example.com/post"/><updated>2026-09-16T00:00:00Z</updated></entry></feed>`;
    const [item] = parseFeed(xml, NOW);
    expect(item.url).toBe("https://example.com/post");
  });

  it("drops unsafe links, duplicates and untitled items; nulls far-future dates", () => {
    const xml = `<rss><channel>
      <item><title>Bad</title><link>javascript:alert(1)</link></item>
      <item><title>Dup</title><link>https://e.com/x</link></item>
      <item><title>Dup again</title><link>https://e.com/x</link></item>
      <item><link>https://e.com/notitle</link></item>
      <item><title>Future</title><link>https://e.com/f</link><pubDate>Mon, 01 Jan 2040 00:00:00 GMT</pubDate></item>
    </channel></rss>`;
    const items = parseFeed(xml, NOW);
    expect(items.map((i) => i.url)).toEqual(["https://e.com/x", "https://e.com/f"]);
    expect(items[1].publishedAt).toBeNull();
  });
});

describe("isSafeFeedUrl", () => {
  it("accepts public https hosts", () => {
    expect(isSafeFeedUrl("https://www.example.com/feed.xml")).toBe(true);
  });
  it.each([
    "http://example.com/feed", "https://localhost/feed", "https://127.0.0.1/feed",
    "https://10.0.0.5/feed", "https://[::1]/feed", "https://user:pw@example.com/feed",
    "https://example.com:8443/feed", "https://printer.local/feed", "not a url",
  ])("rejects %s", (u) => expect(isSafeFeedUrl(u)).toBe(false));
});
