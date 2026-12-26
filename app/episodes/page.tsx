import Link from "next/link";
import { Released } from "@/components/countdown";
import { Prime } from "@/components/prime";
import { SITE } from "@/lib/links";
import { episodes } from "@/lib/season";
import { crumbs, episodeSlug, JsonLd, longDate, page } from "@/lib/seo";

export const metadata = page({
  title: "Beast Games Season 3 Episodes: Release Dates, Times and Recaps",
  description: "Every episode of Beast Games: World Champions with its release date, a direct Prime Video link, a spoiler-free line on what it is about, and full recaps. Unofficial fan site.",
  path: "/episodes",
});

export default function Episodes() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-11 sm:py-14">
      <JsonLd data={{ "@graph": [crumbs(["Episodes", "/episodes"]), { "@type": "ItemList", itemListElement: episodes.map((e) => ({ "@type": "ListItem", position: e.number, name: e.title, url: `${SITE}/episodes/${episodeSlug(e)}` })) }] }} />
      <h1 className="big text-[clamp(1.900rem,5.500vw,3.200rem)]">Season 3 episodes</h1>
      <p className="mt-5 max-w-2xl text-lg leading-relaxed text-mute">Ten episodes, on Prime Video. The first three came out together on December 16, 2026. Two more follow every Wednesday at 3am US Eastern time, and the finale stands alone on January 13, 2027.</p>
      <ol className="mt-9 grid gap-3">
        {episodes.map((e) => (
          <li key={e.number} className="box relative flex items-center gap-4 p-3.5 transition hover:-translate-y-0.5 sm:gap-5 sm:p-4">
            <span className="tag grid size-14 shrink-0 place-items-center rounded-2xl border-3 border-black bg-yel text-3xl text-black sm:size-16">{e.number}</span>
            <span className="min-w-0 flex-1">
              <Link href={`/episodes/${episodeSlug(e)}`} className="text-lg font-semibold leading-snug after:absolute after:inset-0 after:rounded-[18px] hover:underline sm:text-xl">
                {e.title}
              </Link>
              <span className="mt-1 block leading-relaxed text-mute max-sm:hidden">{e.teaser}</span>
              <span className="mt-1.5 block text-sm text-mute">
                {longDate(e.airs)}
                {e.minutes ? `, ${e.minutes} minutes` : ""}
                <span className="ml-2.5 font-semibold text-name">{e.recap ? "Recap" : <Released airs={e.airs} before="Not out yet" after="Out now" />}</span>
              </span>
            </span>
            <span className="relative z-10 shrink-0">
              <Prime url={e.prime} episode={e.number} short />
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
