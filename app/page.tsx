import Link from "next/link";
import { Apps } from "@/components/apps";
import { Arena } from "@/components/arena";
import { SITE } from "@/lib/links";
import { levelOptions } from "@/lib/levels";
import { JsonLd, page, seasonLd } from "@/lib/seo";

export const metadata = page({
  title: "Beast Games Season 3 Fan Vote: Who Will Win? Plus AI Chat",
  description: "Vote for who wins MrBeast's Beast Games: World Champions, see the live fan results, and ask an AI chat about all 196 players without spoilers. Unofficial fan site.",
  path: "/",
});

const FAQ: [question: string, answer: string][] = [
  ["When do new episodes of Beast Games Season 3 come out?", "New episodes appear on Prime Video on Wednesdays at 3am US Eastern time, two at a time, until the finale on January 13, 2027."],
  ["How many players are in Beast Games Season 3?", "196, one for each nation. The season is called World Champions, and the last player standing wins $5,000,000."],
  ["Does the vote here change anything on the show?", "No. This is a fan vote. The season was filmed in 2026, and the games alone decide who wins. You have one vote per episode you have reached, and you can change your mind."],
  ["How does the site avoid spoilers?", "You tell it the last episode you watched. The board and the chat then only get what had happened by then, and pages that go further are covered until you uncover them."],
  ["Is this an official Beast Games site?", "No. A fan makes it, and it has no connection to MrBeast, Beast Games, Amazon or Prime Video. Nobody can win money here. Voting and chatting are free; the coffee button is a voluntary tip to the maker of this site."],
];

export default function Home() {
  return (
    <>
      <JsonLd
        data={{
          "@graph": [
            { "@type": "WebSite", name: "Beast Games 3 fan site", alternateName: "BeastGamesGPT", url: SITE },
            seasonLd,
            { "@type": "FAQPage", mainEntity: FAQ.map(([name, text]) => ({ "@type": "Question", name, acceptedAnswer: { "@type": "Answer", text } })) },
          ],
        }}
      />
      <Arena
        options={levelOptions}
        apps={
          <div className="border-b-4 border-black bg-soft">
            <Apps className="mx-auto max-w-[1240px] px-4 py-5" />
          </div>
        }
      />
      <section className="mx-auto max-w-[1240px] px-4 py-12">
        <h2 className="big text-2xl sm:text-3xl">Questions people ask</h2>
        <dl className="mt-7 grid gap-x-12 gap-y-8 xl:grid-cols-2">
          {FAQ.map(([q, a]) => (
            <div key={q}>
              <dt className="text-lg font-semibold leading-snug">{q}</dt>
              <dd className="mt-2 leading-relaxed text-mute">{a}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-10 flex flex-wrap gap-3">
          <Link href="/episodes" className="btn">
            Episodes and dates
          </Link>
          <Link href="/contestants" className="btn">
            All 196 players
          </Link>
          <Link href="/who-is-left" className="btn">
            Who is left (spoilers)
          </Link>
        </p>
      </section>
    </>
  );
}
