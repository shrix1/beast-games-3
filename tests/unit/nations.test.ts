import { describe, expect, it } from "vitest";
import { cards, named } from "@/lib/knowledge";
import { finds, flag, nameFrom, sameName } from "@/lib/nations";
import { players } from "@/lib/season";

const get = (id: string) => players.find((p) => p.id === id)!;
const found = (query: string) => players.filter((p) => finds(p, query)).map((p) => p.id);

describe("nations as people say them", () => {
  it("are found by their everyday names, at the start of a word", () => {
    expect(found("usa")).toEqual(["us"]); // not Susana
    expect(found("UK")).toContain("gb");
    for (const [typed, id] of [["England", "gb"], ["uae", "ae"], ["Holland", "nl"], ["ivory coast", "ci"], ["Türkiye", "tr"], ["cote d'ivoire", "ci"]] as const) expect(found(typed), typed).toEqual([id]);
    expect(found("")).toHaveLength(196);
  });
  it("read well in a sentence", () => {
    expect(nameFrom(get("us"))).toBe("Dewhon from the United States");
    expect(nameFrom(get("kg"))).toBe("Kemel from Kyrgyzstan");
    expect(nameFrom(get("ru"))).toBe("Artem, an independent neutral");
  });
  it("have a flag each, but not the two neutral players", () => {
    expect(flag("kg")).toBe("🇰🇬");
    expect(players.filter((p) => flag(p.id) === "🏳️").map((p) => p.nation)).toEqual(["Independent Neutral", "Independent Neutral"]);
    expect(new Set(players.map((p) => flag(p.id))).size).toBe(195);
  });
});

describe("a face in an answer", () => {
  it("only appears next to the name of that person", () => {
    for (const p of players) for (const said of [p.name, p.fullName]) expect(sameName(said, p), said).toBe(true);
    expect(sameName("Tyler Lucas", get("tl"))).toBe(false); // the AI once linked a former winner with the code of Timor-Leste
    expect(sameName("Hanna", get("sy"))).toBe(true);
  });
});

describe("whom a conversation is about", () => {
  const ids = (text: string) => named(text).map((p) => p.id);
  it("sees names, surnames, nations and links, the last one first", () => {
    expect(ids("Compare Dewhon Gavin and Kemel's chances")).toEqual(["kg", "us"]);
    expect(ids("the player from the UK, and [Rick](player:au)")).toEqual(["au", "gb"]);
    expect(ids("Maki")).toEqual(expect.arrayContaining(["as", "et"]));
  });
  it("does not take small words for names", () => {
    expect(ids("tell us about it, will al win? me too")).toEqual([]);
    expect(ids("and Al?")).toEqual(["li"]);
  });
  it("adds the bio of those people only", () => {
    expect(cards("Who is Kemel?", 5)).toContain(get("kg").bio);
    expect(cards("Who is Kemel?", 5)).not.toContain(get("ge").bio);
    expect(cards("What happened in Episode 3?", 5)).toBe("");
    expect(cards(players.map((p) => p.name).join(" "), 5).match(/code [a-z]{2}\)/g)).toHaveLength(6);
  });
  it("says where they stand for this visitor, because the AI once took Murad for still in", () => {
    expect(cards("Is Murad still in?", 5)).toContain("OUT of the game after Episode 5 (Out in Episode 5, The Cube)");
    expect(cards("Is Murad still in?", 4)).toContain("still in the game after Episode 4");
    expect(cards("Is Dewhon still in?", 2)).toContain("in Elimination City, may still come back after Episode 2");
    expect(cards("Is Murad still in?", 0)).not.toMatch(/Episode|still|OUT/);
  });
});
