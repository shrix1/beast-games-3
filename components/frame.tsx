"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { X_URL } from "@/lib/links";
import { Countdown, type Drop } from "./countdown";
import { LevelPill } from "./level-picker";
import { Ballot, Bubble, Faces, Film, Moon, Sun, Wordmark, XLogo } from "./marks";
import { switchTheme } from "./state";

const NAV = [
  { href: "/", name: "Vote", icon: Ballot },
  { href: "/chat", name: "Chat", icon: Bubble },
  { href: "/episodes", name: "Episodes", icon: Film },
  { href: "/contestants", name: "Players", icon: Faces },
];
const on = (here: string, href: string) => (href === "/" ? here === "/" : here.startsWith(href));

/** Large screens keep all of it in view; on small ones the countdown scrolls away. */
export function Header({ drops }: { drops: Drop[] }) {
  const here = usePathname();
  return (
    <header className="sticky -top-(--strip) z-40 lg:top-0">
      <p className="tag flex h-(--strip) items-center justify-center overflow-hidden whitespace-nowrap border-b-4 border-black bg-btn px-3 text-[0.95rem] text-white">
        <span>
          <Countdown drops={drops} />
        </span>
      </p>
      <div className="flex h-(--nav) items-center gap-1.5 border-b-4 border-black bg-bar px-3 min-[360px]:gap-2 sm:gap-2.5 lg:px-6">
        <Link href="/" className="mr-auto md:mr-2 lg:mr-5">
          <Wordmark />
        </Link>
        <nav aria-label="Main" className="mr-auto hidden gap-0.5 text-[1rem] md:flex lg:gap-1 lg:text-[1.1rem]">
          {NAV.map(({ href, name }) => (
            <Link key={href} href={href} aria-current={on(here, href) ? "page" : undefined} className={`tag rounded-xl px-2.5 py-2.5 transition hover:bg-card lg:px-3 aria-[current=page]:bg-black aria-[current=page]:text-white ${href === "/chat" ? "lg:hidden" : ""}`}>
              {name}
            </Link>
          ))}
        </nav>
        <LevelPill />
        <button type="button" onClick={switchTheme} className="round text-xl" aria-label="Light or dark" title="Light or dark">
          <Moon data-day />
          <Sun data-night />
        </button>
        <a href={X_URL} target="_blank" rel="noopener" data-dc-goal="x_click" className="round max-sm:hidden md:max-lg:hidden" aria-label="Message me on X" title="Message me on X">
          <XLogo />
        </a>
      </div>
    </header>
  );
}

export function TabBar() {
  const here = usePathname();
  return (
    <nav aria-label="Main" className="sticky bottom-0 z-40 grid grid-cols-4 border-t-4 border-black bg-bar pb-[env(safe-area-inset-bottom)] md:hidden">
      {NAV.map(({ href, name, icon: Icon }) => (
        <Link key={href} href={href} aria-current={on(here, href) ? "page" : undefined} className="tag m-1 flex h-13 flex-col items-center justify-center gap-1.5 rounded-xl text-[0.8rem] aria-[current=page]:bg-black aria-[current=page]:text-white">
          <Icon className="text-[1.3rem]" />
          {name}
        </Link>
      ))}
    </nav>
  );
}

/** The chat page is one screen high; everything else ends with the footer. */
export function Main({ children, footer }: { children: ReactNode; footer: ReactNode }) {
  const chat = usePathname() === "/chat";
  return (
    <div className="flex min-w-0 flex-1 flex-col">
      <main className="flex-1">{children}</main>
      {!chat && footer}
    </div>
  );
}

/** Shows its content everywhere but on the home page, which has its own place for it. */
export function NotHome({ children }: { children: ReactNode }) {
  return usePathname() === "/" ? null : children;
}
