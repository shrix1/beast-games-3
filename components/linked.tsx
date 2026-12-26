import Link from "next/link";
import type { ReactNode } from "react";
import { players } from "@/lib/season";

const bySaying = new Map(players.map((p) => [`${p.name}|${p.nation}`, p]));
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const SAYING = new RegExp(`(?<![\\p{L}])(${[...new Set(players.map((p) => escape(p.name)))].sort((a, b) => b.length - a.length).join("|")})(?= (?:of |\\()(?:the )?(${[...new Set(players.map((p) => escape(p.nation)))].sort((a, b) => b.length - a.length).join("|")})(?![\\p{L}]))`, "gu");

/** Links "Kemel of Kyrgyzstan" and "Kemel (Kyrgyzstan)" to Kemel's page. A first name alone is not enough: several players share one. */
export function Linked({ text }: { text: string }) {
  const out: ReactNode[] = [];
  let at = 0;
  for (const m of text.matchAll(SAYING)) {
    const p = bySaying.get(`${m[1]}|${m[2]}`);
    if (!p) continue;
    out.push(
      text.slice(at, m.index),
      <Link key={m.index} href={`/contestants/${p.slug}`} prefetch={false}>
        {p.name}
      </Link>,
    );
    at = m.index + m[1]!.length;
  }
  out.push(text.slice(at));
  return out;
}
