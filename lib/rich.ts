// The few bits of Markdown the chat is told to use: paragraphs, lists, bold, italics and links.
export type Inline = { kind: "text" | "bold" | "italic"; text: string } | { kind: "link"; text: string; href: string } | { kind: "player"; text: string; id: string };
export type Block = { kind: "p"; lines: Inline[][] } | { kind: "ul" | "ol"; items: Inline[][] };

const TOKEN = /\[([^\]\n]+)\]\(([^)\s]+)\)|\*\*([^*\n]+)\*\*|\*([^*\s][^*\n]*)\*/g;

export function inline(source: string): Inline[] {
  const out: Inline[] = [];
  let at = 0;
  const text = (t: string) => t && out.push({ kind: "text", text: t });
  for (const m of source.matchAll(TOKEN)) {
    text(source.slice(at, m.index));
    at = m.index + m[0].length;
    if (m[2]) {
      const id = /^player:([a-z]{2})$/i.exec(m[2])?.[1]?.toLowerCase();
      if (id) out.push({ kind: "player", text: m[1]!, id });
      else if (/^https:\/\//.test(m[2])) out.push({ kind: "link", text: m[1]!, href: m[2] });
      else text(m[1]!);
    } else if (m[3]) {
      // names are often bold and a link at once
      const inner = inline(m[3]);
      if (inner.length === 1 && inner[0]!.kind === "text") out.push({ kind: "bold", text: m[3] });
      else out.push(...inner);
    } else out.push({ kind: "italic", text: m[4]! });
  }
  text(source.slice(at));
  return out;
}

/** While text is still arriving, its last mark may be cut in half. Hold it back instead of showing it raw. */
function settle(source: string): string {
  let s = source.replace(/\[[^\]\n]*(?:\](?:\([^)\n]*)?)?$/, "").replace(/(^|[^*])\*$/, "$1");
  const line = s.slice(s.lastIndexOf("\n") + 1);
  if ((line.split("**").length - 1) % 2) {
    const open = s.lastIndexOf("**");
    s = s.slice(0, open) + s.slice(open + 2);
  }
  return s;
}

export function blocks(source: string, streaming = false): Block[] {
  const clean = streaming ? settle(source) : source;
  const out: Block[] = [];
  for (const raw of clean.split("\n")) {
    const line = raw.trim();
    if (!line) {
      out.push({ kind: "p", lines: [] });
      continue;
    }
    const item = /^(?:([-*•])|(\d+)[.)])\s+(.*)$/.exec(line);
    const last = out.at(-1);
    if (item) {
      const kind = item[1] ? "ul" : "ol";
      // a blank line between two items does not end the list
      if (last?.kind === "p" && !last.lines.length && out.at(-2)?.kind === kind) out.pop();
      const list = out.at(-1);
      if (list?.kind === kind) list.items.push(inline(item[3]!));
      else out.push({ kind, items: [inline(item[3]!)] });
    } else {
      const words = inline(line.replace(/^#{1,6}\s+/, ""));
      if (last?.kind === "p") last.lines.push(words);
      else out.push({ kind: "p", lines: [words] });
    }
  }
  return out.filter((b) => b.kind !== "p" || b.lines.length);
}
