import { Everyone } from "@/components/everyone";
import { SITE } from "@/lib/links";
import { players } from "@/lib/season";
import { crumbs, JsonLd, page } from "@/lib/seo";

export const metadata = page({
  title: "Beast Games Season 3 Contestants: All 196 Players by Country",
  description: "Photos, names and flags of all 196 players in Beast Games: World Champions, one per nation. Search by name or country and see who they are. Unofficial fan site.",
  path: "/contestants",
});

export default function Contestants() {
  const people = players.map(({ id, slug, name, fullName, nation, region }) => ({ id, slug, name, fullName, nation, region }));
  return (
    <div className="mx-auto max-w-[1240px] px-4 py-11 sm:py-14">
      <JsonLd data={{ "@graph": [crumbs(["Players", "/contestants"]), { "@type": "ItemList", numberOfItems: people.length, itemListElement: people.map((p, i) => ({ "@type": "ListItem", position: i + 1, name: `${p.fullName || p.name} (${p.nation})`, url: `${SITE}/contestants/${p.slug}` })) }] }} />
      <h1 className="big text-[clamp(1.900rem,5.500vw,3.200rem)]">All 196 players</h1>
      <p className="mt-5 max-w-2xl text-lg leading-relaxed text-mute">Every nation has one player in Beast Games Season 3. Find yours. If you have told us your episode, players who are out by then are shown in grey.</p>
      <Everyone people={people} regions={[...new Set(people.map((p) => p.region))].sort()} />
    </div>
  );
}
