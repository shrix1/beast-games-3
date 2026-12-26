// Is the published site complete? Reads only, casts no vote and asks no question. node tools/check-live.mjs [site] [photos]
import { readFileSync } from "node:fs";

const [site = "https://beastgames3.shrix1.com", photos = `https://${readFileSync("tools/photos-host", "utf8").trim()}`] = process.argv.slice(2);
const players = JSON.parse(readFileSync("data/players.json", "utf8"));
const latest = Math.max(...JSON.parse(readFileSync("data/episodes.json", "utf8")).filter((e) => e.recap).map((e) => e.number));
const built = /<title>([^<]*)/.exec(readFileSync("out/who-is-left.html", "utf8"))[1];
const p = players[7].slug;

const get = (url, init) => fetch(url, { redirect: "manual", signal: AbortSignal.timeout(15_000), headers: { "user-agent": "Mozilla/5.0 site-check" }, ...init });
const has = (text) => async (r) => r.status === 200 && (await r.text()).includes(text);
const goes = (to) => (r) => r.status === 301 && r.headers.get("location") === to;
const checks = [
  ["home page", site, has("196 nations.")],
  ["newest build", `${site}/who-is-left`, has(built)],
  ["players of the newest episode", `${site}/data/level-${latest}.json`, async (r) => (await r.json()).players.length === 196],
  ["player page", `${site}/contestants/${p}`, has(players[7].name)],
  ["preview picture", `${site}/og/${p}.jpg`, (r) => r.status === 200 && r.headers.get("content-type") === "image/jpeg"],
  ["photo, own copy", `${site}/players/${p}-240.webp`, (r) => r.status === 200],
  ["photo, fast address", `${photos}/players/${p}-240.webp`, (r) => r.status === 200 && r.headers.get("content-type") === "image/webp"],
  ["vote results, never kept by browsers", `${site}/api/votes?stage=${latest}`, async (r) => {
    // the second answer comes from Cloudflare's cache, which once let browsers keep it for hours
    const again = await get(r.url);
    return [r, again].every((x) => x.headers.get("cache-control") === "no-store") && typeof (await r.json()).total === "number";
  }],
  ["the bot check is on", `${site}/api/hello`, async (r) => r.status === 403 && (await r.json()).error === "human", { method: "POST", body: "{}", headers: { origin: site, "content-type": "application/json" } }],
  ["no vote without a pass", `${site}/api/votes`, (r) => r.status === 401, { method: "PUT", body: JSON.stringify({ stage: latest, player: "kg" }), headers: { origin: site, "content-type": "application/json" } }],
  ["the owner's numbers are locked", `${site}/api/stats`, (r) => r.status === 401],
  ["analytics are on", site, has("https://analytics.shrix1.com/js/script.js")],
  ["fonts", `${site}/fonts/archivo-latin.woff2`, (r) => r.status === 200 && r.headers.get("content-type") === "font/woff2"],
  ["foreign pages may not vote", `${site}/api/votes`, (r) => r.status === 403, { method: "PUT", body: "{}", headers: { origin: "https://example.com" } }],
  ["sitemap", `${site}/sitemap.xml`, has(`${site}/contestants/${p}`)],
  ["missing page", `${site}/nowhere`, (r) => r.status === 404],
  ["second address forwards", "https://mrbeastgames3.shrix1.com/episodes?x=1", goes(`${site}/episodes?x=1`)],
  ["short address forwards", "https://bg.shrix1.com/", goes(`${site}/`)],
];

let open = checks;
for (let round = 0; open.length && round < 12; round++) {
  if (round) await new Promise((r) => setTimeout(r, 5_000)); // a new address takes a moment to appear
  const results = await Promise.all(open.map(async (c) => [c, await get(c[1], c[3]).then(c[2]).catch(() => false)]));
  for (const [[name], ok] of results) if (ok) console.log(`ok   ${name}`);
  open = results.filter(([, ok]) => !ok).map(([c]) => c);
}
for (const [name, url] of open) console.log(`FAIL ${name}  ${url}`);
process.exit(open.length ? 1 : 0);
