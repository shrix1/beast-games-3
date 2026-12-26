"use client";
import { usePathname } from "next/navigation";
import { memo, useDeferredValue, useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { aboutEpisode, aboutPlayer, ideas } from "@/lib/ideas";
import { LIMITS } from "@/lib/limits";
import { COFFEE_URL } from "@/lib/links";
import { finds, nameFrom, plain, sameName } from "@/lib/nations";
import { blocks, type Inline } from "@/lib/rich";
import type { PlayerView } from "@/lib/season";
import { Bolt, Close, Pencil, Search, Send } from "./marks";
import { Flag, photo } from "./photo";
import { useSite } from "./state";
import { warmUp, type Message, type Trouble } from "./use-chat";

export function ChatPanel({ wide = false }: { wide?: boolean }) {
  const { level, picker, setPicker, chat, topic, setTopic, byId } = useSite();
  const { messages, status, trouble, left } = chat;
  const [text, setText] = useState("");
  const [choosing, setChoosing] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const follow = useRef(true);
  const touching = useRef(false);
  const pending = useRef("");
  const busy = status !== "idle";
  const player = topic?.kind === "player" ? byId.get(topic.id) : undefined;
  const subject = topic?.kind === "episode" ? `Episode ${topic.n}` : player ? nameFrom(player) : null;

  // stay at the bottom while an answer is being written, unless the reader has scrolled up
  useEffect(() => {
    if (follow.current && list.current) list.current.scrollTop = messages.length ? list.current.scrollHeight : 0;
  }, [messages, status, trouble]);
  useEffect(() => {
    const f = field.current;
    if (!f) return;
    f.style.height = "auto";
    f.style.height = `${Math.min(f.scrollHeight, 140)}px`;
  }, [text]);
  useEffect(() => {
    if (topic) setChoosing(false);
  }, [topic]);

  const ask = (question: string) => {
    if (!question.trim() || busy) return;
    if (level === null) {
      pending.current = question;
      return setPicker(true);
    }
    // "how old is he?" needs to say who; "How old is Kemel?" does not
    const named = !subject || plain(question).includes(plain(topic?.kind === "episode" ? subject : player!.name));
    follow.current = true;
    chat.ask(named ? question : `About ${subject}: ${question}`);
    setText("");
    setTopic(null);
  };
  // a question asked before the episode was known goes out as soon as it is; closing the picker forgets it
  useEffect(() => {
    const question = pending.current;
    if (!question || picker) return;
    pending.current = "";
    if (level !== null) ask(question);
  });
  const atEnd = () => !!list.current && list.current.scrollHeight - list.current.scrollTop - list.current.clientHeight < 60;
  const letGo = () => {
    touching.current = false;
    follow.current = atEnd();
  };
  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      ask(text);
    }
  };
  const suggestions = level === null ? [] : topic?.kind === "episode" ? aboutEpisode(topic.n) : player ? aboutPlayer(player, level) : [];
  const column = wide ? "mx-auto w-full max-w-2xl" : "";
  const id = wide ? "ask-wide" : "ask";

  return (
    <section aria-label="BeastGamesGPT, the chat" className="relative flex h-full min-h-0 flex-col bg-page">
      <header className={`flex items-center gap-3 px-4 pb-2 pt-4 ${column}`}>
        <span className="grid size-10 shrink-0 place-items-center rounded-full border-3 border-black bg-pink">
          <Bolt fill="#fff" outline="none" className="h-5 w-auto" />
        </span>
        <div className="min-w-0 flex-1 leading-tight">
          <h2 className="font-semibold">BeastGamesGPT</h2>
          <p className="truncate text-[0.82rem] text-mute">{level === null ? "Knows only what you have watched" : level === 0 ? "Free of spoilers" : `Knows everything up to Episode ${level}`}</p>
        </div>
        {messages.length > 0 && (
          <button type="button" onClick={chat.clear} className="soft" title="Start a new chat">
            <Pencil /> New
          </button>
        )}
      </header>

      <div
        ref={list}
        onScroll={() => (follow.current = !touching.current && atEnd())}
        onTouchStart={() => {
          touching.current = true; // never pull the text away under a finger
          follow.current = false;
        }}
        onTouchEnd={letGo}
        onTouchCancel={letGo}
        className="thin-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4"
      >
        {messages.length === 0 ? (
          <div className={`flex min-h-full flex-col justify-center gap-7 py-2 ${column}`}>
            <h3 className={`big ${wide ? "text-center text-[clamp(1.6rem,6.500vw,2.500rem)]" : "text-[1.700rem]"}`}>What do you want to know?</h3>
            {level === null ? (
              <div className={wide ? "text-center" : ""}>
                <p className="mb-5 leading-relaxed text-mute">Tell me how far you have watched. Then ask about any player or episode, and I will not spoil the rest.</p>
                <button type="button" onClick={() => setPicker(true)} className="btn btn-pink">
                  Pick your episode
                </button>
              </div>
            ) : (
              <Subjects center={wide} onAll={() => setChoosing(true)}>
                <Row name={level ? "Or just ask" : "Ask me"} center={wide}>
                  {ideas(level).map((q) => (
                    <button key={q} type="button" onClick={() => ask(q)} className="soft">
                      {q}
                    </button>
                  ))}
                </Row>
              </Subjects>
            )}
          </div>
        ) : (
          <div className={`grid gap-5 ${column}`} role="log" aria-live="polite" aria-busy={busy}>
            {messages.map((m, i) => (
              <Said key={m.id} message={m} streaming={m.cut || (status === "writing" && i === messages.length - 1)} />
            ))}
            {status === "waiting" && (
              <p className="flex h-7 items-center gap-1.5" aria-label="Thinking">
                {["#e64783", "#ffe100", "#15ccff"].map((c, i) => (
                  <span key={c} className="size-3 rounded-full border-2 border-black" style={{ background: c, animation: `hop 1s ${i * 0.14}s infinite` }} />
                ))}
              </p>
            )}
            {trouble && <Problem {...trouble} onRetry={chat.retry} />}
          </div>
        )}
      </div>

      <div className={`px-4 pb-3 pt-2 ${column}`}>
        {(subject || (messages.length > 0 && !busy && level !== null)) && (
          <div className="no-bar -mx-4 mb-2.5 flex gap-2 overflow-x-auto px-4 [&>*]:shrink-0">
            {subject ? (
              <>
                <button type="button" onClick={() => setTopic(null)} className="soft bg-btn! font-semibold text-white" aria-label={`Not about ${subject}`}>
                  {player && <Flag id={player.id} />} {player?.name ?? subject} <Close />
                </button>
                {suggestions.map((q) => (
                  <button key={q} type="button" disabled={busy} onClick={() => ask(q)} className="soft">
                    {q}
                  </button>
                ))}
              </>
            ) : (
              <>
                {Array.from({ length: level! }, (_, i) => (
                  <button key={i} type="button" onClick={() => setTopic({ kind: "episode", n: i + 1 })} className="soft" aria-label={`Ask about Episode ${i + 1}`}>
                    Ep {i + 1}
                  </button>
                ))}
                <button type="button" onClick={() => setChoosing(true)} className="soft">
                  <Search /> A player
                </button>
              </>
            )}
          </div>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            ask(text);
          }}
          className="flex items-end gap-2 rounded-[28px] border-3 border-black bg-card p-1 pl-5 focus-within:outline-3 focus-within:outline-offset-1 focus-within:outline-sky"
        >
          <label className="sr-only" htmlFor={id}>
            Your question
          </label>
          <textarea
            id={id}
            ref={field}
            value={text}
            maxLength={LIMITS.chat.question}
            rows={1}
            onFocus={level === null ? undefined : warmUp}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={onKey}
            placeholder={player ? `Ask about ${player.name}` : subject ? `Ask about ${subject}` : "Ask anything about Season 3"}
            className="thin-scroll min-h-11 min-w-0 flex-1 resize-none bg-transparent py-2.5 text-base leading-normal outline-none placeholder:text-mute"
          />
          {busy ? (
            <button key="stop" type="button" onClick={chat.stop} aria-label="Stop" className="grid size-11 shrink-0 place-items-center rounded-full bg-ink text-page">
              <span className="size-3.5 rounded-[3px] bg-page" />
            </button>
          ) : (
            <button key="send" type="submit" disabled={!text.trim()} aria-label="Send" className="grid size-11 shrink-0 place-items-center rounded-full bg-btn text-xl text-white transition disabled:bg-soft disabled:text-mute">
              <Send />
            </button>
          )}
        </form>
        <p className="mt-2 text-center text-[0.78rem] text-mute">
          {left !== null && left <= 3 ? `${left || "No"} question${left === 1 ? "" : "s"} left this hour. ` : "AI can get things wrong. "}
          Free, <CoffeeLink>coffee welcome</CoffeeLink>.
        </p>
      </div>

      {choosing && <ChoosePlayer onClose={() => setChoosing(false)} onPick={(p) => setTopic({ kind: "player", id: p.id })} />}
    </section>
  );
}

/** Pick what the question is about. */
function Subjects({ children, center, onAll }: { children: ReactNode; center: boolean; onAll: () => void }) {
  const { level, data, setTopic } = useSite();
  const some = useMemo(() => {
    const left = data?.players.filter((p) => p.status !== "out") ?? [];
    return Array.from({ length: Math.min(5, left.length) }, (_, i) => left[Math.floor((i * left.length) / 5)]!); // from all over the list
  }, [data]);
  return (
    <div className="grid gap-5">
      {level! > 0 && (
        <Row name="An episode" center={center}>
          {Array.from({ length: level! }, (_, i) => (
            <button key={i} type="button" onClick={() => setTopic({ kind: "episode", n: i + 1 })} aria-label={`Ask about Episode ${i + 1}`} className="tag grid size-11 place-items-center rounded-xl border-3 border-black bg-yel text-lg text-black transition hover:-translate-y-0.5">
              {i + 1}
            </button>
          ))}
        </Row>
      )}
      <Row name="A player" center={center}>
        {some.map((p) => (
          <button key={p.id} type="button" onClick={() => setTopic({ kind: "player", id: p.id })} aria-label={`Ask about ${nameFrom(p)}`} title={`${p.name}, ${p.nation}`} className="rounded-full transition hover:-translate-y-0.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo(p.slug, "face")} alt="" width={44} height={44} className="size-11 rounded-full border-3 border-black" />
          </button>
        ))}
        <button type="button" onClick={onAll} className="soft h-11">
          <Search /> All 196
        </button>
      </Row>
      {children}
    </div>
  );
}

const Row = ({ name, center, children }: { name: string; center: boolean; children: ReactNode }) => (
  <div role="group" aria-label={name}>
    <p className={`mb-2 text-[0.82rem] font-semibold text-mute ${center ? "text-center" : ""}`}>{name}</p>
    <div className={`flex flex-wrap items-center gap-2 ${center ? "justify-center" : ""}`}>{children}</div>
  </div>
);

function ChoosePlayer({ onClose, onPick }: { onClose: () => void; onPick: (p: PlayerView) => void }) {
  const { data } = useSite();
  const [text, setText] = useState("");
  const query = useDeferredValue(text);
  const shown = useMemo(() => (data?.players ?? []).filter((p) => finds(p, query)).sort((a, b) => Number(a.status === "out") - Number(b.status === "out")), [data, query]);
  return (
    <div className="absolute inset-0 z-10 flex flex-col bg-page" role="dialog" aria-label="Pick a player" onKeyDown={(e) => e.key === "Escape" && onClose()}>
      <div className="mx-auto flex w-full max-w-2xl items-center gap-2 px-4 pb-2 pt-4">
        <label className="relative flex-1">
          <span className="sr-only">Find a player or country</span>
          <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-lg text-mute" />
          {/* eslint-disable-next-line jsx-a11y/no-autofocus */}
          <input autoFocus type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder="Player or country" className="h-12 w-full rounded-full border-3 border-black bg-card pl-11 pr-4 text-base outline-none placeholder:text-mute" />
        </label>
        <button type="button" onClick={onClose} aria-label="Close" className="round">
          <Close />
        </button>
      </div>
      <ul className="thin-scroll mx-auto min-h-0 w-full max-w-2xl flex-1 overflow-y-auto px-2 pb-4">
        {shown.map((p) => (
          <li key={p.id}>
            <button type="button" onClick={() => onPick(p)} className="flex w-full items-center gap-3 rounded-2xl px-2 py-1.5 text-left hover:bg-soft">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo(p.slug, "face")} alt="" width={40} height={40} loading="lazy" className="size-10 rounded-full" />
              <span className="min-w-0 flex-1 truncate font-semibold">{p.name}</span>
              <span className="truncate text-sm text-mute">
                {p.nation} <Flag id={p.id} />
              </span>
            </button>
          </li>
        ))}
        {!shown.length && <li className="py-8 text-center text-mute">Nobody found.</li>}
      </ul>
    </div>
  );
}

const Said = memo(function Said({ message: m, streaming }: { message: Message; streaming: boolean }) {
  if (m.role === "user") return <p className="ml-10 justify-self-end whitespace-pre-wrap rounded-[20px] rounded-br-md bg-user px-4 py-2.5 leading-relaxed [overflow-wrap:anywhere]">{m.content}</p>;
  return <Rich text={m.content} streaming={streaming} />;
});

export function Rich({ text, streaming = false }: { text: string; streaming?: boolean }) {
  return (
    <div className="prose [overflow-wrap:anywhere]">
      {blocks(text, streaming).map((b, i) =>
        b.kind === "p" ? (
          <p key={i}>
            {b.lines.map((line, n) => (
              <span key={n}>
                {n > 0 && <br />}
                <Words parts={line} />
              </span>
            ))}
          </p>
        ) : b.kind === "ul" ? (
          <ul key={i}>{b.items.map(item)}</ul>
        ) : (
          <ol key={i}>{b.items.map(item)}</ol>
        ),
      )}
    </div>
  );
}
const item = (parts: Inline[], i: number): ReactNode => (
  <li key={i}>
    <Words parts={parts} />
  </li>
);

function Words({ parts }: { parts: Inline[] }) {
  const { byId, openPlayer } = useSite();
  return parts.map((p, i) => {
    if (p.kind === "bold") return <strong key={i}>{p.text}</strong>;
    if (p.kind === "italic") return <em key={i}>{p.text}</em>;
    if (p.kind === "link")
      return (
        <a key={i} href={p.href} target="_blank" rel="noopener nofollow">
          {p.text}
        </a>
      );
    if (p.kind === "player") {
      const player = byId.get(p.id);
      // the AI can mix up codes; never show somebody's face next to another person's name
      if (!player || !sameName(p.text, player)) return <span key={i}>{p.text}</span>;
      return (
        <button key={i} type="button" className="chip" onClick={() => openPlayer(p.id)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo(player.slug, "face")} alt="" width={24} height={24} />
          <Flag id={p.id} />
          {p.text}
        </button>
      );
    }
    return <span key={i}>{p.text}</span>;
  });
}

const CoffeeLink = ({ children, className = "underline underline-offset-2 hover:text-ink" }: { children: ReactNode; className?: string }) => (
  <a href={COFFEE_URL} target="_blank" rel="noopener" data-dc-goal="coffee_click" data-dc-goal-place="chat" className={className}>
    {children}
  </a>
);

const wait = (m = 60) => (m >= 90 ? `${Math.round(m / 60)} hours` : m > 1 ? `${m} minutes` : "a minute");
const PROBLEMS: Record<Trouble["kind"], { text: (minutes?: number) => string; coffee?: boolean; retry?: boolean }> = {
  hour: { text: (m) => `That is enough questions for this hour. You can go on in ${wait(m)}.`, coffee: true },
  day: { text: (m) => `That is enough questions for today. You can go on in ${wait(m)}.`, coffee: true },
  budget: { text: () => "The chat has used up today's AI money. Voting still works.", coffee: true },
  "slow-down": { text: () => "That was quick. Wait a minute, then ask again.", retry: true },
  human: { text: () => "I could not check that you are a person. An ad blocker can cause that. Reload the page and try again.", retry: true },
  offline: { text: () => "You seem to be offline.", retry: true },
  ai: { text: () => "The answer did not come through.", retry: true },
  stopped: { text: () => "Stopped.", retry: true },
};

function Problem({ kind, minutes, onRetry }: Trouble & { onRetry: () => void }) {
  const p = PROBLEMS[kind];
  return (
    <div role="alert" className="rounded-2xl bg-soft p-4 leading-relaxed">
      <p>{p.text(minutes)}</p>
      {p.retry && (
        <button type="button" onClick={onRetry} className="btn mt-3">
          Try again
        </button>
      )}
      {p.coffee && <CoffeeLink className="btn btn-yel mt-3">Buy me a coffee</CoffeeLink>}
    </div>
  );
}

/** On large screens the chat sits next to every page. */
export function ChatDock() {
  const here = usePathname();
  if (here === "/chat") return null;
  return (
    <aside className="sticky top-(--head) hidden h-[calc(100dvh-var(--head))] w-[25rem] shrink-0 border-l-4 border-black lg:block">
      <ChatPanel />
    </aside>
  );
}
