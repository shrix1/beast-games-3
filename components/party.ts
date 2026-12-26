"use client";
import { flag } from "@/lib/nations";

const COLORS = ["#e64783", "#ffe100", "#15ccff", "#ffffff", "#0a0a0a"];

/** Two cannons and a shower of the player's flag. */
export async function party(id: string) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const { default: confetti } = await import("canvas-confetti");
  // an open dialog lies above everything else on the page, so the canvas has to go inside it
  const canvas = Object.assign(document.createElement("canvas"), { className: "confetti" });
  (document.querySelector("dialog[open]") ?? document.body).append(canvas);
  const fire = confetti.create(canvas, { resize: true });
  const flags = confetti.shapeFromText({ text: flag(id), scalar: 3, fontFamily: '"Apple Color Emoji", "Noto Color Emoji", Flags, sans-serif' });
  const cannons = (power: number, count: number) =>
    [60, 120].map((angle) => fire({ particleCount: count, angle, spread: 62, startVelocity: power, origin: { x: angle < 90 ? 0 : 1, y: 0.85 }, colors: COLORS, scalar: 1.25, ticks: 220 }));
  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
  const shots = cannons(62, 60);
  await wait(180);
  shots.push(fire({ particleCount: 22, spread: 360, startVelocity: 32, origin: { y: 0.35 }, shapes: [flags], scalar: 3, ticks: 240, gravity: 0.8 }));
  await wait(420);
  shots.push(...cannons(48, 40));
  await Promise.all(shots);
  canvas.remove();
}
