# Beast Games 3 fan site

Vote for who wins "Beast Games: World Champions" (Season 3, Prime Video) and ask an AI chat about any of the 196 players and any episode, without spoilers. Unofficial, made by a fan.

- **https://beastgames3.shrix1.com** is the site. `mrbeastgames3.shrix1.com` and `bg.shrix1.com` forward to it, so that search engines see one site instead of three copies.
- The predecessor for Season 1 is [beastgames-gpt](https://github.com/shrix1/beastgames-gpt).

## How it is built

| Part | Where | Why |
|---|---|---|
| Pages | Next.js, exported to finished files (`out/`) | Static files are free and unlimited on Cloudflare, fast, and easy for search engines |
| Vote and chat | One small Worker, `worker/index.ts` | The free plan allows 10 ms of CPU per request, so the AI's answer is passed on as it comes |
| Votes, counters, AI costs | D1 database `beastgames3` | One ballot per person and episode; totals are kept by triggers |
| Photos | also on `beastgames3-photos.pages.dev` | `*.shrix1.com` is slow from India, `*.pages.dev` is not. If that address fails, the page uses its own copy |
| AI | Vercel AI Gateway, `openai/gpt-6-luna` | The cheapest that answers well (numbers below) |
| Bot check | Cloudflare Turnstile, invisible | Nobody can vote twice by deleting cookies without passing it again |
| Analytics | DataBull, self-hosted, without cookies | Visits, votes, AI costs, clicks on apps and the sponsor spot |

**Spoilers.** A visitor picks the last episode they have watched ("level"). `lib/season.ts` (`viewAt`) and `lib/knowledge.ts` cut everything off there. The browser downloads one file for that level only (`/data/level-N.json`), and the AI is never told anything later. Player pages cover what happened with the same words for everybody. `tests/unit/spoilers.test.ts` checks this for every level.

**The look** lives in `app/globals.css`: light by default, dark on request, both from the same few variables.

## Every day

```bash
pnpm install
node tools/get-photos.mjs && node scripts/build-og.mjs   # once after cloning: the photos are not in git
pnpm dev                    # pages on :3000, needs scripts/serve.sh next to it for /api
scripts/serve.sh --fake     # the built site with the real Worker on :8787, chat answers for free
pnpm test                   # unit tests
pnpm build && pnpm test:pages && pnpm test:e2e
pnpm stats                  # votes, questions, and what the AI has cost
tools/deploy.sh             # checks, builds, publishes, then checks the live site
```

## After new episodes (Dec 30, Jan 6, Jan 13)

1. `data/players.json`: for everyone who left, set `out: { episode, game, place }`. Add a `journey` line for those still in.
2. `data/episodes.json`: fill `recap` (text, games, sources) and `minutes` for the new episode. From then on the site offers it.
3. `data/season.json`: new facts with their `episode`, and today's date in `updated`.
4. `tests/unit/spoilers.test.ts`: add the number of players left to `shown`. The test fails if the roster does not add up.
5. `lib/ideas.ts`: a question or two about the new episode for the chat.
6. `tools/deploy.sh`

Always use the episode in which viewers *saw* something. If sources disagree, use the later one.

## Limits

All in `lib/limits.ts`, checked in `worker/index.ts` in this order:

| What | Limit | Against |
|---|---|---|
| Requests, per person | 12 a minute | hammering, before the database is touched |
| Requests, per network | 60 a minute | the same with many cookies |
| Pass (bot check) | every 6 hours | scripts |
| Questions, per person | 10 an hour, 30 a day | one visitor using up the money |
| Questions, per network | 40 an hour, 150 a day | many cookies on one connection |
| Questions, whole site | 1,000 a day | the bill |
| AI key | $5 a month | everything else |
| Ballots | 1 per person and episode, movable 10 times | double votes |
| New ballots, per network and episode | 25 an hour, 60 a day | ballot stuffing |

A network is an IPv4 address or the first 56 bits of an IPv6 address, stored only as a salted hash. It gets more room than a person because a school or a mobile carrier can put thousands of people behind one address. A refused or failed question counts nowhere. Ballots that turn out to be stuffed can be removed with `DELETE FROM ballots WHERE net = '...'`; the totals follow.

## Costs

- Cloudflare: free plan, 100,000 Worker requests and 100,000 written database rows a day **for the whole account**, other projects included. Pages and photos do not count. A voter needs about three requests. If the site takes off, Workers Paid ($5 a month) lifts both.
- AI: about $0.0003 per answer while the notes are in the provider's cache, $0.0026 for the first one after a pause.
- Measured on 2026-12-26: GPT-6 Luna costs 0.6 of Claude Haiku 5.5, because it counts the same text as fewer tokens. Its half-price "flex" tier takes six seconds to the first word instead of one to three. A little reasoning is on: without it, the model miscounted.

## Analytics

Goals in DataBull: `vote`, `ai_answer` (with tokens and price), `ai_spend_1_cent` (sent once per cent, so its number is the AI bill in cents), `chat_trouble`, `episode_set`, `share`, `prime_click`, `app_click`, `sponsor_click`, `coffee_click`, `x_click`. Nothing a visitor types is ever sent. Exact costs: `pnpm stats`.

## Set up once (done on 2026-12-26)

- D1 `beastgames3` and the Pages project `beastgames3-photos` (`wrangler pages project create ... --force`; without `--force` it makes a Worker and rewrites project files).
- Turnstile widget `beastgames3` (`wrangler turnstile widget create beastgames3 --domain beastgames3.shrix1.com --mode invisible`).
- Worker secrets: `AI_KEY` (AI Gateway), `SALT` and `STATS_KEY` (random), `TURNSTILE_SECRET`. The first three are also in `worker/.dev.vars` for local use; that file is ignored by git.
- Photos and preview pictures: `node scripts/build-images.mjs <folder with xx.jpg cards>`, then `node scripts/build-og.mjs`.

## Rights

The portraits are the show's official cast cards (Amazon MGM Studios, published by MysticArt Pictures). They are not ours and not part of this repository. If the owners object: delete `public/players` and `public/og` and publish again, or take the site down. Fonts: Archivo, Kanit and Rubik (Open Font License), flags for Windows from Twemoji (CC BY 4.0).
