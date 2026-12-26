// Photos come from a second address that is fast everywhere; if it is ever unreachable, the page's own copy steps in
// (see the script in app/layout.tsx).
import { flag } from "@/lib/nations";

const BASE = process.env.NEXT_PUBLIC_PHOTOS ?? "";

export const photo = (slug: string, size: 96 | 240 | 480 | "face" | "card") => `${BASE}/players/${slug}-${size}.webp`;

export function Photo({ slug, alt, sizes, eager = false, small = false }: { slug: string; alt: string; sizes?: string; eager?: boolean; small?: boolean }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={photo(slug, small ? 96 : 240)}
      srcSet={small ? `${photo(slug, 96)} 96w, ${photo(slug, 240)} 240w` : `${photo(slug, 240)} 240w, ${photo(slug, 480)} 480w`}
      sizes={sizes}
      width={240}
      height={260}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
    />
  );
}

export const Flag = ({ id }: { id: string }) => (
  <span className="flag" aria-hidden>
    {flag(id)}
  </span>
);
