import Link from "next/link";
import { COFFEE_URL, DM_URL, X_URL } from "@/lib/links";
import { Apps } from "./apps";
import { NotHome } from "./frame";
import { Cup, XLogo } from "./marks";

export function Footer() {
  return (
    <footer className="mt-6 border-t-4 border-black bg-soft">
      <div className="mx-auto w-full max-w-[1240px] px-4 pb-10 pt-8">
        <NotHome>
          <Apps className="mb-10" />
        </NotHome>
        <div className="flex flex-col items-start justify-between gap-5 md:flex-row md:items-center">
          <p className="max-w-xl leading-relaxed">
            <strong className="font-semibold">One fan makes this site.</strong> Every chat answer costs a little AI money, and hosting does too. If you like it here, a coffee helps. It goes to me, not to MrBeast or the show.
          </p>
          <div className="flex flex-wrap gap-2.5">
            <a href={COFFEE_URL} target="_blank" rel="noopener" data-dc-goal="coffee_click" data-dc-goal-place="footer" className="btn btn-yel">
              <Cup className="text-xl" /> Buy me a coffee
            </a>
            <a href={DM_URL} target="_blank" rel="noopener nofollow" data-dc-goal="sponsor_click" data-dc-goal-place="footer" className="btn">
              Sponsor this site
            </a>
          </div>
        </div>
        <nav aria-label="More pages" className="mt-9 flex flex-wrap gap-x-6 gap-y-2.5 font-semibold [&_a:hover]:underline">
          <Link href="/episodes">Episodes</Link>
          <Link href="/contestants">All 196 players</Link>
          <Link href="/who-is-left">Who is left (spoilers)</Link>
          <Link href="/about">About this site</Link>
          <a href={X_URL} target="_blank" rel="noopener" data-dc-goal="x_click" className="inline-flex items-center gap-1.5">
            <XLogo /> @shribuilds
          </a>
        </nav>
        <p className="mt-4 max-w-3xl text-sm leading-relaxed text-mute">
          Unofficial fan site. Not connected with MrBeast, Beast Games, Amazon or Prime Video, and the vote here does not affect the show. Nobody can enter the show or win money here. Player portraits: Amazon MGM Studios and MysticArt Pictures.
        </p>
      </div>
    </footer>
  );
}
