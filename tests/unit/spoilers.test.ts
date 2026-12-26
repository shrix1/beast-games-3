import { describe, expect, it } from "vitest";
import seasonJson from "@/data/season.json";
import { ideas } from "@/lib/ideas";
import { cards, knowledge } from "@/lib/knowledge";
import { episodes, latest, levels, players, statusAt, viewAt } from "@/lib/season";

const sentences = (text: string) => text.split(/(?<=[.!?])\s+/).filter((s) => s.length > 40);

describe("nothing after the visitor's episode gets out", () => {
  for (const level of levels) {
    const board = JSON.stringify(viewAt(level));
    const everyone = players.map((p) => cards(p.fullName, level)).join("");
    const notes = `${knowledge(level)}${everyone}${ideas(level, 9).join(" ")}`;

    it(`level ${level}: no later recap, game or fact`, () => {
      for (const e of episodes.filter((e) => e.number > level && e.recap)) {
        for (const s of sentences(e.recap!.text)) expect(notes, `Episode ${e.number}`).not.toContain(s);
        for (const g of e.recap!.games) for (const t of [g.result, g.money]) if (t.length > 20) expect(notes).not.toContain(t);
      }
      for (const f of seasonJson.facts as { fact: string; episode: number }[]) if (f.episode > level) expect(notes).not.toContain(f.fact);
    });

    it(`level ${level}: no later exit, return or story`, () => {
      for (const text of [board, notes]) {
        const named = [...text.matchAll(/(?:Out in|since|City in) Episode (\d+)/g)].map((m) => Number(m[1]));
        expect(Math.max(0, ...named)).toBeLessThanOrEqual(level);
      }
      for (const p of players) for (const j of p.journey) if (j.episode > level) for (const text of [board, notes]) expect(text, p.name).not.toContain(j.what);
    });

    it(`level ${level}: a story is never a hint`, () => {
      // either everybody still in has one, or nobody does
      const left = viewAt(level).players.filter((p) => p.status !== "out");
      expect([0, left.length]).toContain(left.filter((p) => p.journey.length).length);
    });
  }

  it("everybody has a bio of about the same length, so having one says nothing", () => {
    for (const p of players) {
      const n = p.bio.split(/\s+/).length;
      expect(n, p.name).toBeGreaterThanOrEqual(25);
      expect(n, p.name).toBeLessThanOrEqual(50);
      expect(p.bio, p.name).not.toMatch(/eliminat|knocked out|still in the game|finalist this/i);
    }
  });
  it("a visitor who has not started sees 196 players and no result at all", () => {
    const view = viewAt(0);
    expect(view.counts).toEqual({ in: 196, city: 0, out: 0 });
    expect(view.players.every((p) => p.fate === "" && !p.journey.length)).toBe(true);
  });
});

describe("the season adds up", () => {
  it("has 196 players, each with an own code, address and nation", () => {
    expect(players).toHaveLength(196);
    expect(new Set(players.map((p) => p.id)).size).toBe(196);
    expect(new Set(players.map((p) => p.slug)).size).toBe(196);
    expect(players.every((p) => /^[a-z]{2}$/.test(p.id) && /^[a-z0-9-]+$/.test(p.slug))).toBe(true);
  });
  it("agrees with the numbers shown on screen at the end of every episode", () => {
    // [main game, Elimination City, out for good], as reported by the recaps; add a row with every new episode
    const shown: Record<number, [number, number, number]> = { 1: [96, 100, 0], 2: [48, 148, 0], 3: [24, 95, 77], 4: [24, 30, 142], 5: [22, 0, 174] };
    for (let n = 1; n <= latest; n++) {
      const { counts } = viewAt(n);
      expect([counts.in, counts.city, counts.out], `end of Episode ${n}`).toEqual(shown[n]);
    }
  });
  it("never lets anybody leave before they were sent down, or return without leaving", () => {
    for (const p of players) {
      if (p.returned) expect(p.sentDown, p.name).not.toBeNull();
      if (p.out && p.sentDown) expect(p.out.episode, p.name).toBeGreaterThanOrEqual(p.sentDown.episode);
      if (p.out && p.returned) expect(p.out.episode, p.name).toBeGreaterThanOrEqual(p.returned);
    }
  });
  it("has nobody in Elimination City who is also out", () => {
    for (const level of levels) for (const p of players) if (p.out && p.out.episode <= level) expect(statusAt(p, level)).toBe("out");
  });
  it("lists the episodes in order, with the newest recap last", () => {
    expect(episodes.map((e) => e.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(episodes.slice(0, latest).every((e) => e.recap)).toBe(true);
    expect(episodes.every((e) => e.teaser.length > 20)).toBe(true);
  });
});
