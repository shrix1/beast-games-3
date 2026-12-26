import type { SVGProps } from "react";

type Svg = SVGProps<SVGSVGElement>;

/** The mark of this site: a bolt, outlined like everything else here. */
export const Bolt = ({ fill = "#e64783", outline = "#000", ...props }: Svg & { outline?: string }) => (
  <svg viewBox="-4 -4 60 84" aria-hidden {...props}>
    <path d="M17 0h25L31 27h22L8 76l13-37H2Z" fill={fill} stroke={outline} strokeWidth={7} strokeLinejoin="round" paintOrder="stroke" />
  </svg>
);

export function Wordmark({ className = "text-[clamp(0.8rem,4.35vw,1.05rem)] sm:text-[1.15rem] lg:text-[1.3rem]" }: { className?: string }) {
  return (
    <span className={`inline-block select-none leading-none ${className}`}>
      <span className="sr-only">Beast Games 3, unofficial fan site</span>
      <span aria-hidden className="big flex items-end whitespace-nowrap">
        Beast
        <Bolt className="mx-[0.03em] -mb-[0.24em] h-[1.4em] w-auto" />
        Games 3
      </span>
      <span aria-hidden className="mt-[0.55em] block text-[0.42em] font-semibold uppercase tracking-[0.235em]">
        Unofficial fan site
      </span>
    </span>
  );
}

const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 2.2, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const icon = (...paths: string[]) =>
  function Icon(props: Svg) {
    return (
      <svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden {...stroke} {...props}>
        {paths.map((d) => (
          <path key={d} d={d} />
        ))}
      </svg>
    );
  };
export const Eye = icon("M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12Z", "M12 9.200a2.800 2.800 0 1 0 0 5.600 2.800 2.800 0 0 0 0-5.600Z");
export const Cup = icon("M4 9h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5ZM17 10.500h1.200a2.800 2.800 0 0 1 0 5.600H17M8 3.200v2.400M12.500 3.200v2.400");
export const Close = icon("m6 6 12 12M18 6 6 18");
export const Search = icon("M11 4.500a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13Z", "m20 20-4.200-4.200");
export const Send = icon("M12 19.500V5M5.500 11.200 12 4.700l6.500 6.500");
export const Pencil = icon("M12 20h8M4 20l1-4.500L16 4.500a2 2 0 0 1 3 3L8 19Z");
export const Ballot = icon("M4 12v7.500h16V12M7.500 15V4h9v11M10 8.200l1.600 1.600 3-3.200");
export const Bubble = icon("M4 5h16v11.500h-8.500L7 20.500v-4H4Z");
export const Film = icon("M4 5.500h16v13H4ZM10 9.300v5.400l4.500-2.700Z");
export const Faces = icon("M9 5.300a3.200 3.200 0 1 0 0 6.400 3.200 3.200 0 0 0 0-6.400Z", "M3 19.500c.3-3.700 2.600-5.700 6-5.700s5.700 2 6 5.700M15.500 5.600a3.200 3.200 0 0 1 0 5.800M17.500 14.200c2.100.7 3.300 2.500 3.500 5.300");
export const Sun = icon("M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z", "M12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M5.300 18.700l1.400-1.400M17.300 6.700l1.400-1.400");
export const Moon = icon("M20 14.200A8.300 8.300 0 0 1 9.800 4 8.300 8.300 0 1 0 20 14.200Z");
export const Play = (props: Svg) => (
  <svg viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor" aria-hidden {...props}>
    <path d="M7 4.200v15.600a1 1 0 0 0 1.500.9l12.600-7.800a1 1 0 0 0 0-1.700L8.500 3.300A1 1 0 0 0 7 4.200Z" />
  </svg>
);
export const XLogo = (props: Svg) => (
  <svg viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor" aria-hidden {...props}>
    <path d="M17.700 3h3.300l-7.300 8.300L22.300 21h-6.700l-5.300-6.900L4.300 21H1l7.800-8.900L.6 3h6.900l4.800 6.300Zm-1.200 16.100h1.800L6.500 4.800h-2Z" />
  </svg>
);
