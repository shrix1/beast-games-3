"use client";
// The invisible bot check in front of votes and questions (worker/index.ts, hello). Most people never notice it.
const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE; // not set on your own computer: no check there
const KEPT = "bg3:pass";

interface Turnstile {
  render: (box: HTMLElement, options: Record<string, unknown>) => string;
  remove: (id: string) => void;
}
const turnstile = () => (window as { turnstile?: Turnstile }).turnstile;

/** Asks Cloudflare whether a person sits here. Throws "human" if it cannot tell. */
function proof(key: string): Promise<string> {
  return new Promise((done, failed) => {
    const no = () => failed(new Error("human"));
    const box = document.createElement("div");
    const run = () => {
      document.body.append(box);
      let id = "";
      const end = (f: () => void) => () => {
        clearTimeout(timer);
        f();
        setTimeout(() => (turnstile()?.remove(id), box.remove()));
      };
      const timer = setTimeout(end(no), 15_000);
      id = turnstile()!.render(box, { sitekey: key, callback: (token: string) => end(() => done(token))(), "error-callback": end(no), "timeout-callback": end(no) });
    };
    if (turnstile()) return run();
    const script = Object.assign(document.createElement("script"), { src: "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit", onload: run, onerror: no });
    document.head.append(script);
  });
}

let until = 0;
let running: Promise<void> | null = null;

/** Gets a pass if there is none. Called early (when a player or the chat is opened), so nobody waits for it later. */
export function hello(): Promise<void> {
  try {
    until ||= Number(localStorage.getItem(KEPT)) || 0;
  } catch {}
  if (until > Date.now() + 60_000) return Promise.resolve();
  return (running ??= (async () => {
    const body = JSON.stringify(SITE_KEY ? { proof: await proof(SITE_KEY) } : {});
    const r = await fetch("/api/hello", { method: "POST", headers: { "content-type": "application/json" }, body });
    const said = (await r.json()) as { until?: number; error?: string };
    if (!said.until) throw new Error(said.error ?? "server");
    keep(said.until);
  })().finally(() => (running = null)));
}
function keep(value: number) {
  until = value;
  try {
    localStorage.setItem(KEPT, String(value));
  } catch {}
}

/** A request that needs a pass. Throws an Error whose message is the reason the server gave. */
export async function send(method: "PUT" | "POST", path: string, body: unknown, signal?: AbortSignal): Promise<Response> {
  const go = async () => {
    await hello();
    return fetch(path, { method, headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal });
  };
  let r = await go();
  if (r.status === 401) {
    keep(0); // it ran out, or the cookie was deleted
    r = await go();
  }
  if (r.ok) return r;
  const { error, minutes } = (await r.json().catch(() => ({}))) as { error?: string; minutes?: number };
  throw Object.assign(new Error(error ?? "server"), { minutes });
}
