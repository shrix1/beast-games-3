"use client";
// The home page: the question first, then the number of nations left, then the board.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Board } from "./board";
import { LevelOptions, type LevelOption } from "./level-picker";
import { useSite } from "./state";

function useCount(target: number | null, run: boolean) {
  const [shown, setShown] = useState(target);
  const from = useRef(196);
  useEffect(() => {
    if (target === null) return;
    if (!run || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      from.current = target;
      setShown(target);
      return;
    }
    const start = performance.now();
    const a = from.current;
    let frame = requestAnimationFrame(function step(now) {
      const t = Math.min(1, (now - start) / 1600);
      setShown(Math.round(a + (target - a) * (1 - (1 - t) ** 3)));
      if (t < 1) frame = requestAnimationFrame(step);
      else from.current = target;
    });
    return () => cancelAnimationFrame(frame);
  }, [target, run]);
  return target === null ? null : shown; // never the number of another episode
}

export function Arena({ options, apps }: { options: LevelOption[]; apps: ReactNode }) {
  const { level, chooseLevel, data, failed } = useSite();
  const [live, setLive] = useState(false); // only animate after a choice made on this visit
  const count = useCount(data ? data.counts.in + data.counts.city : null, live);

  return (
    <>
      <section className="rays overflow-hidden border-b-4 border-black">
        <div data-gate className="mx-auto max-w-2xl px-4 pb-12 pt-11 text-center sm:pt-14">
          <h1 className="big outlined text-[clamp(1.750rem,8vw,3.500rem)]">
            196 nations.
            <br />
            One champion.
          </h1>
          <p className="mx-auto mt-5 max-w-md text-[1.08rem] font-medium leading-relaxed">Vote for who wins Beast Games Season 3, and ask the chat about any player or episode. Nothing here spoils what you haven&apos;t seen.</p>
          <div className="box mt-8 p-4 text-left sm:p-5">
            <h2 className="tag mb-4 text-center text-xl">How far have you watched?</h2>
            <LevelOptions
              options={options}
              onChoose={(n) => {
                setLive(true);
                chooseLevel(n);
                scrollTo({ top: 0, behavior: "smooth" });
              }}
            />
          </div>
        </div>

        <div data-board className="px-4 pb-10 pt-9 text-center sm:pb-12 sm:pt-11">
          <p className="big outlined text-[clamp(7rem,17vw,11.500rem)] leading-[0.8]! tracking-[-0.03em]! tabular-nums [-webkit-text-stroke-width:0.08em]!">{count ?? "\u00a0"}</p>
          <h1 className="big outlined mt-6 text-[clamp(1.050rem,4.600vw,2.100rem)]">{level === 0 ? "Nations. One wins. Who?" : "Nations left. Who wins?"}</h1>
        </div>
      </section>
      {apps}
      <div data-board>
        {failed ? <p className="mx-auto max-w-md px-4 py-16 text-center text-mute">The players could not be loaded. Check your connection and reload the page.</p> : <Board />}
      </div>
    </>
  );
}
