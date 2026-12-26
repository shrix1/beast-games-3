// The season's facts and the one rule the whole site hangs on: what may be shown to somebody
// who has watched up to a given episode ("level"). Level 0 is somebody who has not started.
import episodesJson from "@/data/episodes.json";
import playersJson from "@/data/players.json";

export type Region = "Africa" | "Americas" | "Asia" | "Europe" | "Middle East" | "Oceania";
export type Status = "in" | "city" | "out";

export interface Player {
  /** two-letter country code, lower case; also the name of the photo files */
  id: string;
  slug: string;
  /** as printed on the jersey */
  name: string;
  fullName: string;
  nation: string;
  region: Region;
  /** who they are outside the show, in a few words; never a result */
  about: string;
  /** two sentences more; everybody has them in the same length, so having one says nothing */
  bio: string;
  /** sent to Elimination City */
  sentDown: { episode: number; game: string } | null;
  /** the episode in which they won their way back, if they did */
  returned: number | null;
  /** out for good */
  out: { episode: number; game: string; place: number | null } | null;
  /** what viewers saw them do, by episode */
  journey: { episode: number; what: string }[];
  instagram: string;
  sources: string[];
}

export interface Game {
  name: string;
  how: string;
  result: string;
  money: string;
}

export interface Episode {
  number: number;
  title: string;
  /** when it appears on Prime Video, in UTC */
  airs: string;
  minutes: number | null;
  /** its own page on Prime Video */
  prime: string;
  /** safe for everybody */
  teaser: string;
  /** null until we have written it up */
  recap: { text: string; games: Game[]; moments: string[]; sources: string[] } | null;
}

export const players = playersJson as Player[];
export const episodes = episodesJson as Episode[];

/** The last episode this site knows about. Aired episodes without a recap are not offered yet. */
export const latest = Math.max(...episodes.filter((e) => e.recap).map((e) => e.number));
export const levels = Array.from({ length: latest + 1 }, (_, n) => n);

export const playerById = new Map(players.map((p) => [p.id, p]));

export function statusAt(p: Player, level: number): Status {
  if (p.out && p.out.episode <= level) return "out";
  if (p.sentDown && p.sentDown.episode <= level && !(p.returned && p.returned <= level)) return "city";
  return "in";
}

/** One line on how far a player got, using nothing after `level`. */
export function fateAt(p: Player, level: number): string {
  const status = statusAt(p, level);
  if (status === "out" && p.out) return `Out in Episode ${p.out.episode}${p.out.game ? `, ${p.out.game}` : ""}`;
  if (status === "city" && p.sentDown) return `In Elimination City since Episode ${p.sentDown.episode}`;
  if (p.returned && p.returned <= level) return `Fought back from Elimination City in Episode ${p.returned}`;
  return "Still in";
}

export interface PlayerView {
  id: string;
  slug: string;
  name: string;
  fullName: string;
  nation: string;
  about: string;
  status: Status;
  fate: string;
  journey: { episode: number; what: string }[];
}

export interface LevelData {
  level: number;
  counts: Record<Status, number>;
  players: PlayerView[];
}

/** We only wrote down the path of the last ones standing. While many are left, having one would give them away. */
export const storiesOpen = (level: number) => level > 0 && players.filter((p) => statusAt(p, level) !== "out").length <= 40;

/** Everything the browser gets for a level. Whatever is not in here cannot leak. */
export function viewAt(level: number): LevelData {
  const counts = { in: 0, city: 0, out: 0 };
  const open = storiesOpen(level);
  const view = players.map((p): PlayerView => {
    const status = statusAt(p, level);
    counts[status]++;
    return {
      id: p.id,
      slug: p.slug,
      name: p.name,
      fullName: p.fullName,
      nation: p.nation,
      about: p.about,
      status,
      fate: level === 0 ? "" : fateAt(p, level),
      journey: open ? p.journey.filter((j) => j.episode <= level) : [],
    };
  });
  return { level, counts, players: view };
}
