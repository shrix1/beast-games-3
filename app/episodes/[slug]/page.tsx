import Link from "next/link";
import { notFound } from "next/navigation";
import { LocalTime, Released } from "@/components/countdown";
import { Linked } from "@/components/linked";
import { AskButton } from "@/components/player-sheet";
import { Prime } from "@/components/prime";
import { Spoiler } from "@/components/spoiler";
import { Flag } from "@/components/photo";
import { episodes, latest, players, statusAt } from "@/lib/season";
import { crumbs, episodeSlug, JsonLd, longDate, page, seasonLd } from "@/lib/seo";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => episodes.map((e) => ({ slug: episodeSlug(e) }));
const find = async (params: Props["params"]) => {
  const { slug } = await params;
  return episodes.find((e) => episodeSlug(e) === slug);
};

export async function generateMetadata({ params }: Props) {
  const e = (await find(params))!;
  const [path, image] = [`/episodes/${episodeSlug(e)}`, `/og/episode-${e.number}.jpg`];
  return e.recap
    ? page({ title: `Beast Games Season 3 Episode ${e.number} Recap: ${e.title}`, description: `What happened in Episode ${e.number} of Beast Games: World Champions, "${e.title}": every game, every deal and who left, in order. By a fan, unofficial.`, path, image })
    : page({ title: `Beast Games Season 3 Episode ${e.number}: Release Date and Time`, description: `Episode ${e.number}, "${e.title}", comes to Prime Video on ${longDate(e.airs)} at 3am ET. See the time where you live, with a direct link.`, path, image });
}

const ZONES: [string, string][] = [
  ["Los Angeles", "America/Los_Angeles"],
  ["New York", "America/New_York"],
  ["São Paulo", "America/Sao_Paulo"],
  ["London", "Europe/London"],
  ["Berlin, Paris", "Europe/Berlin"],
  ["Dubai", "Asia/Dubai"],
  ["India", "Asia/Kolkata"],
  ["Manila, Singapore", "Asia/Manila"],
  ["Tokyo", "Asia/Tokyo"],
  ["Sydney", "Australia/Sydney"],
];

export default async function EpisodePage({ params }: Props) {
  const e = await find(params);
  if (!e) notFound();
  const path = `/episodes/${episodeSlug(e)}`;
  const gone = players.filter((p) => p.out?.episode === e.number);
  const left = players.filter((p) => statusAt(p, latest) !== "out").length;
  return (
    <article className="mx-auto max-w-3xl px-4 py-11 sm:py-14">
      <JsonLd
        data={{
          "@graph": [
            crumbs(["Episodes", "/episodes"], [`Episode ${e.number}`, path]),
            { "@type": "TVEpisode", name: e.title, episodeNumber: e.number, datePublished: e.airs.slice(0, 10), url: e.prime, ...(e.minutes && { duration: `PT${e.minutes}M` }), partOfSeason: seasonLd },
          ],
        }}
      />
      <p className="tag text-lg text-name">Season 3, Episode {e.number}</p>
      <h1 className="big mt-3 text-[clamp(1.700rem,4.800vw,2.900rem)]">{e.title}</h1>
      <p className="mt-4 text-mute">
        {longDate(e.airs)}, 3am ET{e.minutes ? `. ${e.minutes} minutes.` : ""}
        {!e.recap && (
          <span className="ml-2 font-semibold text-name">
            <Released airs={e.airs} before="Not out yet" after="Out now, the recap follows" />
          </span>
        )}
      </p>
      <p className="mt-6 text-xl leading-relaxed">{e.teaser}</p>
      <div className="mt-6 flex flex-wrap gap-2.5">
        <Prime url={e.prime} episode={e.number} />
        {e.recap && <AskButton topic={{ kind: "episode", n: e.number }}>Ask about this episode</AskButton>}
      </div>

      {e.recap ? (
        <div className="mt-11">
          <Spoiler episode={e.number} asked>
            <h2 className="big text-2xl">What happened</h2>
            <div className="prose mt-4 text-[1.05rem]">
              {e.recap.text.split(/\n+/).map((t, i) => (
                <p key={i}>
                  <Linked text={t} />
                </p>
              ))}
            </div>
            {e.recap.games.length > 0 && (
              <>
                <h2 className="big mt-12 text-2xl">The games</h2>
                <dl className="mt-5 grid gap-3">
                  {e.recap.games.map((g) => (
                    <div key={g.name} className="rounded-2xl bg-soft p-5">
                      <dt className="text-lg font-semibold">{g.name}</dt>
                      <dd className="mt-1.5 leading-relaxed">{g.how}</dd>
                      <dd className="mt-1.5 leading-relaxed">{g.result}</dd>
                      {g.money && <dd className="mt-1.5 font-medium leading-relaxed text-name">{g.money}</dd>}
                    </div>
                  ))}
                </dl>
              </>
            )}
            {gone.length > 0 && (
              <>
                <h2 className="big mt-12 text-2xl">Out for good in this episode ({gone.length})</h2>
                <ul className="mt-5 flex flex-wrap gap-2">
                  {gone.map((p) => (
                    <li key={p.id}>
                      <Link href={`/contestants/${p.slug}`} prefetch={false} className="soft">
                        <Flag id={p.id} /> <strong className="font-semibold">{p.name}</strong> {p.nation}
                      </Link>
                    </li>
                  ))}
                </ul>
              </>
            )}
            {e.number === latest && (
              <Link href="/who-is-left" className="btn mt-9">
                See the {left} players still in
              </Link>
            )}
            {e.recap.sources.length > 0 && (
              <details className="mt-9 text-sm text-mute">
                <summary className="font-semibold">Sources</summary>
                <ul className="mt-3 grid gap-1.5">
                  {e.recap.sources.map((s) => (
                    <li key={s} className="truncate">
                      <a href={s} rel="nofollow noopener" target="_blank" className="hover:text-ink">
                        {s.replace(/^https?:\/\/(www\.)?/, "")}
                      </a>
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </Spoiler>
        </div>
      ) : (
        <>
          <h2 className="big mt-11 text-2xl">When it comes out where you live</h2>
          <p className="mt-3 min-h-7 text-lg font-semibold text-name">
            <LocalTime airs={e.airs} />
          </p>
          <table className="mt-3 w-full text-left">
            <tbody>
              {ZONES.map(([city, zone]) => (
                <tr key={zone} className="border-t border-hair">
                  <th scope="row" className="py-3 font-semibold">
                    {city}
                  </th>
                  <td className="py-3 text-right tabular-nums text-mute">{new Date(e.airs).toLocaleString("en-US", { timeZone: zone, weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      <nav aria-label="Other episodes" className="mt-14 grid gap-3 sm:grid-cols-2">
        {[episodes[e.number - 2], episodes[e.number]].map((x, i) =>
          x ? (
            <Link key={x.number} href={`/episodes/${episodeSlug(x)}`} className={`box p-4 transition hover:-translate-y-0.5 ${i ? "sm:col-start-2 sm:text-right" : ""}`}>
              <span className="tag text-name">{i ? "Next" : "Previous"}</span>
              <span className="mt-1.5 block font-semibold leading-snug">
                {x.number}. {x.title}
              </span>
            </Link>
          ) : null,
        )}
      </nav>
    </article>
  );
}
