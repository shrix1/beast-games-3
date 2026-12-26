// Questions the chat offers. What is offered depends on the episode, so an idea can never give something away.
import { nameFrom } from "./nations";

const OPEN: [from: number, question: string][] = [
  [5, "Why did Turbo leave?"],
  [5, "Who came back from Elimination City?"],
  [2, "Who took a bribe?"],
  [1, "Catch me up on everything I've seen"],
  [0, "How does the season work?"],
  [0, "Which players were already famous?"],
  [0, "Who is leading the fan vote?"],
];
export const ideas = (level: number, count = 3) => OPEN.filter(([from]) => from <= level).slice(0, count).map(([, q]) => q);

export const aboutEpisode = (n: number) => [`What happened in Episode ${n}?`, `Who left in Episode ${n}?`, `Which games were played in Episode ${n}?`, `Where can I watch Episode ${n}?`];

export const aboutPlayer = (p: { id: string; name: string; nation: string }, level: number) => [
  `Who is ${nameFrom(p)}?`,
  ...(level > 0 ? [`How has ${p.name} done so far?`, `What was ${p.name}'s biggest moment?`] : [`What is ${p.name} known for?`]),
];
