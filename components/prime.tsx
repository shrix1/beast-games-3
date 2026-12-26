import { Play } from "./marks";

/** Straight to the episode on Prime Video. */
export function Prime({ url, episode, short = false }: { url: string; episode: number; short?: boolean }) {
  return (
    <a href={url} target="_blank" rel="noopener" data-dc-goal="prime_click" data-dc-goal-episode={episode} aria-label={short ? `Watch Episode ${episode} on Prime Video` : undefined} className={`btn ${short ? "btn-pink max-sm:aspect-square max-sm:p-0" : "btn-pink"}`}>
      <Play className="text-lg" />
      <span className={short ? "max-sm:hidden" : ""}>{short ? "Watch" : "Watch on Prime Video"}</span>
    </a>
  );
}
