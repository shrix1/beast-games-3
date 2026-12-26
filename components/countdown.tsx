"use client";
import { useEffect, useState } from "react";
import { Play } from "./marks";

export interface Drop {
  number: number;
  title: string;
  airs: string;
  prime: string;
}

function since(ms: number) {
  const m = Math.max(0, Math.floor(ms / 60_000));
  const [d, h, min] = [Math.floor(m / 1440), Math.floor((m % 1440) / 60), m % 60];
  return d ? `${d}d ${h}h ${min}m` : h ? `${h}h ${min}m` : `${min}m`;
}

/** The clock, only after the page has started: the built page must be right at any time. */
function useNow() {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);
  return now;
}

const names = (list: Drop[]) => (list.length > 1 ? `Episodes ${list.map((d) => d.number).join(" & ")}` : `Episode ${list[0]!.number}`);

/** What comes next, or what is out but not written up yet. */
export function Countdown({ drops }: { drops: Drop[] }) {
  const now = useNow();
  if (!drops.length) return null;
  const out = drops.filter((d) => now !== null && Date.parse(d.airs) <= now);
  if (out.length) {
    const fresh = out.filter((d) => d.airs === out.at(-1)!.airs);
    return (
      <>
        {names(fresh)} {fresh.length > 1 ? "are" : "is"} out!{" "}
        <a href={fresh[0]!.prime} target="_blank" rel="noopener" className="inline-flex items-center gap-1.5 underline underline-offset-4">
          <Play /> Watch now
        </a>
      </>
    );
  }
  const same = drops.filter((d) => d.airs === drops[0]!.airs);
  const when = new Date(drops[0]!.airs);
  return (
    <>
      {names(same)} drop{same.length > 1 ? "" : "s"}{" "}
      {now === null ? <>{when.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "America/New_York" })}, 3am ET</> : <span className="tabular-nums">in {since(when.getTime() - now)}</span>}
    </>
  );
}

/** "Not out yet" turns into "Out now" by itself, also while nobody has written the recap. */
export function Released({ airs, before, after }: { airs: string; before: string; after: string }) {
  const now = useNow();
  return <>{now !== null && now >= Date.parse(airs) ? after : before}</>;
}

/** The moment an episode appears, on the visitor's own clock. */
export function LocalTime({ airs }: { airs: string }) {
  const now = useNow();
  if (now === null) return null;
  return <>{new Date(airs).toLocaleString(undefined, { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" })}</>;
}
