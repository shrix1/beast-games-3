// app/icon.svg -> the icons browsers and phones ask for. node scripts/build-icons.mjs
import { readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";

const svg = readFileSync("app/icon.svg");
const png = (size, pad = 0) => sharp(svg, { density: 300 }).resize(size - 2 * pad).extend({ top: pad, bottom: pad, left: pad, right: pad, background: "#72e2ff" });
// iPhones cut the corners themselves, so theirs is filled to the edge
writeFileSync("app/apple-icon.png", await png(180, 12).flatten({ background: "#72e2ff" }).png().toBuffer());
// an .ico is a small table in front of ordinary PNGs
const sizes = [16, 32, 48];
const images = await Promise.all(sizes.map((s) => sharp(svg, { density: 300 }).resize(s).png().toBuffer()));
const head = Buffer.alloc(6 + 16 * sizes.length);
head.writeUInt16LE(1, 2);
head.writeUInt16LE(sizes.length, 4);
let at = head.length;
sizes.forEach((s, i) => {
  const e = 6 + 16 * i;
  head.writeUInt8(s, e);
  head.writeUInt8(s, e + 1);
  head.writeUInt16LE(1, e + 4);
  head.writeUInt16LE(32, e + 6);
  head.writeUInt32LE(images[i].length, e + 8);
  head.writeUInt32LE(at, e + 12);
  at += images[i].length;
});
writeFileSync("app/favicon.ico", Buffer.concat([head, ...images]));
