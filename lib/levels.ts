import { episodes, latest, levels } from "./season";

export const levelOptions = levels.map((level) => ({
  level,
  title: level === 0 ? "I have not started yet" : episodes.find((e) => e.number === level)!.title,
}));

/** Episodes we have nothing on yet, for the countdown. */
export const drops = episodes.filter((e) => e.number > latest).map(({ number, title, airs, prime }) => ({ number, title, airs, prime }));
