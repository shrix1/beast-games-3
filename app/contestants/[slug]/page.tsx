import Link from "next/link";
import { notFound } from "next/navigation";
import { photo, Flag } from "@/components/photo";
import { PlayerCard } from "@/components/player-card";
import { PlayerActions } from "@/components/player-sheet";
import { Spoiler } from "@/components/spoiler";
import { alsoKnownAs, nationIn } from "@/lib/nations";
import { story } from "@/lib/path";
import { episodes, fateAt, latest, players } from "@/lib/season";
import { crumbs, episodeSlug, JsonLd, page, TITLE_ROOM } from "@/lib/seo";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => players.map((p) => ({ slug: p.slug }));

/** As large as the longest word allows. */
const fitName = (name: string) => `min(clamp(2.3rem, 9cqw, 3.7rem), ${(100 / (Math.max(...name.split(" ").map((w) => w.length)) * 0.94)).toFixed(1)}cqw)`;
const neutral = (nation: string) => nation === "Independent Neutral";

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const p = players.find((x) => x.slug === slug)!;
  const full = `${p.fullName || p.name} (${p.nation}) in Beast Games Season 3`;
  return page({
    title: full.length <= TITLE_ROOM ? full : `${p.name} (${p.nation}) in Beast Games Season 3`,
    description: `Who is ${p.fullName || p.name}? ${p.about}. ${neutral(p.nation) ? "An independent neutral player" : `The player for ${nationIn(p)}`} in Beast Games Season 3: photo, story and fan vote.`,
    path: `/contestants/${p.slug}`,
    image: `/og/${p.slug}.jpg`,
  });
}

export default async function PlayerPage({ params }: Props) {
  const { slug } = await params;
  const p = players.find((x) => x.slug === slug);
  if (!p) notFound();
  const near = players.filter((x) => x.region === p.region && x.id !== p.id);
  const others = [...near.slice(Math.max(0, near.findIndex((x) => x.nation > p.nation))), ...near].slice(0, 6);
  const { steps, told, until } = story(p);
  const recap = (n: number) => (
    <Link href={`/episodes/${episodeSlug(episodes[n - 1]!)}`} prefetch={false} className="tag shrink-0 pt-1 text-name underline underline-offset-4">
      Ep {n}
    </Link>
  );
  return (
    <article className="@container mx-auto max-w-5xl px-4 py-9 sm:py-12">
      <JsonLd
        data={{
          "@graph": [
            crumbs(["Players", "/contestants"], [p.name, `/contestants/${p.slug}`]),
            { "@type": "WebPage", mainEntity: { "@type": "Person", name: p.fullName || p.name, alternateName: p.name, description: p.about, image: photo(p.slug, "card") } },
          ],
        }}
      />
      <div className="grid gap-8 @2xl:grid-cols-[15rem_minmax(0,1fr)] @4xl:grid-cols-[20rem_minmax(0,1fr)] @4xl:gap-11">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo(p.slug, "card")} alt={`${p.fullName || p.name}, player for ${nationIn(p)} in Beast Games Season 3`} width={720} height={900} fetchPriority="high" className="mx-auto w-full max-w-[20rem] rounded-[22px] border-4 border-black" />
        <div className="[container-type:inline-size]">
          <p className="tag text-xl text-name">
            <Flag id={p.id} /> {p.nation}
          </p>
          <h1 className="mt-2">
            <span className="big block" style={{ fontSize: fitName(p.name) }}>{p.name}</span>
            {p.fullName && p.fullName !== p.name && <span className="mt-2 block text-lg font-medium text-mute">{p.fullName}</span>}
          </h1>
          <p className="mt-5 text-lg font-medium leading-relaxed">{p.about}.</p>
          <p className="mt-2 text-lg leading-relaxed">{p.bio}</p>
          {alsoKnownAs(p.id).length > 0 && !neutral(p.nation) && (
            <p className="mt-2 text-mute">
              Plays for {nationIn(p)} ({alsoKnownAs(p.id).join(", ")}).
            </p>
          )}
          <div className="mt-7">
            <PlayerActions id={p.id} />
          </div>
          <h2 className="big mb-4 mt-11 text-2xl">{p.name} in Season 3</h2>
          <Spoiler episode={until} title={`Show how the season has gone for ${p.name} (up to Episode ${latest})`}>
            <p className="font-semibold">{fateAt(p, latest)}.</p>
            <ol className="mt-4 grid gap-3.5 leading-relaxed">
              {steps.map((j, i) => (
                <li key={i} className="flex gap-3.5">
                  {recap(j.episode)}
                  <span>
                    {j.what}
                    {j.how && <span className="mt-0.5 block text-mute">{j.how}</span>}
                  </span>
                </li>
              ))}
            </ol>
            {told.length > 0 && (
              <>
                <h3 className="mt-7 text-lg font-semibold">From the recaps</h3>
                <ul className="mt-3 grid gap-3 leading-relaxed">
                  {told.map((m, i) => (
                    <li key={i} className="flex gap-3.5">
                      {recap(m.episode)}
                      <span>{m.text}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
            <p className="mt-5 text-sm text-mute">As of Episode {latest}.</p>
          </Spoiler>
        </div>
      </div>
      <h2 className="big mt-16 text-xl">More players from {p.region === "Americas" ? "the Americas" : p.region === "Middle East" ? "the Middle East" : p.region}</h2>
      <ul className="mt-5 grid grid-cols-3 gap-2 sm:grid-cols-6 sm:gap-3">
        {others.map((o) => (
          <li key={o.id}>
            <PlayerCard id={o.id} slug={o.slug} name={o.name} nation={o.nation} mini />
          </li>
        ))}
      </ul>
    </article>
  );
}
