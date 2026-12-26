import { describe, expect, it } from "vitest";
import { mentions } from "@/lib/mentions";
import { players } from "@/lib/season";

const find = (id: string) => players.find((p) => p.id === id)!;

describe("what the recaps say about a player", () => {
  it("finds a player with a name of their own", () => {
    const turbo = mentions(find("tr"));
    expect(turbo.length).toBeGreaterThan(1);
    expect(turbo.every((m) => m.text.includes("Turbo"))).toBe(true);
  });
  it("does not mix up two players with the same first name", () => {
    for (const p of players.filter((p) => players.some((q) => q !== p && q.name === p.name))) for (const m of mentions(p)) expect(m.text, p.nation).toContain(p.nation);
  });
});
