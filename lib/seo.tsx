import type { Metadata } from "next";
import { SITE } from "./links";
import type { Episode } from "./season";

export const SHOW = "Beast Games: World Champions";

/** Titles longer than this get cut off in search results. */
export const TITLE_ROOM = 65;

export function page({ title, description, path, image = "/og.jpg" }: { title: string; description: string; path: string; image?: string }): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, siteName: "Beast Games 3 fan site", type: "website", images: [{ url: image, width: 1200, height: 630, alt: title }] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

export function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", ...data }).replace(/</g, "\\u003c") }} />;
}

export const crumbs = (...trail: [name: string, path: string][]) => ({
  "@type": "BreadcrumbList",
  itemListElement: [["Beast Games 3", "/"] as [string, string], ...trail].map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: `${SITE}${path === "/" ? "" : path}` })),
});

export const seasonLd = {
  "@type": "TVSeason",
  name: SHOW,
  seasonNumber: 3,
  numberOfEpisodes: 10,
  datePublished: "2026-12-16",
  partOfSeries: { "@type": "TVSeries", name: "Beast Games", sameAs: "https://en.wikipedia.org/wiki/Beast_Games" },
};

export const episodeSlug = (e: Episode) =>
  `episode-${e.number}-${e.title
    .toLowerCase()
    .replace(/[$,?]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")}`;

export const longDate = (iso: string) => new Date(iso).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric", timeZone: "America/New_York" });
