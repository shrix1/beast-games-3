// The owner's numbers: what the AI has cost, questions and votes. Changes nothing. node tools/stats.mjs [site]
import { readFileSync } from "node:fs";

const site = process.argv[2] ?? "https://beastgames3.shrix1.com";
const key = /^STATS_KEY=(.+)$/m.exec(readFileSync("worker/.dev.vars", "utf8"))?.[1];
const r = await fetch(`${site}/api/stats`, { headers: { authorization: `Bearer ${key}` } });
if (!r.ok) throw new Error(`${site} says ${r.status}`);
const { model, polls, votes, ai } = await r.json();
const players = Object.fromEntries(JSON.parse(readFileSync("data/players.json", "utf8")).map((p) => [p.id, `${p.name} (${p.nation})`]));

const usd = (n) => `$${n.toFixed(n < 0.1 ? 4 : 2)}`;
const today = new Date().toISOString().slice(0, 10);
function line(name, days) {
  const sum = (k) => days.reduce((n, d) => n + d[k], 0);
  const answers = sum("answers");
  const more = answers ? `, ${usd(sum("usd") / answers)} each, ${Math.round((100 * sum("tok_hit")) / sum("tok_in"))}% of the text from the cache` : "";
  console.log(`  ${name.padEnd(12)} ${usd(sum("usd")).padStart(8)}  ${String(answers).padStart(6)} answers${more}`);
}

console.log(`\nAI (${model}). The key stops at $5 a month.`);
line("today", ai.filter((d) => d.day === today));
line("this month", ai.filter((d) => d.day.startsWith(today.slice(0, 7))));
line("all", ai);

console.log("\nVotes");
for (const p of polls) {
  const top = Object.entries(p.votes).sort((a, b) => b[1] - a[1]).slice(0, 5);
  console.log(`  ${(p.stage ? `Episode ${p.stage}` : "not started").padEnd(12)} ${String(p.total).padStart(6)}  ${top.map(([id, n]) => `${players[id]} ${n}`).join(", ")}`);
}

console.log("\nNew votes a day");
for (const d of votes.slice(0, 14)) console.log(`  ${d.day}   ${String(d.votes).padStart(6)}`);
