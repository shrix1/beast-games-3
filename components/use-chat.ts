"use client";
// The conversation. The Worker hands the AI's event stream through as it is, so it is read here.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { LIMITS } from "@/lib/limits";
import { track } from "@/lib/track";
import { hello, send } from "./pass";

export interface Message {
  id: number;
  role: "user" | "assistant";
  content: string;
  /** the visitor stopped it in the middle */
  cut?: boolean;
}
const KNOWN = ["hour", "day", "budget", "slow-down", "human", "offline", "ai", "stopped"] as const;
export interface Trouble {
  kind: (typeof KNOWN)[number];
  /** until the next question is possible */
  minutes?: number;
}

export interface Chat {
  messages: Message[];
  /** waiting: nothing has arrived yet. writing: text is coming in. */
  status: "idle" | "waiting" | "writing";
  trouble: Trouble | null;
  /** questions left right now; null until the first answer */
  left: number | null;
  ask: (question: string) => void;
  retry: () => void;
  stop: () => void;
  clear: () => void;
}

/** What an answer cost: added by the Worker as the last event. */
interface Used {
  in: number;
  hit: number;
  out: number;
  usd: number;
  cents: number;
}

/** Splits an event stream into the pieces of text it carries, and the price at the end. */
export async function* pieces(body: ReadableStream<Uint8Array>): AsyncGenerator<string | Used> {
  const reader = body.pipeThrough(new TextDecoderStream() as unknown as TransformStream<Uint8Array, string>).getReader();
  let rest = "";
  try {
    for (;;) {
      const { value, done } = await reader.read();
      rest += value ?? "";
      const lines = rest.split("\n");
      rest = done ? "" : lines.pop()!;
      for (const line of lines) {
        const data = line.startsWith("data:") ? line.slice(5).trim() : "";
        if (!data || data === "[DONE]") continue;
        const event = JSON.parse(data);
        if (event.error) throw new Error(event.error.message ?? "ai");
        if (event.used) yield event.used as Used;
        const text = event.choices?.[0]?.delta?.content;
        if (text) yield text as string;
      }
      if (done) return;
    }
  } finally {
    reader.cancel().catch(() => {});
  }
}

const PATIENCE = 25_000; // without a first word by then, something is stuck
const DOUBLE_TAP = 700; // Stop appears where Send was: a second tap that quickly was not meant for it

export function useChat(level: number | null): Chat {
  const [messages, setMessages] = useState<Message[]>([]);
  const [status, setStatus] = useState<Chat["status"]>("idle");
  const [trouble, setTrouble] = useState<Trouble | null>(null);
  const [left, setLeft] = useState<number | null>(null);
  const running = useRef<AbortController | null>(null);
  const next = useRef(1);
  const started = useRef(0);
  const latest = useRef(messages);
  latest.current = messages;

  const run = useCallback(
    async (history: Message[]) => {
      if (level === null) return;
      running.current?.abort();
      const abort = (running.current = new AbortController());
      setMessages(history);
      setTrouble(null);
      setStatus("waiting");
      const answer: Message = { id: next.current++, role: "assistant", content: "" };
      const start = (started.current = Date.now());
      const stuck = setTimeout(() => abort.abort("stuck"), PATIENCE);
      let frame = 0;
      const show = () => {
        frame = 0;
        if (running.current === abort) setMessages([...history, { ...answer }]);
      };
      try {
        const r = await send("POST", "/api/chat", { level, messages: history.map(({ role, content }) => ({ role, content })) }, abort.signal);
        setLeft(Number(r.headers.get("x-questions-left") ?? LIMITS.chat.person.hour));
        for await (const piece of pieces(r.body!)) {
          if (typeof piece !== "string") {
            track("ai_answer", { usd: piece.usd.toFixed(6), tokens_in: piece.in, tokens_cached: piece.hit, tokens_out: piece.out, seconds: Math.round((Date.now() - start) / 1000), episode: level });
            for (let i = 0; i < Math.min(piece.cents, 20); i++) track("ai_spend_1_cent"); // the number of these is what the AI has cost, in cents
            continue;
          }
          clearTimeout(stuck);
          answer.content += piece;
          setStatus("writing");
          frame ||= requestAnimationFrame(show);
        }
        if (!answer.content) throw new Error("ai");
      } catch (error) {
        if (abort.signal.aborted && abort.signal.reason !== "stuck") return;
        const { message, minutes } = error as Error & { minutes?: number };
        const kind = !navigator.onLine ? "offline" : (KNOWN.find((k) => k === message) ?? "ai");
        setTrouble({ kind, minutes });
        track("chat_trouble", { kind, episode: level });
      } finally {
        clearTimeout(stuck);
        cancelAnimationFrame(frame);
        if (running.current === abort) {
          if (answer.content) setMessages([...history, answer]);
          running.current = null;
          setStatus("idle");
        }
      }
    },
    [level],
  );

  const ask = useCallback(
    (question: string) => {
      const content = question.trim().slice(0, LIMITS.chat.question);
      if (content && !running.current) void run([...latest.current, { id: next.current++, role: "user", content }]);
    },
    [run],
  );
  const retry = useCallback(() => {
    const upTo = latest.current.findLastIndex((m) => m.role === "user");
    if (upTo >= 0) void run(latest.current.slice(0, upTo + 1));
  }, [run]);
  const end = useCallback(() => {
    const abort = running.current;
    running.current = null;
    abort?.abort();
    setStatus("idle");
  }, []);
  const stop = useCallback(() => {
    if (Date.now() - started.current < DOUBLE_TAP) return;
    end();
    setMessages((list) => list.map((m, i) => (i === list.length - 1 && m.role === "assistant" ? { ...m, cut: true } : m)));
    setTrouble({ kind: "stopped" });
  }, [end]);
  const clear = useCallback(() => {
    end();
    setMessages([]);
    setTrouble(null);
  }, [end]);

  // an old answer may know more than the visitor now wants to; this also covers a change made in another tab
  useEffect(() => clear, [level, clear]);

  return useMemo(() => ({ messages, status, trouble, left, ask, retry, stop, clear }), [messages, status, trouble, left, ask, retry, stop, clear]);
}

export const warmUp = () => void hello().catch(() => {}); // if it fails, the real request will say so
