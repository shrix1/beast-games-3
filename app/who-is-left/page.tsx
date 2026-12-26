import Link from "next/link";
import { Flag } from "@/components/photo";
import { PlayerCard } from "@/components/player-card";
import { Spoiler } from "@/components/spoiler";
import { SITE } from "@/lib/links";
import { episodes, latest, players, statusAt } from "@/lib/season";
import { crumbs, JsonLd, longDate, page } from "@/lib/seo";

const left = players.filter((p) => statusAt(p, latest) !== "out");
const next = episodes.find((e) => e.number > latest);

export const metadata = page({
  title: `Who Is Left in Beast Games Season 3? ${left.length} Players After Episode ${latest}`,
  description: `The ${left.length} players still in Beast Games: World Champions after Episode ${latest}, with photos and countries, plus everyone who left and in which episode. Unofficial fan site.`,
  path: "/who-is-left",
});

export default function WhoIsLeft() {
  const byEpisode = [...new Set(players.flatMap((p) => (p.out ? [p.out.episode] : [])))].sort((a, b) => b - a);
  return (
    <div className="mx-auto max-w-[1240px] px-4 py-11 sm:py-14">
      <JsonLd data={{ "@graph": [crumbs(["Who is left", "/who-is-left"]), { "@type": "ItemList", numberOfItems: left.length, itemListElement: left.map((p, i) => ({ "@type": "ListItem", position: i + 1, name: `${p.fullName || p.name} (${p.nation})`, url: `${SITE}/contestants/${p.slug}` })) }] }} />
      <h1 className="big mb-6 max-w-3xl text-[clamp(1.800rem,5vw,3rem)]">Who is left in Beast Games Season 3?</h1>
      <Spoiler episode={latest} asked>
        <p className="max-w-2xl text-lg leading-relaxed text-mute">
          <strong className="font-semibold text-ink">
            {left.length} of 196 players are still in after Episode {latest}.
          </strong>{" "}
          {next && `That holds until ${longDate(next.airs)}, when the next episodes come out.`}
        </p>
        <ul className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fill,minmax(176px,1fr))] sm:gap-4">
          {left.map((p, i) => (
            <li key={p.id}>
              <PlayerCard id={p.id} slug={p.slug} name={p.name} nation={p.nation} eager={i < 6} />
            </li>
          ))}
        </ul>
        <h2 className="big mt-16 text-2xl">Who is out</h2>
        {byEpisode.map((n) => {
          const out = players.filter((p) => p.out?.episode === n);
          return (
            <section key={n} className="mt-7">
              <h3 className="text-lg font-semibold">
                Episode {n} <span className="font-normal text-mute">({out.length} players)</span>
              </h3>
              <ul className="mt-3 flex flex-wrap gap-2">
                {out.map((p) => (
                  <li key={p.id}>
                    <Link href={`/contestants/${p.slug}`} prefetch={false} className="soft">
                      <Flag id={p.id} /> <strong className="font-semibold">{p.name}</strong> {p.nation}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </Spoiler>
    </div>
  );
}
