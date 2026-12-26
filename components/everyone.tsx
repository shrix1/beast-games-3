"use client";
// All 196 players. The built page says nothing about results; the visitor's own episode adds who is still in.
import { useDeferredValue, useState } from "react";
import { finds } from "@/lib/nations";
import { Search } from "./marks";
import { PlayerCard } from "./player-card";
import { useSite } from "./state";

export interface Person {
  id: string;
  slug: string;
  name: string;
  fullName: string;
  nation: string;
  region: string;
}

export function Find({ text, onText, className = "" }: { text: string; onText: (text: string) => void; className?: string }) {
  return (
    <label className={`relative block ${className}`}>
      <span className="sr-only">Find a player or country</span>
      <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-lg text-mute" />
      <input value={text} onChange={(e) => onText(e.target.value)} type="search" placeholder="Player or country" className="h-12 w-full rounded-full border-3 border-black bg-card pl-11 pr-4 text-base outline-none placeholder:text-mute focus:outline-3 focus:outline-sky" />
    </label>
  );
}

export function Everyone({ people, regions }: { people: Person[]; regions: string[] }) {
  const { byId } = useSite();
  const [text, setText] = useState("");
  const [region, setRegion] = useState("");
  const query = useDeferredValue(text);
  const shown = people.filter((p) => (!region || p.region === region) && finds(p, query));
  return (
    <>
      <Find text={text} onText={setText} className="mt-7 max-w-md" />
      <div role="group" aria-label="Region" className="no-bar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 py-0.5">
        {["", ...regions].map((r) => (
          <button key={r} type="button" aria-pressed={region === r} onClick={() => setRegion(r)} className="tag shrink-0 rounded-full border-3 border-black bg-card px-4 py-2.5 text-[0.95rem] aria-pressed:bg-black aria-pressed:text-white">
            {r || "Everywhere"}
          </button>
        ))}
      </div>
      <ul className="mt-6 grid grid-cols-3 gap-2 sm:grid-cols-[repeat(auto-fill,minmax(130px,1fr))] sm:gap-3">
        {shown.map((p, i) => (
          <li key={p.id}>
            <PlayerCard {...p} status={byId.get(p.id)?.status} mini eager={i < 12} />
          </li>
        ))}
      </ul>
      {!shown.length && <p className="py-10 text-center text-mute">Nobody found.</p>}
    </>
  );
}
