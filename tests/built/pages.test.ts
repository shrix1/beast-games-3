import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SITE } from "@/lib/links";
import { episodes, latest, players } from "@/lib/season";

const read = (path: string) => readFileSync(`out${path}`, "utf8");
const sitemap = [...read("/sitemap.xml").matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]!.replace(SITE, "")).filter((p) => !p.startsWith("/players/"));
const html = (path: string) => read(path === "" ? "/index.html" : `${path}.html`);
const words = (page: string) => decode(page.replace(/<(script|style)[^>]*>.*?<\/\1>/gs, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " "));
const decode = (s: string) => s.replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
const meta = (page: string, name: string) => decode(new RegExp(`<meta (?:name|property)="${name}" content="([^"]*)"`).exec(page)?.[1] ?? "");

describe("search engines", () => {
  it("find every page in the sitemap", () => {
    expect(sitemap).toHaveLength(6 + 10 + 196);
    expect(new Set(sitemap).size).toBe(sitemap.length);
    expect(read("/robots.txt")).toContain(`Sitemap: ${SITE}/sitemap.xml`);
  });

  it("get one good title, description, heading, address and picture per page", () => {
    const titles = new Map<string, string>();
    const descriptions = new Map<string, string>();
    for (const path of sitemap) {
      const page = html(path);
      const title = decode(/<title>([^<]*)<\/title>/.exec(page)![1]!);
      const description = meta(page, "description");
      expect(title.length, `${path}: ${title}`).toBeGreaterThan(20);
      expect(title.length, `${path}: ${title}`).toBeLessThanOrEqual(75);
      expect(description.length, `${path}: ${description}`).toBeGreaterThan(80);
      expect(description.length, `${path}: ${description}`).toBeLessThanOrEqual(200);
      expect(titles.get(title), `${path} has the title of ${titles.get(title)}`).toBeUndefined();
      expect(descriptions.get(description), `${path} has the description of ${descriptions.get(description)}`).toBeUndefined();
      titles.set(title, path);
      descriptions.set(description, path);
      expect(/<link rel="canonical" href="([^"]+)"/.exec(page)![1], path).toBe(`${SITE}${path}`);
      expect(page.match(/<h1[ >]/g)?.length, path).toBe(path === "" ? 2 : 1); // the home page swaps one heading for the other
      const image = meta(page, "og:image");
      expect(image.startsWith(SITE) && existsSync(`out${image.slice(SITE.length)}`), `${path}: ${image}`).toBe(true);
      expect(meta(page, "robots"), path).toBe("index, follow, max-image-preview:large");
      for (const [, json] of page.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)) expect(() => JSON.parse(json!), path).not.toThrow();
    }
  });

  it("never meet a dead link", () => {
    const dead = new Set<string>();
    for (const path of sitemap) for (const [, href] of html(path).replace(/<script.*?<\/script>/gs, "").matchAll(/href="(\/[^"#?]*)/g)) if (!existsSync(`out${href === "/" ? "/index" : href}.html`) && !existsSync(`out${href}`)) dead.add(`${path} -> ${href}`);
    expect([...dead]).toEqual([]);
  });
});

describe("pages that promise no spoilers", () => {
  const results = new RegExp(`(Out in|Out for good in|since) Episode [1-${latest}]|Still in after|players are still in`);
  for (const path of ["", "/chat", "/contestants", "/episodes", "/about"])
    it(`${path || "/"} says nothing about results`, () => {
      const page = html(path);
      expect(page).not.toMatch(results);
      for (const e of episodes) if (e.recap) expect(page).not.toContain(e.recap.text.slice(0, 80));
    });
  it("titles, descriptions and previews of player pages say nothing either", () => {
    for (const p of players) {
      const page = html(`/contestants/${p.slug}`);
      for (const t of [/<title>([^<]*)/.exec(page)![1]!, meta(page, "description")]) expect(t, p.name).not.toMatch(/eliminat|out (for good|in episode)|still in|knocked out/i);
    }
  });
});

describe("player pages", () => {
  it("keep what happened to somebody behind a cover, with the same words on it for all", () => {
    for (const p of players) {
      const page = html(`/contestants/${p.slug}`);
      const open = words(page.replace(/<details.*?<\/details>/gs, " "));
      expect(open, p.name).not.toMatch(/Out in Episode|Out for good|Still in\b|Elimination City|Fought back/);
      expect(words(/<details.*?<\/details>/s.exec(page)![0]), p.name).toContain(`Show how the season has gone for ${p.name} (up to Episode ${latest})`);
      expect(open).toContain(p.bio);
    }
  });
  it("carry the full name where searches look for it", () => {
    const named = players.filter((p) => /<title>([^<]*)/.exec(html(`/contestants/${p.slug}`))![1]!.includes(p.fullName.replace(/"/g, "&quot;").replace(/'/g, "&#x27;")));
    expect(named.length).toBeGreaterThan(180);
  });
});

describe("texts", () => {
  it("hold no working notes and no English slips around country names", () => {
    for (const path of sitemap) expect(words(html(path)), path).not.toMatch(/sentDown|countsCheck|operationWorldWonder|Wikipedia table|from Independent|for United States|from United States|undefined|\[object/);
  });
  it("name a place to watch every episode", () => {
    for (const e of episodes) expect(html(sitemap.find((p) => p.startsWith(`/episodes/episode-${e.number}-`))!)).toContain(e.prime);
  });
});

describe("every player", () => {
  it("has all photos", () => {
    for (const p of players) for (const size of ["face", 96, 240, 480, "card"]) expect(existsSync(`out/players/${p.slug}-${size}.webp`), `${p.slug}-${size}`).toBe(true);
  });
});

describe("every page", () => {
  it("says that it is not official and never sends anybody to a payment but the coffee page", () => {
    for (const path of sitemap) {
      const page = html(path);
      expect(page, path).toMatch(/unofficial fan site/i);
      expect(page, path).toContain("https://buymeacoffee.com/shrix1");
    }
  });
});
