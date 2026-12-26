// Everything that needs a server: the fan vote, the chat and the owner's numbers. All other addresses are finished files.
// The free plan allows 10 ms of CPU per request, so the AI's answer is passed on as it comes.
import { cards, knowledge, note } from "../lib/knowledge";
import { LIMITS } from "../lib/limits";
import { latest, playerById, statusAt } from "../lib/season";

interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  /** requests a minute, counted per Cloudflare location */
  PERSON: RateLimit;
  NETWORK: RateLimit;
  MODEL: string;
  AI_KEY?: string;
  SALT?: string;
  STATS_KEY?: string;
  TURNSTILE_SECRET?: string;
  // only for tests
  AI_URL?: string;
  VERIFY_URL?: string;
}

const MAX_TURNS = 12;
const MAX_HISTORY = 8_000; // characters; every one of them is paid for again with each question
const HOUR = 3_600_000;
const DAY = 24 * HOUR;

export default {
  async fetch(request, env, ctx): Promise<Response> {
    const url = new URL(request.url);
    if (!url.pathname.startsWith("/api/")) return env.ASSETS.fetch(request);
    const route = `${request.method} ${url.pathname}`;
    try {
      if (route === "GET /api/votes") return await results(url, env, ctx);
      if (route === "GET /api/stats") return await stats(request, env);
      const action = { "POST /api/hello": hello, "PUT /api/votes": vote, "POST /api/chat": chat }[route];
      if (!action) return reply({ error: "not-found" }, 404);
      // only our own pages may do anything
      if (request.headers.get("origin") !== url.origin) return reply({ error: "origin" }, 403);
      return await action(request, url, env, ctx);
    } catch (error) {
      console.error(error);
      return reply({ error: "server" }, 500);
    }
  },

  // every night: counters of past hours and days are of no use to anybody
  async scheduled(_, env) {
    await env.DB.prepare("DELETE FROM hits WHERE ends <= ?").bind(Math.floor(Date.now() / HOUR)).run();
  },
} satisfies ExportedHandler<Env>;

const reply = (body: unknown, status = 200, headers: HeadersInit = {}) => Response.json(body, { status, headers: { "cache-control": "no-store", ...headers } });

// ---------------------------------------------------------------- vote

interface Poll {
  stage: number;
  total: number;
  votes: Record<string, number>;
}

const stageOf = (value: unknown): number | null => {
  const n = typeof value === "string" && value !== "" ? Number(value) : value;
  return typeof n === "number" && Number.isInteger(n) && n >= 0 && n <= latest ? n : null;
};

const askPoll = (env: Env, stage: number) => env.DB.prepare("SELECT total, votes FROM results WHERE stage = ?").bind(stage);
const poll = (stage: number, rows: unknown[] | undefined): Poll => {
  const row = rows?.[0] as { total: number; votes: string } | undefined;
  return { stage, total: row?.total ?? 0, votes: row ? Object.fromEntries(Object.entries(JSON.parse(row.votes) as Poll["votes"]).filter(([, n]) => n > 0)) : {} };
};

const pollKey = (url: URL, stage: number) => new Request(`${url.origin}/api/votes?stage=${stage}`);

/** The same for everybody, so it may be half a minute old: one database read serves all visitors in between. */
async function results(url: URL, env: Env, ctx: ExecutionContext): Promise<Response> {
  const stage = stageOf(url.searchParams.get("stage"));
  if (stage === null) return reply({ error: "stage" }, 400);
  const key = pollKey(url, stage);
  const hit = await caches.default.match(key);
  // Never hand out the cached response itself: the zone's settings would let browsers keep it for hours.
  if (hit) return reply(await hit.json());
  const now = poll(stage, (await askPoll(env, stage).all()).results);
  ctx.waitUntil(caches.default.put(key, Response.json(now, { headers: { "cache-control": "public, max-age=30" } })));
  return reply(now);
}

async function vote(request: Request, url: URL, env: Env, ctx: ExecutionContext): Promise<Response> {
  const body = await readJson<{ stage?: unknown; player?: unknown }>(request);
  const stage = stageOf(body?.stage);
  const player = typeof body?.player === "string" ? playerById.get(body.player) : undefined;
  if (stage === null || !player) return reply({ error: "input" }, 400);
  if (statusAt(player, stage) === "out") return reply({ error: "out" }, 409);
  const who = await visitor(request, env);
  if (who instanceof Response) return who;

  // One ballot per person: it can be moved, but not for ever. A new one needs room in its network.
  const room = LIMITS.vote.network;
  const [saved, now] = await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO ballots (stage, voter, player, net, at)
       SELECT ?1, ?2, ?3, ?4, ?5
       WHERE EXISTS (SELECT 1 FROM ballots WHERE stage = ?1 AND voter = ?2)
          OR (SELECT COUNT(*) < ?6 AND COALESCE(SUM(at > ?5 - ${HOUR}), 0) < ?7 FROM ballots WHERE stage = ?1 AND net = ?4 AND at > ?5 - ${DAY})
       ON CONFLICT (stage, voter) DO UPDATE SET player = excluded.player, changes = changes + 1
         WHERE player <> excluded.player AND changes < ?8
       RETURNING player`,
    ).bind(stage, who.id, player.id, who.net, Date.now(), room.day, room.hour, LIMITS.vote.changes),
    askPoll(env, stage),
  ]);
  if (!saved!.results.length) {
    const mine = await env.DB.prepare("SELECT player FROM ballots WHERE stage = ? AND voter = ?").bind(stage, who.id).first<{ player: string }>();
    if (mine?.player !== player.id) return reply({ error: mine ? "changes" : "network" }, 429);
  }
  ctx.waitUntil(caches.default.delete(pollKey(url, stage)));
  return reply({ ...poll(stage, now!.results), mine: player.id });
}

// ---------------------------------------------------------------- chat

type Turn = { role: "user" | "assistant"; content: string };

/** What the browser sent, cut down to what we accept. Null if it is not a conversation. */
function turns(value: unknown): Turn[] | null {
  if (!Array.isArray(value) || value.length === 0) return null;
  const list: Turn[] = [];
  for (const item of value.slice(-MAX_TURNS)) {
    const { role, content } = (item ?? {}) as Partial<Turn>;
    if ((role !== "user" && role !== "assistant") || typeof content !== "string" || !content.trim()) return null;
    if (role === "user" && content.length > LIMITS.chat.question) return null;
    list.push({ role, content: content.slice(0, 4000) });
  }
  let size = list.reduce((n, t) => n + t.content.length, 0);
  while (list.length > 1 && (size > MAX_HISTORY || list[0]!.role === "assistant")) size -= list.shift()!.content.length;
  return list.at(-1)?.role === "user" ? list : null;
}

async function chat(request: Request, _: URL, env: Env): Promise<Response> {
  if (!env.AI_KEY) return reply({ error: "ai" }, 503);
  const body = await readJson<{ level?: unknown; messages?: unknown }>(request);
  const level = stageOf(body?.level);
  const messages = turns(body?.messages);
  if (level === null || !messages) return reply({ error: "input" }, 400);
  const who = await visitor(request, env);
  if (who instanceof Response) return who;

  const { person, network, site } = LIMITS.chat;
  const [hour, day] = [Math.floor(Date.now() / HOUR) + 1, (Math.floor(Date.now() / DAY) + 1) * 24];
  const counters: Counter[] = [
    [`d:v:${who.id}`, day, person.day],
    [`d:n:${who.net}`, day, network.day],
    [`h:v:${who.id}`, hour, person.hour],
    [`h:n:${who.net}`, hour, network.hour],
    ["d:all", day, site.day],
  ];
  const [taken, votes] = await env.DB.batch<Record<string, unknown>>([take(env, counters), askPoll(env, level)]);
  if (!taken!.results.length) {
    const full = await firstFull(env, counters);
    if (full === 4) return reply({ error: "budget" }, 503);
    const ends = counters[full]![1] * HOUR;
    return reply({ error: full < 2 ? "day" : "hour", minutes: Math.max(1, Math.ceil((ends - Date.now()) / 60_000)) }, 429);
  }

  const question = messages.pop()!;
  const talk = [...messages, question].map((m) => m.content).join("\n");
  const answer = await askAi(
    env,
    {
      model: env.MODEL,
      stream: true,
      stream_options: { include_usage: true },
      max_completion_tokens: 1_500,
      reasoning: { effort: "low" }, // without any, it miscounts ("how many from Europe are left?")
      providerOptions: { gateway: { caching: "auto" } },
      // The long part never changes for a level, so the provider can keep it: a tenth of the price.
      // What changes (votes, date, the players asked about) travels with the question at the very end.
      messages: [
        { role: "system", content: knowledge(level) },
        ...messages,
        { role: "user", content: `${note(poll(level, votes!.results))}${cards(talk, level)}\n\n${question.content}` },
      ],
    },
    request.signal,
  ).catch(async (error) => {
    if (!request.signal.aborted) await giveBack(env, counters); // whoever breaks off has still used the AI
    throw error;
  });
  if (!answer.ok || !answer.body) {
    console.error("ai", answer.status, (await answer.text()).slice(0, 500));
    await giveBack(env, counters);
    // 402 is what the Gateway says when the key has spent its budget
    return reply({ error: answer.status === 402 ? "budget" : "ai" }, 503);
  }
  const reached = (key: string) => Number(taken!.results.find((r) => r.who === key)?.n ?? 0);
  return new Response(answer.body.pipeThrough(meter(env, level)), {
    headers: {
      "content-type": "text/event-stream; charset=utf-8",
      "cache-control": "no-store",
      "x-questions-left": String(Math.max(0, Math.min(person.hour - reached(`h:v:${who.id}`), person.day - reached(`d:v:${who.id}`)))),
    },
  });
}

/** A busy or stumbling AI gets a second chance. No money left, or a question it will not take: asking again would not help. */
async function askAi(env: Env, order: object, visitorLeft: AbortSignal): Promise<Response> {
  const send = () =>
    fetch(`${env.AI_URL ?? "https://ai-gateway.vercel.sh/v1"}/chat/completions`, {
      method: "POST",
      headers: { authorization: `Bearer ${env.AI_KEY}`, "content-type": "application/json" },
      signal: visitorLeft,
      body: JSON.stringify(order),
    });
  const first = await send();
  if (first.ok || (first.status < 500 && first.status !== 429)) return first;
  await first.body?.cancel();
  return send();
}

// ---------------------------------------------------------------- what the AI costs

interface Used {
  in: number;
  hit: number;
  out: number;
  usd: number;
}

/** Lets the answer through untouched, reads the price from its last lines, books it and tells the page. */
function meter(env: Env, level: number): TransformStream<Uint8Array, Uint8Array> {
  const decoder = new TextDecoder();
  let tail = "";
  return new TransformStream({
    transform(chunk, controller) {
      controller.enqueue(chunk);
      tail = (tail + decoder.decode(chunk, { stream: true })).slice(-6_000);
    },
    async flush(controller) {
      try {
        const used = lastUsage(tail);
        if (used) controller.enqueue(new TextEncoder().encode(`data: ${JSON.stringify({ used: { ...used, cents: await book(env, level, used) } })}\n\n`));
      } catch (error) {
        console.error("meter", error); // the visitor has the answer; bookkeeping must never spoil it
      }
    },
  });
}

function lastUsage(tail: string): Used | null {
  for (const line of tail.split("\n").reverse()) {
    if (!line.startsWith("data: {") || !line.includes('"usage"')) continue;
    try {
      const { usage: u } = JSON.parse(line.slice(6));
      if (u) return { in: u.prompt_tokens ?? 0, hit: u.prompt_tokens_details?.cached_tokens ?? 0, out: u.completion_tokens ?? 0, usd: Number(u.cost ?? 0) };
    } catch {
      // the first line of the tail can be cut in half
    }
  }
  return null;
}

/** Adds an answer to the books and says how many whole cents have been spent since the last report. */
async function book(env: Env, level: number, used: Used): Promise<number> {
  const [, told] = await env.DB.batch<{ before: number; now: number }>([
    env.DB.prepare(
      `INSERT INTO ai_days (day, level, answers, tok_in, tok_hit, tok_out, nano_usd) VALUES (date(), ?1, 1, ?2, ?3, ?4, ?5)
       ON CONFLICT (day, level) DO UPDATE SET answers = answers + 1, tok_in = tok_in + ?2, tok_hit = tok_hit + ?3, tok_out = tok_out + ?4, nano_usd = nano_usd + ?5`,
    ).bind(level, used.in, used.hit, used.out, Math.round(used.usd * 1e9)),
    env.DB.prepare("SELECT cents AS before, (SELECT SUM(nano_usd) FROM ai_days) / 10000000 AS now FROM ai_told"),
    env.DB.prepare("UPDATE ai_told SET cents = (SELECT SUM(nano_usd) FROM ai_days) / 10000000 WHERE cents < (SELECT SUM(nano_usd) FROM ai_days) / 10000000"),
  ]);
  const row = told?.results[0];
  return row ? Math.max(0, row.now - row.before) : 0;
}

/** The owner's numbers: node tools/stats.mjs */
async function stats(request: Request, env: Env): Promise<Response> {
  const { net } = await network(request, env);
  if (!(await env.PERSON.limit({ key: `stats:${net}` })).success) return reply({ error: "slow-down" }, 429);
  const given = new TextEncoder().encode(request.headers.get("authorization")?.replace(/^Bearer /, "") ?? "");
  const right = new TextEncoder().encode(env.STATS_KEY ?? "");
  if (!right.length || given.length !== right.length || !crypto.subtle.timingSafeEqual(given, right)) return reply({ error: "key" }, 401);
  const [polls, votes, ai] = await env.DB.batch<Record<string, string | number>>([
    env.DB.prepare("SELECT stage, total, votes FROM results ORDER BY stage DESC"),
    env.DB.prepare("SELECT date(at / 1000, 'unixepoch') AS day, COUNT(*) AS votes FROM ballots GROUP BY day ORDER BY day DESC LIMIT 30"),
    env.DB.prepare("SELECT day, SUM(answers) AS answers, SUM(tok_in) AS tok_in, SUM(tok_hit) AS tok_hit, SUM(tok_out) AS tok_out, SUM(nano_usd) / 1e9 AS usd FROM ai_days GROUP BY day ORDER BY day DESC LIMIT 60"),
  ]);
  return reply({ model: env.MODEL, polls: polls!.results.map((r) => poll(Number(r.stage), [r])), votes: votes!.results, ai: ai!.results });
}

// ---------------------------------------------------------------- who is asking

interface Who {
  id: string;
  net: string;
}

const COOKIE = "bg3";
const seal = async (env: Env, text: string) => {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(`pass|${env.SALT ?? "local"}`), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(text))).slice(0, 16));
};

/** The id and expiry in the visitor's cookie, if we wrote it. */
async function pass(request: Request, env: Env): Promise<{ id: string; until: number } | null> {
  const [, id, until, signed] = request.headers.get("cookie")?.match(new RegExp(`(?:^|; )${COOKIE}=([0-9a-f-]{36})\\.(\\d+)\\.([0-9a-f]{32})(?:;|$)`)) ?? [];
  return id && signed === (await seal(env, `${id}.${until}`)) ? { id, until: Number(until) } : null;
}

/**
 * Before the first vote or question, and again every few hours, the page shows that it is not run by a bot
 * (Turnstile, Cloudflare's invisible check). It gets a random id, signed, so nobody can make up more of them.
 */
async function hello(request: Request, url: URL, env: Env): Promise<Response> {
  const { net, ip } = await network(request, env);
  if (!(await env.NETWORK.limit({ key: net })).success) return reply({ error: "slow-down" }, 429);
  if (env.TURNSTILE_SECRET) {
    const proof = (await readJson<{ proof?: unknown }>(request))?.proof;
    if (typeof proof !== "string" || !proof || proof.length > 2_048) return reply({ error: "human" }, 403);
    const check = await fetch(env.VERIFY_URL ?? "https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ secret: env.TURNSTILE_SECRET, response: proof, remoteip: ip }),
      signal: AbortSignal.timeout(6_000),
    });
    if (!((await check.json()) as { success: boolean }).success) return reply({ error: "human" }, 403);
  }
  const id = (await pass(request, env))?.id ?? crypto.randomUUID(); // random, says nothing about the person
  const until = Date.now() + LIMITS.pass * HOUR;
  const value = `${id}.${until}.${await seal(env, `${id}.${until}`)}`;
  return reply({ until }, 200, { "set-cookie": `${COOKIE}=${value}; Path=/api; Max-Age=${90 * 86_400}; HttpOnly; SameSite=Lax${url.protocol === "https:" ? "; Secure" : ""}` });
}

/** Who is voting or asking, or the refusal to send back. */
async function visitor(request: Request, env: Env): Promise<Who | Response> {
  const { net } = await network(request, env);
  if (!(await env.NETWORK.limit({ key: net })).success) return reply({ error: "slow-down" }, 429);
  const known = await pass(request, env);
  if (!known || known.until < Date.now()) return reply({ error: "pass" }, 401); // the page says hello and tries again
  if (!(await env.PERSON.limit({ key: known.id })).success) return reply({ error: "slow-down" }, 429);
  return { id: known.id, net };
}

/** The visitor's network as a salted hash. The address itself is never stored. */
async function network(request: Request, env: Env): Promise<{ net: string; ip: string | undefined }> {
  const ip = request.headers.get("cf-connecting-ip") ?? undefined;
  // a home with IPv6 owns at least a /56, so only the first seven bytes of the address mean anything
  const part = ip?.includes(":") ? expand(ip).slice(0, 4).map((x) => x.padStart(4, "0")).join("").slice(0, 14) : (ip ?? "local");
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${env.SALT ?? "local"}|${part}`));
  return { net: hex(new Uint8Array(bytes).slice(0, 12)), ip };
}

const hex = (bytes: Uint8Array) => [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");

function expand(ip: string): string[] {
  const [head = "", tail] = ip.toLowerCase().split("::");
  const a = head ? head.split(":") : [];
  const b = tail ? tail.split(":") : [];
  return tail === undefined ? a : [...a, ...Array<string>(Math.max(0, 8 - a.length - b.length)).fill("0"), ...b];
}

// ---------------------------------------------------------------- counting

type Counter = [who: string, ends: number, most: number];
const rows = (list: Counter[], width: number) => list.map((_, i) => `(${Array.from({ length: width }, (_, j) => `?${i * width + j + 1}`).join(", ")})`).join(", ");

/** Adds one to every counter, or to none of them if one is full. So a refused question uses up nothing. */
const take = (env: Env, list: Counter[]) =>
  env.DB.prepare(
    `WITH want (who, ends, most) AS (VALUES ${rows(list, 3)})
     INSERT INTO hits (who, ends, n) SELECT who, ends, 1 FROM want
     WHERE NOT EXISTS (SELECT 1 FROM want JOIN hits USING (who, ends) WHERE n >= most)
     ON CONFLICT (who, ends) DO UPDATE SET n = n + 1 RETURNING who, n`,
  ).bind(...list.flat());

async function firstFull(env: Env, list: Counter[]): Promise<number> {
  const { results: now } = await env.DB.prepare(`SELECT who, n FROM hits WHERE (who, ends) IN (VALUES ${rows(list, 2)})`)
    .bind(...list.flatMap(([who, ends]) => [who, ends]))
    .all<{ who: string; n: number }>();
  return Math.max(0, list.findIndex(([who, , most]) => (now.find((r) => r.who === who)?.n ?? 0) >= most));
}

const giveBack = (env: Env, list: Counter[]) =>
  env.DB.prepare(`UPDATE hits SET n = n - 1 WHERE (who, ends) IN (VALUES ${rows(list, 2)})`)
    .bind(...list.flatMap(([who, ends]) => [who, ends]))
    .run();

async function readJson<T>(request: Request): Promise<T | null> {
  if (Number(request.headers.get("content-length") ?? 0) > 60_000) return null;
  try {
    return (await request.json()) as T;
  } catch {
    return null;
  }
}
