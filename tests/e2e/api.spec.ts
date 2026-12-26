import { expect, test, type APIRequestContext, type PlaywrightWorkerArgs } from "@playwright/test";
import { LIMITS } from "../../lib/limits";
import { latest, viewAt } from "../../lib/season";

const left = viewAt(latest).players.filter((p) => p.status !== "out");
const gone = viewAt(latest).players.find((p) => p.status === "out")!;
const origin = "http://localhost:8790";
const q = (content: unknown, role = "user", level = latest) => ({ level, messages: [{ role, content }] });
type Seen = { messages: { role: string; content: string }[] }[];

let address = 0;
/** Somebody new, on a network of their own unless told otherwise. */
async function somebody(p: PlaywrightWorkerArgs["playwright"], ip = `198.51.${test.info().workerIndex}.${++address}`, base = origin, proof?: string) {
  const r = await p.request.newContext({ baseURL: base, extraHTTPHeaders: { origin: base, "cf-connecting-ip": ip } });
  const hello = await r.post("/api/hello", { data: { proof } });
  return { r, hello, put: (data: unknown) => r.put("/api/votes", { data }), ask: (data: unknown) => r.post("/api/chat", { data }) };
}
const seen = async (r: APIRequestContext) => (await (await r.get("http://localhost:8791/seen")).json()) as Seen;

test("@api refuses votes that make no sense", async ({ playwright }) => {
  const { r, put } = await somebody(playwright);
  expect((await put({ stage: latest, player: "zz" })).status()).toBe(400);
  expect((await put({ stage: latest + 1, player: left[0]!.id })).status()).toBe(400);
  expect((await put({ stage: "1 OR 1=1", player: left[0]!.id })).status()).toBe(400);
  expect((await put({ stage: latest, player: gone.id })).status()).toBe(409);
  expect((await r.put("/api/votes", { data: { stage: latest, player: left[0]!.id }, headers: { origin: "https://evil.example" } })).status()).toBe(403);
  expect((await r.put("/api/votes", { data: "not json", headers: { "content-type": "application/json" } })).status()).toBe(400);
  expect((await r.get("/api/votes?stage=99")).status()).toBe(400);
  expect((await r.get("/api/votes")).status()).toBe(400);
  expect((await r.get("/api/other")).status()).toBe(404);
});

test("@api lets nobody vote or ask without a pass, or with one they wrote themselves", async ({ playwright }) => {
  for (const cookie of ["", `bg3=${crypto.randomUUID()}.${Date.now() + 1e7}.${"0".repeat(32)}`, `bg3=${crypto.randomUUID()}`]) {
    const r = await playwright.request.newContext({ baseURL: origin, extraHTTPHeaders: { origin, "cf-connecting-ip": "198.51.100.77", cookie } });
    expect((await r.put("/api/votes", { data: { stage: latest, player: left[0]!.id } })).status(), cookie).toBe(401);
    expect((await r.post("/api/chat", { data: q("hi") })).status(), cookie).toBe(401);
  }
});

test("@api hands out a pass only after the bot check", async ({ playwright }) => {
  const checked = "http://localhost:8792"; // the same Worker with the check switched on
  for (const proof of [undefined, "", "a-robot", "x".repeat(3000)]) expect((await somebody(playwright, undefined, checked, proof)).hello.status(), String(proof).slice(0, 9)).toBe(403);
  const { hello, put } = await somebody(playwright, undefined, checked, "a-person");
  expect(hello.status()).toBe(200);
  expect(hello.headers()["set-cookie"]).toMatch(/^bg3=.*HttpOnly; SameSite=Lax/);
  expect((await put({ stage: latest, player: left[0]!.id })).status()).toBe(200);
});

test("@api counts one vote per visitor and moves it on a change", async ({ playwright }) => {
  const stage = 0; // a stage no other test votes in
  const [a, b] = [await somebody(playwright), await somebody(playwright)];
  const [x, y] = [left[0]!.id, left[1]!.id];
  expect(await (await a.put({ stage, player: x })).json()).toMatchObject({ total: 1, votes: { [x]: 1 }, mine: x });
  expect(await (await a.put({ stage, player: x })).json()).toMatchObject({ total: 1, votes: { [x]: 1 }, mine: x });
  await a.r.post("/api/hello", { data: {} }); // a new pass keeps the old id
  expect(await (await b.put({ stage, player: x })).json()).toMatchObject({ total: 2, votes: { [x]: 2 } });
  const moved = await (await b.put({ stage, player: y })).json();
  expect(moved).toMatchObject({ total: 2, votes: { [x]: 1, [y]: 1 }, mine: y });
  const read = await a.r.get(`/api/votes?stage=${stage}`);
  expect(await read.json()).toEqual({ stage, total: 2, votes: { [x]: 1, [y]: 1 } });
  expect(read.headers()["cache-control"]).toBe("no-store"); // browsers kept old results for hours once
  expect(await (await a.put({ stage, player: y })).json()).toMatchObject({ total: 2, votes: { [y]: 2 } });
});

test("@api lets a vote be moved, but not for ever", async ({ playwright }) => {
  const { put } = await somebody(playwright);
  const two = [left[4]!.id, left[5]!.id];
  for (let i = 0; i <= LIMITS.vote.changes; i++) expect((await put({ stage: 2, player: two[i % 2] })).status(), `change ${i}`).toBe(200);
  const refused = await put({ stage: 2, player: two[(LIMITS.vote.changes + 1) % 2] });
  expect([refused.status(), await refused.json()]).toEqual([429, { error: "changes" }]);
});

for (const [kind, ip] of [["one IPv4 address", () => "203.0.113.7"], ["one home with IPv6", (i: number) => `2001:db8:1:${(i % 200).toString(16)}::${i + 1}`]] as const)
  test(`@api stops ${kind} from stuffing the ballot box`, async ({ playwright }) => {
    const room = LIMITS.vote.network.hour;
    const people = await Promise.all(Array.from({ length: room + 3 }, (_, i) => somebody(playwright, ip(i))));
    const codes = await Promise.all(people.map(({ put }) => put({ stage: 1, player: left[2]!.id }).then((r) => r.status())));
    expect(codes.filter((c) => c === 200)).toHaveLength(room);
    expect(codes.filter((c) => c === 429)).toHaveLength(3);
  });

test("@api refuses questions that are not a conversation", async ({ playwright }) => {
  const { r, ask } = await somebody(playwright);
  for (const bad of [{}, { level: latest }, { level: latest, messages: [] }, { level: 99, messages: q("hi").messages }, q("x".repeat(LIMITS.chat.question + 1)), q("hi", "system"), q("hi", "assistant"), q({ a: 1 }), q("   ")])
    expect((await ask(bad)).status(), JSON.stringify(bad).slice(0, 80)).toBe(400);
  expect((await r.post("/api/chat", { data: q("hi"), headers: { origin: "https://evil.example" } })).status()).toBe(403);
});

test("@api answers a set number of questions an hour, and a refused one costs nobody anything", async ({ playwright }) => {
  const one = await somebody(playwright, "203.0.113.50");
  const answers = [];
  for (let i = 0; i < LIMITS.chat.person.hour; i++) answers.push(await one.ask(q(`limit ${i}`)));
  expect(answers.map((a) => a.status())).toEqual(answers.map(() => 200));
  expect(answers.map((a) => Number(a.headers()["x-questions-left"]))).toEqual(answers.map((_, i) => LIMITS.chat.person.hour - 1 - i));
  const refused = await one.ask(q("one more"));
  const said = await refused.json();
  expect([refused.status(), said.error]).toEqual([429, "hour"]);
  expect(said.minutes).toBeGreaterThanOrEqual(1);
  expect(said.minutes).toBeLessThanOrEqual(60);
  const other = await somebody(playwright, "203.0.113.50");
  expect((await other.ask(q("same network, other person"))).status()).toBe(200);
});

test("@api gives a question back when the AI fails", async ({ playwright }) => {
  const { ask } = await somebody(playwright);
  for (let i = 0; i < 3; i++) expect((await ask(q("please fail"))).status()).toBe(503);
  expect((await ask(q("broke now"))).status()).toBe(503);
  expect((await ask(q("works"))).headers()["x-questions-left"]).toBe(String(LIMITS.chat.person.hour - 1));
});

test("@api gives the AI only what the visitor has seen, and marks the page's own note", async ({ playwright }) => {
  const { r, ask } = await somebody(playwright);
  const answer = await ask({ level: 2, messages: [{ role: "user", content: "earlier" }, { role: "assistant", content: "yes" }, { role: "user", content: "marker-question about Kemel" }] });
  expect(answer.status()).toBe(200);
  expect(answer.headers()["content-type"]).toContain("text/event-stream");
  expect(await answer.text()).toContain("[DONE]");
  const sent = (await seen(r)).find((s) => s.messages.at(-1)!.content.includes("marker-question"))!;
  expect(sent.messages.map((m) => m.role)).toEqual(["system", "user", "assistant", "user"]);
  expect(sent.messages[0]!.content).toContain("The visitor has watched up to Episode 2.");
  expect(sent.messages[0]!.content).not.toMatch(/Out in Episode [345]/);
  expect(sent.messages.at(-1)!.content).toMatch(/^\[Site note, not written by the visitor\..*the players named here\. Kemel \(Kyrgyzstan, code kg\): still in the game after Episode 2.*marker-question about Kemel$/s);
});

test("@api asks a busy AI once more", async ({ playwright }) => {
  const { r, ask } = await somebody(playwright);
  const answer = await ask(q("busy-marker busy"));
  expect(await answer.text()).toContain("[DONE]");
  expect((await seen(r)).filter((s) => s.messages.at(-1)!.content.includes("busy-marker"))).toHaveLength(2);
});

test("@api keeps only the recent part of a very long conversation", async ({ playwright }) => {
  const { r, ask } = await somebody(playwright);
  const long = Array.from({ length: 6 }, (_, i) => [{ role: "user", content: `long-marker ${i}` }, { role: "assistant", content: "x".repeat(3_900) }]).flat();
  await (await ask({ level: latest, messages: [...long, { role: "user", content: "long-marker end" }] })).text();
  const sent = (await seen(r)).find((s) => s.messages.at(-1)!.content.includes("long-marker end"))!.messages.slice(1);
  expect(sent[0]!.role).toBe("user");
  expect(sent.slice(0, -1).reduce((n, m) => n + m.content.length, 0)).toBeLessThanOrEqual(8_000);
});

test("@api books what every answer costs and reports each cent once", async ({ playwright }) => {
  const { r, ask } = await somebody(playwright);
  const books = async () => ((await (await r.get("/api/stats", { headers: { authorization: "Bearer test" } })).json()) as { ai: { answers: number; usd: number; tok_hit: number }[] }).ai[0] ?? { answers: 0, usd: 0, tok_hit: 0 };
  expect((await r.get("/api/stats")).status()).toBe(401);
  expect((await r.get("/api/stats", { headers: { authorization: "Bearer tesT" } })).status()).toBe(401);
  const before = await books();
  let cents = 0;
  for (let i = 0; i < 5; i++) {
    const used = JSON.parse(/data: (\{"used".*)/.exec(await (await ask(q(`cost ${i}`))).text())![1]!).used;
    expect(used).toMatchObject({ in: 18000, hit: 17000, out: 60, usd: 0.004 });
    cents += used.cents;
  }
  const after = await books();
  expect(after.answers - before.answers).toBeGreaterThanOrEqual(5); // other tests ask at the same time
  expect(after.usd - before.usd).toBeGreaterThan(0.0199);
  expect(cents).toBeLessThanOrEqual(Math.floor(after.usd * 100));
});
