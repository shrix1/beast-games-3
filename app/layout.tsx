import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { ChatDock } from "@/components/chat-panel";
import { Footer } from "@/components/footer";
import { Header, Main, TabBar } from "@/components/frame";
import { LevelDialog } from "@/components/level-picker";
import { PlayerSheet } from "@/components/player-sheet";
import { SiteState } from "@/components/state";
import { SITE } from "@/lib/links";
import { episodes, latest, levels } from "@/lib/season";
import { drops, levelOptions } from "@/lib/levels";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: "Beast Games Season 3 Fan Vote and AI Chat", template: "%s" },
  applicationName: "Beast Games 3 fan site",
  formatDetection: { telephone: false },
  robots: { index: true, follow: true, "max-image-preview": "large" },
};
export const viewport: Viewport = { themeColor: "#d92c6f" };

// Runs before anything is painted. Visitors who already told us their episode or chose dark never see it flash the other way,
// and their player list is requested right away instead of after all scripts have run. Windows gets a font with flags.
// A photo that fails on the fast address is fetched from this one.
const early = `(function(){var d=document.documentElement,g=function(k){try{return localStorage.getItem(k)}catch(e){}};
if(location.protocol==="http:"&&/shrix1\\.com$/.test(location.hostname))location.replace("https:"+location.href.slice(5));
if(g("bg3:theme")==="dark")d.dataset.theme="dark";
if(/Windows/.test(navigator.userAgent))d.dataset.win="";
var l=g("bg3:level");if(/^\\d+$/.test(l||"")){l=Math.min(l,${latest});d.dataset.level=l;var p=document.createElement("link");p.rel="preload";p.as="fetch";p.crossOrigin="anonymous";p.href="/data/level-"+l+".json";document.head.append(p)}
addEventListener("error",function(e){var i=e.target;if(i&&i.tagName==="IMG"&&!i.dataset.own){var m=/\\/players\\/[^?]+$/.exec(i.currentSrc||i.src);if(m){i.dataset.own="1";i.removeAttribute("srcset");i.src=m[0]}}},true)})()`;

const covered = `${levels.flatMap((l) => episodes.filter((e) => e.number > l && e.recap).map((e) => `html[data-level="${l}"] [data-spoiler="${e.number}"]`)).join(",")}{visibility:hidden}`;

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: early }} />
        <style dangerouslySetInnerHTML={{ __html: covered }} />
        {["archivo", "kanit", "rubik"].map((f) => (
          <link key={f} rel="preload" href={`/fonts/${f}-latin.woff2`} as="font" type="font/woff2" crossOrigin="anonymous" />
        ))}
        {/* DataBull, our own analytics, without cookies. Only on the published site: tools/deploy.sh sets the id. */}
        {process.env.NEXT_PUBLIC_DATABULL && <script defer src="https://analytics.shrix1.com/js/script.js" data-website-id={process.env.NEXT_PUBLIC_DATABULL} data-domain={new URL(SITE).hostname} data-disable-payments="true" />}
      </head>
      <body className="font-sans [--head:6rem] [--nav:3.75rem] [--strip:2.25rem] sm:[--head:6.5rem] sm:[--nav:4.25rem]">
        <SiteState latest={latest}>
          <Header drops={drops} />
          <div className="flex">
            <Main footer={<Footer />}>{children}</Main>
            <ChatDock />
          </div>
          <TabBar />
          <PlayerSheet />
          <LevelDialog options={levelOptions} />
        </SiteState>
      </body>
    </html>
  );
}
