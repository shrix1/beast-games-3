import type { MetadataRoute } from "next";
import { photo } from "@/components/photo";
import { SITE } from "@/lib/links";
import { episodes, players } from "@/lib/season";
import { episodeSlug } from "@/lib/seo";
import seasonJson from "@/data/season.json";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const changed = seasonJson.updated;
  const image = (slug: string) => {
    const src = photo(slug, "card");
    return src.startsWith("http") ? src : `${SITE}${src}`;
  };
  return [
    ...["", "/who-is-left", "/episodes", "/contestants", "/chat", "/about"].map((p) => ({ url: `${SITE}${p}`, lastModified: changed })),
    ...episodes.map((e) => ({ url: `${SITE}/episodes/${episodeSlug(e)}`, lastModified: changed })),
    ...players.map((p) => ({ url: `${SITE}/contestants/${p.slug}`, lastModified: changed, images: [image(p.slug)] })),
  ];
}
