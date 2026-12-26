// Preview pictures for links shared on X, WhatsApp and so on: one for the site, one per episode, one per player.
// Nothing on them says how anybody did.   node scripts/build-og.mjs   (needs public/players and Google Chrome)
import { mkdirSync, readFileSync, rmSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";

const read = (name) => JSON.parse(readFileSync(`data/${name}.json`, "utf8"));
const [players, episodes] = [read("players"), read("episodes")];
const file = (path) => pathToFileURL(`public/${path}`).href;
const flag = (id) => (id === "by" || id === "ru" ? "🏳️" : String.fromCodePoint(...[...id.toUpperCase()].map((c) => 0x1f1a5 + c.charCodeAt(0))));
rmSync("public/og", { recursive: true, force: true });
mkdirSync("public/og", { recursive: true });

const fonts = [["Archivo", "archivo", "font-weight:900;font-stretch:62% 125%"], ["Kanit", "kanit", "font-weight:900;font-style:italic"], ["Rubik", "rubik", "font-weight:400 700"]]
  .flatMap(([name, f, more]) => [`@font-face{font-family:${name};src:url(${file(`fonts/${f}-latin.woff2`)});${more}}`, `@font-face{font-family:${name};src:url(${file(`fonts/${f}-latin-ext.woff2`)});${more};unicode-range:U+0100-02BA,U+1E00-1EFF}`])
  .join("");
const bolt = (h) => `<svg height="${h}" viewBox="-4 -4 60 84" style="margin:0 .02em -.24em"><path d="M17 0h25L31 27h22L8 76l13-37H2Z" fill="#e64783" stroke="#000" stroke-width="7" stroke-linejoin="round" paint-order="stroke"/></svg>`;
const head = `<!doctype html><meta charset="utf-8"><style>${fonts}*{box-sizing:border-box;margin:0}
body{width:1200px;height:630px;overflow:hidden;position:relative;font-family:Rubik;color:#0a0a0a;border:14px solid #000;background:repeating-conic-gradient(from 0deg at 50% 125%,#15ccff 0 6deg,#55dcff 6deg 12deg)}
.b{font:900 1em/1.02 Archivo;font-stretch:125%;text-transform:uppercase;letter-spacing:-.01em}.o{color:#fff;-webkit-text-stroke:.17em #000;paint-order:stroke fill}.t{font:italic 900 1em/1 Kanit;text-transform:uppercase}
.p{display:inline-block;border:6px solid #000;border-radius:20px;padding:14px 24px;background:#fff}.f{position:absolute;left:52px;bottom:42px}</style>`;
const mark = `<div class="b" style="font-size:34px;display:flex;align-items:flex-end">Beast${bolt(48)}Games 3</div><div style="font-size:21px;font-weight:600;margin-top:15px">Unofficial fan site</div>`;
const foot = `<div class="f p t" style="font-size:31px">beastgames3.shrix1.com</div>`;
const fit = (text, width, max) => Math.min(max, Math.floor(width / (text.length * 0.9)));

const player = (p) => `${head}
<div style="position:absolute;right:58px;top:42px;width:404px;height:518px;border:9px solid #000;border-radius:34px;overflow:hidden;transform:rotate(3deg);background:#06242e"><img src="${file(`players/${p.slug}-card.webp`)}" style="width:100%;height:100%;object-fit:cover"></div>
<div style="position:absolute;left:52px;top:44px;width:640px">${mark}
<div class="t" style="font-size:42px;margin-top:36px;display:inline-block;background:#ffe100;border:6px solid #000;border-radius:18px;padding:13px 20px">Fan vote</div>
<div class="b o" style="font-size:${fit(p.name, 610, 118)}px;margin-top:30px">${p.name}</div>
<div class="t" style="font-size:${Math.min(56, Math.floor(620 / ((p.nation.length + 3) * 0.56)))}px;margin-top:26px;white-space:nowrap">${flag(p.id)} ${p.nation}</div></div>${foot}`;

const episode = (e) => `${head}
<div style="position:absolute;left:52px;top:44px;right:52px">${mark}
<div style="display:flex;gap:42px;align-items:center;margin-top:44px"><div class="t" style="flex:none;font-size:${e.number > 9 ? 170 : 210}px;width:262px;height:262px;display:grid;place-items:center;background:#ffe100;border:10px solid #000;border-radius:48px;transform:rotate(-4deg)">${e.number}</div>
<div><div class="t" style="font-size:44px">Season 3, Episode ${e.number}</div><div class="b o" style="font-size:${e.title.length > 26 ? 56 : 72}px;margin-top:22px">${e.title}</div></div></div></div>${foot}`;

const site = `${head}
<div style="position:absolute;inset:0;display:grid;grid-template-columns:repeat(18,1fr);gap:4px;background:#000">${[...players, ...players].slice(0, 198).map((p) => `<img src="${file(`players/${p.slug}-96.webp`)}" style="width:100%;height:53px;object-fit:cover;object-position:50% 12%">`).join("")}</div>
<div style="position:absolute;left:90px;right:90px;top:78px;bottom:78px;border:11px solid #000;border-radius:46px;display:grid;place-content:center;justify-items:center;text-align:center;background:repeating-conic-gradient(from 0deg at 50% 125%,#15ccff 0 6deg,#55dcff 6deg 12deg)">
<div class="b o" style="font-size:80px">196 nations.<br>One champion.</div>
<div class="t p" style="font-size:41px;margin-top:36px;background:#d92c6f;color:#fff">Vote for the winner of Beast Games 3</div>
<div style="font-size:27px;font-weight:600;margin-top:22px">Unofficial fan site</div></div>`;

const jobs = [["public/og.jpg", site], ...episodes.map((e) => [`public/og/episode-${e.number}.jpg`, episode(e)]), ...players.map((p) => [`public/og/${p.slug}.jpg`, player(p)])];
const count = jobs.length;
const browser = await chromium.launch({ channel: "chrome" });
await Promise.all(
  Array.from({ length: 6 }, async () => {
    const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
    await page.goto(pathToFileURL("package.json").href); // file pages may load file pictures
    for (let job = jobs.shift(); job; job = jobs.shift()) {
      await page.setContent(job[1], { waitUntil: "load" });
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({ path: job[0], type: "jpeg", quality: 80 });
    }
  }),
);
await browser.close();
console.log(`${count} pictures`);
