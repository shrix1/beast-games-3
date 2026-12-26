import { describe, expect, it } from "vitest";
import { pieces } from "@/components/use-chat";
import { blocks, inline } from "@/lib/rich";

describe("what the chat writes", () => {
  it("turns player links into players, also inside bold", () => {
    expect(inline("**[Kemel](player:kg)** leads")).toEqual([{ kind: "player", text: "Kemel", id: "kg" }, { kind: "text", text: " leads" }]);
    expect(inline("[Kemel](player:KG)")).toEqual([{ kind: "player", text: "Kemel", id: "kg" }]);
  });
  it("links only to https, everything else stays plain text", () => {
    expect(inline("[a](https://x.com/b)")[0]).toMatchObject({ kind: "link", href: "https://x.com/b" });
    for (const bad of ["javascript:alert(1)", "http://x.com", "data:text/html,x", "player:kyrgyzstan"]) expect(inline(`[a](${bad})`).every((p) => p.kind === "text")).toBe(true);
  });
  it("keeps a list together over blank lines and strips headings", () => {
    const out = blocks("## Left\n\n- a\n\n- b\n\nEnd\n1. x\n2) y");
    expect(out.map((b) => b.kind)).toEqual(["p", "ul", "p", "ol"]);
    expect(out[1]).toMatchObject({ items: [[{ text: "a" }], [{ text: "b" }]] });
    expect(out[0]).toEqual({ kind: "p", lines: [[{ kind: "text", text: "Left" }]] });
  });
  it("never flashes half a link while the answer is being written", () => {
    const full = "Ask **[Kemel](player:kg)** or [George](player:ge) about **the ship** now";
    for (let i = 1; i <= full.length; i++) {
      const shown = JSON.stringify(blocks(full.slice(0, i), true));
      expect(shown, full.slice(0, i)).not.toMatch(/player:|\]\(|\[K|\[G|\*\*/);
    }
  });
});

describe("reading the event stream", () => {
  const stream = (...chunks: string[]) => new ReadableStream<Uint8Array>({ start(c) { for (const x of chunks) c.enqueue(new TextEncoder().encode(x)); c.close(); } });
  const read = async (s: ReadableStream<Uint8Array>) => { let t = ""; for await (const p of pieces(s)) if (typeof p === "string") t += p; return t; };
  const event = (content: string) => `data: ${JSON.stringify({ choices: [{ delta: { content } }] })}\n\n`;

  it("survives chunks cut anywhere", async () => {
    const all = `: keep-alive\n\n${event("Enikő ")}${event("wins")}data: {"choices":[{"delta":{},"finish_reason":"stop"}]}\n\ndata: [DONE]\n\n`;
    for (const cut of [1, 7, 20, 45, 60, 90]) expect(await read(stream(all.slice(0, cut), all.slice(cut)))).toBe("Enikő wins");
  });
  it("hands over the price that comes after the end", async () => {
    const got = [];
    for await (const p of pieces(stream(event("Hi"), "data: [DONE]\n\n", 'data: {"used":{"usd":0.001,"cents":1}}\n\n'))) got.push(p);
    expect(got).toEqual(["Hi", { usd: 0.001, cents: 1 }]);
  });
  it("reports an error that arrives in the middle", async () => {
    await expect(read(stream(event("Hi"), 'data: {"error":{"message":"overloaded"}}\n\n'))).rejects.toThrow("overloaded");
  });
});
