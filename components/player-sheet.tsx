"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { SITE } from "@/lib/links";
import { nameFrom } from "@/lib/nations";
import { track } from "@/lib/track";
import { Close } from "./marks";
import { Flag, photo } from "./photo";
import { useSite, type Topic } from "./state";
import { warmUp } from "./use-chat";

function ShareButton({ id, slug, name, nation, focus }: { id: string; slug: string; name: string; nation: string; focus: boolean }) {
  const [done, setDone] = useState(false);
  const share = async () => {
    const url = `${SITE}/contestants/${slug}`;
    const text = `I'm backing ${nameFrom({ id, name, nation })} to win Beast Games Season 3. Who's your pick?`;
    track("share", { player: id });
    try {
      if (navigator.share) await navigator.share({ text, url });
      else {
        await navigator.clipboard.writeText(`${text} ${url}`);
        setDone(true);
        setTimeout(() => setDone(false), 2500);
      }
    } catch {
      // closing the share menu is not an error
    }
  };
  return (
    // eslint-disable-next-line jsx-a11y/no-autofocus
    <button type="button" autoFocus={focus} onClick={share} className="btn btn-yel">
      {done ? "Copied" : "Share my pick"}
    </button>
  );
}

/** Opens the chat with the subject already picked. */
export function AskButton({ topic, onAsk, children = "Ask the chat" }: { topic: Topic; onAsk?: () => void; children?: string }) {
  const { setTopic, level, setPicker } = useSite();
  const router = useRouter();
  return (
    <button
      type="button"
      className="btn"
      onClick={() => {
        onAsk?.();
        if (level === null) return setPicker(true);
        setTopic(topic);
        if (matchMedia("(min-width: 1024px)").matches) document.getElementById("ask")?.focus();
        else router.push("/chat");
      }}
    >
      {children}
    </button>
  );
}

/** Vote and ask, wherever a player is shown. */
export function PlayerActions({ id, onAsk }: { id: string; onAsk?: () => void }) {
  const { byId, level, setPicker, mine, vote, voting, tally, failed } = useSite();
  const [error, setError] = useState<string | null>(null);
  const [fresh, setFresh] = useState(false); // voted just now: the button they pressed is gone, so the keyboard needs a new place
  const p = byId.get(id);
  if (failed)
    return (
      <button type="button" onClick={() => location.reload()} className="btn">
        Could not load the vote. Reload
      </button>
    );
  if (level === null || !p)
    return (
      <button type="button" onClick={() => setPicker(true)} className="btn btn-pink" disabled={level !== null}>
        Vote for this player
      </button>
    );
  const picked = mine === id;
  const share = tally?.total ? Math.round((100 * (tally.votes[id] ?? 0)) / tally.total) : 0;
  return (
    <div>
      <div role="status">
        {picked && (
          <p className="slam mb-6 inline-block rounded-xl border-4 border-black bg-btn px-4 py-2.5 text-white">
            <span className="big text-lg">Your pick</span> {tally?.total ? <span className="tag ml-1 text-lg text-yel">{share}%</span> : null}
          </p>
        )}
      </div>
      <div className="flex flex-wrap gap-2.5">
        {p.status === "out" ? (
          <Link href="/" className="btn btn-pink">
            Vote for someone still in
          </Link>
        ) : picked ? (
          <ShareButton {...p} focus={fresh} />
        ) : (
          <button type="button" disabled={voting !== null} onClick={() => (setFresh(true), vote(id).then(setError))} className="btn btn-pink min-w-32">
            {voting === id ? "Voting" : mine ? `Switch to ${p.name}` : `Vote for ${p.name}`}
          </button>
        )}
        <AskButton topic={{ kind: "player", id }} onAsk={onAsk} />
      </div>
      {error && (
        <p role="alert" className="mt-3 font-medium text-name">
          {error}
        </p>
      )}
    </div>
  );
}

let bios: Promise<Record<string, string>> | null = null;
/** Fetched once, with the first player somebody opens. */
function useBio(id: string | undefined) {
  const [all, setAll] = useState<Record<string, string>>({});
  useEffect(() => {
    if (!id) return;
    bios ??= fetch("/data/bios.json").then((r) => (r.ok ? r.json() : Promise.reject(r.status)));
    bios.then(setAll, () => (bios = null));
  }, [id]);
  return id ? all[id] : undefined;
}

export function PlayerSheet() {
  const { sheet, openPlayer, byId } = useSite();
  const box = useRef<HTMLDialogElement>(null);
  const here = usePathname();
  const p = sheet ? byId.get(sheet) : undefined;
  const bio = useBio(p?.id);
  const close = () => openPlayer(null);

  useEffect(() => {
    if (p) {
      box.current?.showModal();
      warmUp();
    } else box.current?.close();
  }, [p]);
  useEffect(() => openPlayer(null), [here, openPlayer]);

  return (
    <dialog
      ref={box}
      onClose={close}
      onClick={(e) => e.target === box.current && close()}
      aria-label={p ? `${p.name}, ${p.nation}` : undefined}
      className="box thin-scroll m-auto max-h-[92dvh] w-[min(94vw,52rem)] overflow-y-auto max-sm:mb-0 max-sm:w-full max-sm:max-w-none max-sm:rounded-b-none max-sm:border-x-0 max-sm:border-b-0"
    >
      {p && (
        <div className="relative grid sm:grid-cols-[20rem_1fr]">
          <button type="button" onClick={close} aria-label="Close" className="round absolute right-3 top-3 z-10 text-lg">
            <Close />
          </button>
          <span className="shot whole aspect-auto! max-sm:h-72 sm:border-b-0! sm:border-r-4 sm:border-black">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo(p.slug, 480)} alt={`${p.name}, ${p.nation}`} width={480} height={520} />
          </span>
          <div className="flex flex-col p-5 sm:p-7">
            <p className="tag pr-12 text-lg text-name">
              <Flag id={p.id} /> {p.nation}
            </p>
            <h2 className="big mt-2 text-[2.200rem]">{p.name}</h2>
            <p className="mt-3 font-medium leading-relaxed">{p.about}.</p>
            <p className="mt-2 min-h-[4.800rem] leading-relaxed text-mute">{bio}</p>
            {p.fate && (
              <p className="mt-4 flex items-center gap-2.5 font-semibold">
                <span className={`size-3.5 rounded-full border-2 border-black ${p.status === "in" ? "bg-[#cdfc18]" : p.status === "city" ? "bg-yel" : "bg-mute"}`} />
                {p.fate}
              </p>
            )}
            {p.journey.length > 0 && (
              <ol className="mt-4 grid gap-2.5 text-[0.95rem] leading-relaxed">
                {p.journey.map((j, i) => (
                  <li key={i} className="flex gap-3">
                    <span className="tag mt-1 shrink-0 text-name">Ep {j.episode}</span>
                    {j.what}
                  </li>
                ))}
              </ol>
            )}
            <Link href={`/contestants/${p.slug}`} onClick={close} className="link mt-5 self-start text-sm">
              {p.name}&apos;s page
            </Link>
            {/* always in reach, however long the story above is */}
            <div className="sticky bottom-0 -mx-5 mt-auto bg-card px-5 pt-4 max-sm:-mb-5 max-sm:mt-5 max-sm:border-t-4 max-sm:border-black max-sm:pb-[calc(1rem+env(safe-area-inset-bottom))]">
              <PlayerActions id={p.id} onAsk={close} />
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}
