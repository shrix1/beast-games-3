// Tells Bing, Yandex, Seznam and Naver that the pages have changed (https://www.indexnow.org). Google does not take part:
// it reads the sitemap. The key only proves that the site is ours; it is public by design.
import { readdirSync, readFileSync } from "node:fs";

const site = "https://beastgames3.shrix1.com";
const key = readdirSync("public").find((f) => /^[0-9a-f]{32}\.txt$/.test(f)).slice(0, -4);
const urlList = [...readFileSync("out/sitemap.xml", "utf8").matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const r = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "content-type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host: new URL(site).host, key, keyLocation: `${site}/${key}.txt`, urlList }),
  signal: AbortSignal.timeout(20_000),
});
console.log(`IndexNow: ${r.status} for ${urlList.length} pages`); // 200 and 202 both mean "taken"
