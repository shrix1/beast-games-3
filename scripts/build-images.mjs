// Official cast cards (1080x1350) -> the sizes the site uses.
//   node scripts/build-images.mjs <folder with xx.jpg files>
// Output: public/players/<player>-<width>.webp  photo only, cropped to the inside of the card's frame
//         public/players/<player>-face.webp     the head, for small round pictures
//         public/players/<player>-card.webp     the whole official card, for the player page
import { mkdirSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { cpus } from "node:os";
import sharp from "sharp";

const from = process.argv[2];
if (!from) throw new Error("Give the folder that holds the cards.");
const out = "public/players";
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
const slugs = Object.fromEntries(JSON.parse(readFileSync("data/players.json", "utf8")).map((p) => [p.id, p.slug]));

// Measured on the cards: the frame's inner edge is x 44-1037, y 40 and the pink line sits at y 1118.
const photo = { left: 48, top: 44, width: 984, height: 1066 };
const widths = [96, 240, 480];

const files = readdirSync(from).filter((f) => /^[a-z]{2}\.(jpe?g|png|webp)$/.test(f));
const queue = [...files];
sharp.concurrency(1);
await Promise.all(
  Array.from({ length: Math.max(2, Math.floor(cpus().length / 2)) }, async () => {
    for (let f = queue.pop(); f; f = queue.pop()) {
      const name = slugs[f.slice(0, 2)];
      if (!name) {
        console.warn(`${f}: no such player`);
        continue;
      }
      const src = sharp(`${from}/${f}`);
      const { width, height } = await src.metadata();
      const k = width / 1080;
      if (Math.abs(height / width - 1.25) > 0.01) console.warn(`${f}: unexpected shape ${width}x${height}`);
      const crop = Object.fromEntries(Object.entries(photo).map(([key, v]) => [key, Math.round(v * k)]));
      await Promise.all([
        ...widths.map((w) => src.clone().extract(crop).resize(w).webp({ quality: w < 200 ? 70 : 74, effort: 5 }).toFile(`${out}/${name}-${w}.webp`)),
        // head only, for the small round pictures in the chat
        src.clone().extract(Object.fromEntries(Object.entries({ left: 290, top: 60, width: 500, height: 500 }).map(([key, v]) => [key, Math.round(v * k)]))).resize(80).webp({ quality: 72, effort: 5 }).toFile(`${out}/${name}-face.webp`),
        src.clone().resize(720).webp({ quality: 78, effort: 5 }).toFile(`${out}/${name}-card.webp`),
      ]);
    }
  }),
);
console.log(`${files.length} players`);
