"use client";
// One place for what the visitor told us (episode, vote, light or dark) and what is open on screen.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import type { LevelData, PlayerView } from "@/lib/season";
import { track } from "@/lib/track";
import { party } from "./party";
import { send } from "./pass";
import { useChat, type Chat } from "./use-chat";

export interface Tally {
  stage: number;
  total: number;
  votes: Record<string, number>;
}
/** What the next question is about, picked instead of typed. */
export type Topic = { kind: "episode"; n: number } | { kind: "player"; id: string };

interface Site {
  /** last episode watched; null until the visitor has told us */
  level: number | null;
  chooseLevel: (level: number) => void;
  data: LevelData | null;
  failed: boolean;
  byId: Map<string, PlayerView>;
  tally: Tally | null;
  mine: string | null;
  voting: string | null;
  vote: (id: string) => Promise<string | null>;
  sheet: string | null;
  openPlayer: (id: string | null) => void;
  picker: boolean;
  setPicker: (open: boolean) => void;
  chat: Chat;
  topic: Topic | null;
  setTopic: (topic: Topic | null) => void;
}

const Context = createContext<Site | null>(null);
export const useSite = () => {
  const site = useContext(Context);
  if (!site) throw new Error("useSite outside of SiteState");
  return site;
};

// ---- small things the browser remembers; other tabs are told through the storage event

const listeners = new Set<() => void>();
const subscribe = (f: () => void) => {
  listeners.add(f);
  addEventListener("storage", f);
  return () => {
    listeners.delete(f);
    removeEventListener("storage", f);
  };
};
const memory = new Map<string, string>(); // storage can be switched off
function recall(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return memory.get(key) ?? null;
  }
}
function remember(key: string, value: string) {
  memory.set(key, value);
  try {
    localStorage.setItem(key, value);
  } catch {}
  listeners.forEach((f) => f());
}
const useStored = (key: string | null) =>
  useSyncExternalStore(subscribe, () => (key ? recall(key) : null), () => null);

/** Light unless the visitor asks for dark. */
export const switchTheme = () => remember("bg3:theme", recall("bg3:theme") === "dark" ? "light" : "dark");

const VOTE_TROUBLE: Record<string, string> = {
  network: "Very many votes came from your network today. Try again tomorrow, or on another connection.",
  changes: "You have changed this vote many times, so it stays where it is now.",
  "slow-down": "That was quick. Wait a minute, then try again.",
  human: "We could not check that you are a person. An ad blocker can cause that. Reload the page and try again.",
};

export function SiteState({ latest, children }: { latest: number; children: ReactNode }) {
  const saved = useStored("bg3:level");
  const level = saved !== null && /^\d+$/.test(saved) ? Math.min(Number(saved), latest) : null;
  const mine = useStored(level === null ? null : `bg3:vote:${level}`);
  const dark = useStored("bg3:theme") === "dark";

  const [data, setData] = useState<LevelData | null>(null);
  const [failed, setFailed] = useState(false);
  const [tally, setTally] = useState<Tally | null>(null);
  const [voting, setVoting] = useState<string | null>(null);
  const [sheet, openPlayer] = useState<string | null>(null);
  const [picker, setPicker] = useState(false);
  const [topic, setTopic] = useState<Topic | null>(null);
  const chat = useChat(level);

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  }, [dark]);

  const chooseLevel = useCallback((next: number) => {
    remember("bg3:level", String(next));
    setPicker(false);
    track("episode_set", { episode: next });
  }, []);

  useEffect(() => {
    if (level === null) return;
    document.documentElement.dataset.level = String(level);
    let stale = false;
    setFailed(false);
    setTally(null);
    setTopic(null);
    fetch(`/data/level-${level}.json`)
      .then((r) => (r.ok ? (r.json() as Promise<LevelData>) : Promise.reject(r.status)))
      .then((d) => !stale && setData(d))
      .catch(() => !stale && setFailed(true));
    return () => {
      stale = true;
    };
  }, [level]);

  // Results are only shown to somebody who has voted. A vote brings them along; otherwise once per visit and on coming back.
  const asked = useRef(0);
  useEffect(() => {
    asked.current = 0; // another episode has other results
  }, [level]);
  useEffect(() => {
    if (!mine || level === null) return;
    let stale = false;
    const refresh = async () => {
      if (document.hidden || Date.now() - asked.current < 60_000) return;
      asked.current = Date.now();
      try {
        const r = await fetch(`/api/votes?stage=${level}`, { cache: "no-store" });
        if (r.ok && !stale) setTally(await r.json());
      } catch {}
    };
    void refresh();
    document.addEventListener("visibilitychange", refresh);
    return () => {
      stale = true;
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [mine, level]);

  const vote = useCallback(
    async (id: string): Promise<string | null> => {
      if (level === null) return "Pick your episode first.";
      setVoting(id);
      try {
        const now = (await (await send("PUT", "/api/votes", { stage: level, player: id })).json()) as Tally;
        asked.current = Date.now();
        setTally(now);
        track("vote", { player: id, episode: level, kind: recall(`bg3:vote:${level}`) ? "changed" : "first" });
        remember(`bg3:vote:${level}`, id);
        void party(id);
        return null;
      } catch (error) {
        return VOTE_TROUBLE[(error as Error).message] ?? (navigator.onLine ? "Your vote did not go through. Please try again." : "No connection. Your vote was not counted yet.");
      } finally {
        setVoting(null);
      }
    },
    [level],
  );

  const current = data && data.level === level ? data : null;
  const byId = useMemo(() => new Map((current?.players ?? []).map((p) => [p.id, p])), [current]);

  return (
    <Context value={{ level, chooseLevel, data: current, failed, byId, tally: tally?.stage === level ? tally : null, mine, voting, vote, sheet, openPlayer, picker, setPicker, chat, topic, setTopic }}>
      {children}
    </Context>
  );
}
