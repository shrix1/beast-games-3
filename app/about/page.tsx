import { DM_URL, X_URL } from "@/lib/links";
import { page } from "@/lib/seo";

export const metadata = page({
  title: "About This Beast Games Season 3 Fan Site",
  description: "Who makes this unofficial Beast Games Season 3 site, where its facts come from, how the fan vote works, what it stores about you and how to reach me.",
  path: "/about",
});

export default function About() {
  return (
    <article className="mx-auto max-w-2xl px-4 py-11 sm:py-14">
      <h1 className="big text-[clamp(1.900rem,5.500vw,3rem)]">About this site</h1>
      <div className="prose mt-8 text-[1.05rem] [&_h2]:mt-10 [&_h2]:text-xl [&_h2]:font-semibold">
        <p>
          I&apos;m Shri, a developer and a fan of the show. I built a chat and a vote for Season 1, and this is the new one for Season 3. You can find my other work at <a href="https://shrix1.com">shrix1.com</a>.
        </p>
        <h2>Write to me</h2>
        <p>
          The quickest way is a <a href={DM_URL}>message on X</a>, where I am <a href={X_URL}>@shribuilds</a>. That goes for mistakes on these pages, for ideas, and for the sponsor spot.
        </p>
        <h2>Not official</h2>
        <p>This site has no connection to MrBeast, Beast Games, Amazon or Prime Video. The vote is only for fun and does not affect the show. Nobody can enter the show or win money here. If somebody asks you for a fee or your personal data in MrBeast&apos;s name, it is a scam.</p>
        <h2>Where the facts come from</h2>
        <p>From the episodes as reported by several independent recaps, Wikipedia, and the show&apos;s own player list and press releases. Where sources disagree on the episode in which something happened, the later one is used, so that nothing is given away too early. Each recap lists its sources.</p>
        <h2>The chat</h2>
        <p>BeastGamesGPT is an AI. It answers from notes that stop at the episode you have reached. It can still be wrong. Your questions go to the AI provider to be answered; this site does not store them. Please don&apos;t type personal details.</p>
        <h2>Apps and sponsor</h2>
        <p>The apps shown on every page are ones I make or work on. The free spot next to them is for a sponsor. Neither has anything to do with the show or changes what the chat says.</p>
        <h2>What is stored about you</h2>
        <p>
          No account, no name, no email. Before your first vote or question, <a href="https://www.cloudflare.com/turnstile-privacy-policy/">Cloudflare Turnstile</a> checks that you are not a bot, and your browser gets a random id in a cookie so that everybody has one vote. A scrambled form of your network address is kept with the vote to stop cheating; the address itself is not stored. Your episode, your pick and light or dark are remembered in your own browser. Visits are counted with my own analytics, without cookies.
        </p>
        <h2>Pictures</h2>
        <p>
          The player portraits belong to Amazon MGM Studios and MysticArt Pictures. If you own something shown here and want it removed, <a href={DM_URL}>tell me</a> and it will be gone.
        </p>
      </div>
    </article>
  );
}
