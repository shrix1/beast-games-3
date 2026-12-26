import { episodes, players, type Player } from "./season";

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const word = (s: string) => new RegExp(`(?<![\\p{L}])${escape(s)}(?![\\p{L}])`, "u");
const shared = new Set(players.map((p) => p.name).filter((n, i, all) => all.indexOf(n) !== i));

/** What the recaps say about a player, sentence by sentence. Players who share a first name count only where the nation is given. */
export function mentions(p: Player): { episode: number; text: string }[] {
  const name = shared.has(p.name) ? new RegExp(`(?<![\\p{L}])${escape(p.name)} (?:of |\\()(?:the )?${escape(p.nation)}`, "u") : word(p.name);
  return episodes.flatMap((e) =>
    (e.recap?.text ?? "")
      .split(/(?<=[.!?]["”)]?)\s+/)
      .filter((s) => name.test(s))
      .slice(0, 3)
      .map((text) => ({ episode: e.number, text })),
  );
}
