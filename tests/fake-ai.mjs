// Stands in for the AI and for the bot check in tests: same addresses, same answers, no cost. The question decides what happens.
import { createServer } from "node:http";

export const seen = [];
export const fakeAi = createServer(async (req, res) => {
  if (req.url === "/seen") return void res.end(JSON.stringify(seen));
  let body = "";
  for await (const chunk of req) body += chunk;
  const ask = JSON.parse(body);
  if (req.url === "/verify") return void res.end(JSON.stringify({ success: ask.response === "a-person" }));
  seen.push(ask);
  if (seen.length > 80) seen.shift();
  const question = ask.messages.at(-1).content;
  if (/\bbroke\b/.test(question)) return void res.writeHead(402, { "content-type": "application/json" }).end('{"error":{"message":"budget exceeded"}}');
  if (/\bbusy\b/.test(question) && seen.filter((s) => s.messages.at(-1).content === question).length === 1) return void res.writeHead(429).end("busy"); // only the first time
  if (/\bfail\b/.test(question)) return void res.writeHead(500).end("no");
  const slow = /\bslow\b/.test(question);
  const text = /\blist\b/.test(question)
    ? "Three to watch:\n\n- **[Kemel](player:kg)** from Kyrgyzstan\n- [George](player:ge) from Georgia\n- [Susana](player:mx) from Mexico\n\nThat is all."
    : "[Rick](player:au) plays for Australia. He has **never** been sent to Elimination City, and he is known for his long grey beard.\n\nAsk me about [Taji](player:ck) next.";
  res.writeHead(200, { "content-type": "text/event-stream" });
  const send = (o) => res.write(`data: ${JSON.stringify(o)}\n\n`);
  for (const piece of text.match(/.{1,7}/gs)) {
    send({ choices: [{ index: 0, delta: { content: piece } }] });
    await new Promise((r) => setTimeout(r, slow ? 150 : 12));
  }
  // the last event as the Gateway sends it, with the price
  send({ choices: [{ index: 0, delta: {}, finish_reason: "stop" }], usage: { prompt_tokens: 18000, completion_tokens: 60, cost: 0.004, prompt_tokens_details: { cached_tokens: 17000 } } });
  res.end("data: [DONE]\n\n");
});

if (process.argv[1] === import.meta.filename) fakeAi.listen(Number(process.env.FAKE_PORT ?? 8799));
