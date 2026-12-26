"use client";
import { useState, type ReactNode } from "react";
import { useSite } from "./state";

/**
 * Covers a text for visitors who are not that far yet. The words on the cover are the same for everybody: naming the episode
 * would say when a player leaves.
 * asked: the reader came for exactly this (a recap found in a search), so visitors who told us nothing see it openly.
 */
export function Spoiler({ episode, asked = false, title, children }: { episode: number; asked?: boolean; title?: string; children: ReactNode }) {
  const { level, setPicker } = useSite();
  const [open, setOpen] = useState(false);
  // data-spoiler: until this script runs, the style in app/layout.tsx keeps the text invisible for those who are not that far
  if (open || (level === null ? asked : level >= episode)) return <div data-spoiler={open ? undefined : episode}>{children}</div>;
  if (level === null)
    return (
      <details className="group rounded-2xl bg-soft p-5">
        <summary className="font-semibold">{title}</summary>
        <div className="pt-5">{children}</div>
      </details>
    );
  return (
    <div className="grid min-h-52 place-content-center justify-items-center gap-4 rounded-2xl bg-soft p-6 text-center">
      <p className="max-w-sm font-semibold leading-relaxed">{level === 0 ? "You have not started the season yet, and this goes further." : `You are at Episode ${level}, and this goes further.`}</p>
      <div className="flex flex-wrap justify-center gap-2.5">
        <button type="button" onClick={() => setOpen(true)} className="btn">
          Show it anyway
        </button>
        <button type="button" onClick={() => setPicker(true)} className="btn">
          Change my episode
        </button>
      </div>
    </div>
  );
}
