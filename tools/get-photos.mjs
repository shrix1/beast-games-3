// The player photos belong to the show and are not in git. This fetches the site's own published copies.
//   node tools/get-photos.mjs     then: node scripts/build-og.mjs  (the preview pictures)
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

const host = `https://${readFileSync("tools/photos-host", "utf8").trim()}`;
const players = JSON.parse(readFileSync("data/players.json", "utf8"));
mkdirSync("public/players", { recursive: true });
const wanted = players.flatMap((p) => ["96", "240", "480", "face", "card"].map((size) => `players/${p.slug}-${size}.webp`)).filter((file) => !existsSync(`public/${file}`));
const count = wanted.length;
await Promise.all(
  Array.from({ length: 12 }, async () => {
    for (let file = wanted.pop(); file; file = wanted.pop()) {
      const r = await fetch(`${host}/${file}`);
      if (!r.ok) throw new Error(`${file}: ${r.status}`);
      writeFileSync(`public/${file}`, Buffer.from(await r.arrayBuffer()));
    }
  }),
);
console.log(`${count} photos fetched`);
