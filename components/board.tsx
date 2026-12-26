"use client";
import { useDeferredValue, useMemo, useState } from "react";
import { finds } from "@/lib/nations";
import { Find } from "./everyone";
import { inPlace, PlayerCard } from "./player-card";
import { useSite } from "./state";

export function Board() {
  const { data, tally, mine, openPlayer, byId } = useSite();
  const [everyone, setEveryone] = useState(false);
  const [text, setText] = useState("");
  const query = useDeferredValue(text).trim();

  const left = useMemo(() => data?.players.filter((p) => p.status !== "out") ?? [], [data]);
  const votes = mine && tally ? tally.votes : null;
  const total = tally?.total ?? 0;

  const shown = useMemo(() => {
    const list = query ? (data?.players ?? []).filter((p) => finds(p, query)) : everyone ? (data?.players ?? []) : left;
    // once somebody has voted, the board is a ranking
    return votes ? [...list].sort((a, b) => Number(a.status === "out") - Number(b.status === "out") || (votes[b.id] ?? 0) - (votes[a.id] ?? 0) || a.nation.localeCompare(b.nation)) : list;
  }, [everyone, data, left, query, votes]);

  const mini = shown.length > 40;
  const pick = mine ? byId.get(mine) : undefined;
  const grid = mini ? "grid-cols-3 gap-2 sm:grid-cols-[repeat(auto-fill,minmax(112px,1fr))] sm:gap-2.5" : "grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fill,minmax(176px,1fr))] sm:gap-4";

  return (
    <section aria-label="The players" className="mx-auto max-w-[1240px] px-4 pb-14 pt-7">
      <div className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-3">
        <div role="group" aria-label="Which players" className="tag flex rounded-full border-3 border-black bg-card p-0.5">
          {[
            [false, `Still in ${data ? left.length : ""}`],
            [true, "All 196"],
          ].map(([value, name]) => (
            <button key={String(value)} type="button" aria-pressed={everyone === value} onClick={() => setEveryone(value as boolean)} className="tag rounded-full px-4 py-2.5 aria-pressed:bg-black aria-pressed:text-white">
              {name}
            </button>
          ))}
        </div>
        <p className="text-mute" aria-live="polite">
          {votes ? (
            <>
              <strong className="font-semibold tabular-nums text-ink">{total.toLocaleString("en-US")}</strong> {total === 1 ? "vote" : "votes"} so far. You back <strong className="font-semibold text-name">{pick?.name ?? "someone"}</strong>.
            </>
          ) : mine ? (
            <>
              You back <strong className="font-semibold text-name">{pick?.name ?? "someone"}</strong>. The results are on their way.
            </>
          ) : (
            "Tap a player to vote. One vote each."
          )}
        </p>
        <Find text={text} onText={setText} className={`ml-auto w-full sm:w-60 ${everyone || text ? "" : "max-sm:hidden"}`} />
      </div>

      {pick?.status === "out" && <p className="mb-5 rounded-2xl border-3 border-black bg-yel px-4 py-3 font-semibold text-black">Your pick {pick.name} is out. Choose somebody new.</p>}

      {!data ? (
        <ul className={`grid ${grid}`} aria-hidden>
          {Array.from({ length: 10 }, (_, i) => (
            <li key={i} className="aspect-[4/5] animate-pulse rounded-[18px] bg-soft" />
          ))}
        </ul>
      ) : shown.length ? (
        <ul className={`grid ${grid}`}>
          {shown.map((p, i) => (
            <li key={p.id} className={mini ? "" : "appear"} style={mini ? undefined : { animationDelay: `${Math.min(i, 14) * 30}ms` }}>
              <PlayerCard {...p} pick={mine === p.id} share={votes && p.status !== "out" && !mini ? (100 * (votes[p.id] ?? 0)) / Math.max(1, total) : undefined} mini={mini} eager={i < 6} onClick={inPlace(() => openPlayer(p.id))} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="py-10 text-center text-mute">Nobody found for “{text}”.</p>
      )}
      {mini && data && data.counts.city + data.counts.out > 0 && (
        <p className="mt-5 text-sm text-mute">
          {data.counts.city > 0 && "Pale: in Elimination City, may still come back. "}
          {data.counts.out > 0 && "Grey: out for good."}
        </p>
      )}
    </section>
  );
}
