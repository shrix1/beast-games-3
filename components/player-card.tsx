import Link from "next/link";
import type { CSSProperties, MouseEventHandler } from "react";
import { Flag, Photo } from "./photo";

/** Long nations get a narrower cut of the same font instead of a second line. */
export function fitNation(nation: string, room = 88, max = 9): CSSProperties {
  const n = nation.length;
  const [stretch, width] = n <= 9 ? [125, 0.9] : n <= 12 ? [114, 0.83] : n <= 16 ? [94, 0.71] : n <= 21 ? [76, 0.6] : [62, 0.5];
  return { fontStretch: `${stretch}%`, fontSize: `min(${max}cqw, ${(room / (n * width)).toFixed(2)}cqw)` };
}

export interface CardProps {
  id: string;
  slug: string;
  name: string;
  nation: string;
  status?: string;
  pick?: boolean;
  /** share of the vote in percent; only once the visitor has voted */
  share?: number;
  /** for walls of many players */
  mini?: boolean;
  eager?: boolean;
  onClick?: MouseEventHandler<HTMLAnchorElement>;
}

export function PlayerCard({ id, slug, name, nation, status, pick, share, mini, eager, onClick }: CardProps) {
  const badge = share !== undefined ? `${share < 10 && share > 0 ? share.toFixed(1) : Math.round(share)}%` : pick ? "Your pick" : null;
  return (
    <Link href={`/contestants/${slug}`} prefetch={false} onClick={onClick} className={`card ${mini ? "mini" : ""}`} data-pick={pick || undefined} data-status={status}>
      <span className="shot">
        <Photo slug={slug} alt={`${name}, ${nation}, Beast Games Season 3`} sizes={mini ? "120px" : "(max-width: 640px) 46vw, 220px"} small={mini} eager={eager} />
      </span>
      <span className="big nation" style={fitNation(nation)}>
        {nation}
      </span>
      <span className="tag who truncate px-1">
        <Flag id={id} /> {name}
      </span>
      {badge && <span className="tag absolute left-2 top-2 rounded-[10px] border-3 border-black bg-yel px-2 py-1.5 text-[0.95rem] tabular-nums text-black">{badge}</span>}
    </Link>
  );
}

/** Opens the player on the spot, but leaves "open in a new tab" alone. */
export const inPlace =
  (open: () => void): MouseEventHandler<HTMLAnchorElement> =>
  (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    open();
  };
