import { levels, players, viewAt } from "@/lib/season";

export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = () => [...levels.map((n) => ({ file: `level-${n}.json` })), { file: "bios.json" }];

/** One file per episode: a visitor's browser only ever downloads what they may know. The bios say nothing about the show. */
export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const level = /^level-(\d+)\.json$/.exec((await params).file)?.[1];
  return Response.json(level ? viewAt(Number(level)) : Object.fromEntries(players.map((p) => [p.id, p.bio])));
}
