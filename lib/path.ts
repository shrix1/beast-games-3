// A player's way through the season, for the player's own page: every step with the game behind it.
import { mentions } from "./mentions";
import { episodes, latest, players, type Player } from "./season";

export interface Step {
  episode: number;
  what: string;
  /** how the game worked, and how many it cost */
  how?: string;
}

const gameOf = (episode: number, name: string) => (name ? episodes[episode - 1]?.recap?.games.find((g) => g.name.includes(name) || name.includes(g.name)) : undefined);
const ordinal = (n: number) => `${n}${["th", "st", "nd", "rd"][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] ?? "th"}`;
/** How many went the same way. Said only where we know the game of everybody in that episode; otherwise the number would be too low. */
function together(at: "sentDown" | "out", { episode, game }: { episode: number; game: string }, rest: string): string {
  const all = players.flatMap((x) => (x[at]?.episode === episode ? [x[at].game] : []));
  const same = all.filter((g) => g === game).length;
  return same > 1 && all.every(Boolean) ? ` ${same} players ${rest}` : "";
}

export function steps(p: Player): Step[] {
  if (p.journey.length) return p.journey;
  const list: Step[] = [];
  if (p.sentDown) {
    const { episode, game } = p.sentDown;
    list.push({ episode, what: `Sent to Elimination City${game ? ` after ${game}` : ""}.`, how: game ? `${gameOf(episode, game)?.how ?? ""}${together("sentDown", p.sentDown, "were sent down in this game.")}`.trim() : undefined });
  }
  if (p.returned) list.push({ episode: p.returned, what: "Won a way back into the main game." });
  if (p.out) {
    const { episode, game, place } = p.out;
    const left = game === "left by choice";
    list.push({
      episode,
      what: `${left ? "Left by choice" : `Out for good${game ? ` in ${game}` : ""}`}${place ? `, finishing ${ordinal(place)}` : ""}.`,
      how: left ? undefined : game ? `${gameOf(episode, game)?.how ?? ""}${together("out", p.out, "went out in this game.")}`.trim() : "The show did not say in which game.",
    });
  }
  return list;
}

/** What the recaps say, for everybody without a written path; and the last episode any of it is about. */
export function story(p: Player) {
  const told = p.journey.length ? [] : mentions(p);
  return { steps: steps(p), told, until: Math.max(p.out?.episode ?? latest, ...told.map((m) => m.episode)) };
}
