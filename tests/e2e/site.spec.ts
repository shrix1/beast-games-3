import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { episodes, latest, players, viewAt } from "../../lib/season";

const now = viewAt(latest);
const left = now.players.filter((p) => p.status !== "out");
const phone = (page: Page) => page.viewportSize()!.width < 1024;
const at = (page: Page, level: number, theme?: string) =>
  page.addInitScript(([l, t]) => {
    localStorage.getItem("bg3:level") ?? localStorage.setItem("bg3:level", l!);
    if (t) localStorage.setItem("bg3:theme", t);
  }, [String(level), theme] as const);
const field = (page: Page) => page.getByLabel("Your question").first();
const said = (page: Page) => page.getByRole("log").locator("> p");
const sheet = (page: Page) => page.getByRole("dialog").filter({ has: page.getByRole("button", { name: "Ask the chat" }) });

const wider = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test("nothing sticks out sideways, from small phones to small laptops", async ({ browser }) => {
  for (const level of [null, 0, latest]) {
    const page = await browser.newPage({ baseURL: "http://localhost:8790" });
    if (level !== null) await at(page, level);
    for (const route of ["/", "/contestants/konstantinos-greece"]) {
      await page.goto(route);
      for (const width of [320, 360, 390, 768, 1024, 1180, 1280]) {
        await page.setViewportSize({ width, height: 800 });
        expect(await wider(page), `${route}, episode ${level}, ${width} px`).toBeLessThanOrEqual(0);
      }
    }
    await page.close();
  }
});

test("a first visit asks for the episode, then shows who is left", async ({ page }) => {
  const fetched: string[] = [];
  page.on("request", (r) => r.url().includes("/data/") && fetched.push(new URL(r.url()).pathname));
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "196 nations. One champion." })).toBeVisible();
  await expect(page.locator(".card")).toHaveCount(0);
  expect(fetched).toEqual([]);
  await page.getByRole("button", { name: new RegExp(episodes[latest - 1]!.title.replace(/[$?]/g, "\\$&")) }).click();
  await expect(page.locator(".card")).toHaveCount(left.length);
  await expect(page.getByText(String(left.length), { exact: true }).first()).toBeVisible();
  expect(new Set(fetched)).toEqual(new Set([`/data/level-${latest}.json`]));
  await page.reload();
  await expect(page.locator(".card")).toHaveCount(left.length);
  await expect(page.getByRole("heading", { name: "196 nations. One champion." })).toBeHidden();
});

test("voting throws confetti and shows the results, and a change of mind stays one vote", async ({ page }) => {
  await at(page, latest);
  await page.goto("/");
  const [a, b] = [left[0]!, left[3]!];
  await page.locator(`.card[href="/contestants/${a.slug}"]`).click();
  await expect(sheet(page)).toContainText(players.find((p) => p.id === a.id)!.bio);
  await page.getByRole("button", { name: `Vote for ${a.name}` }).click();
  await expect(page.locator("dialog canvas.confetti")).toBeAttached();
  await expect(sheet(page).getByRole("status")).toContainText("Your pick");
  await expect(page.getByRole("button", { name: "Share my pick" })).toBeFocused();
  await expect(page.locator("canvas.confetti")).toHaveCount(0, { timeout: 9_000 }); // and cleans up after itself
  await page.getByRole("button", { name: "Close" }).click();
  await expect(page.locator(".card[data-pick]")).toHaveAttribute("href", `/contestants/${a.slug}`);
  await expect(page.getByText(`You back ${a.name}.`)).toBeVisible();
  await page.locator(`.card[href="/contestants/${b.slug}"]`).click();
  await page.getByRole("button", { name: `Switch to ${b.name}` }).click();
  await expect(sheet(page).getByRole("status")).toContainText("Your pick");
  await page.reload();
  await expect(page.locator(".card[data-pick]")).toHaveAttribute("href", `/contestants/${b.slug}`);
});

test("the chat answers, and a name in the answer opens that player", async ({ page }) => {
  await at(page, latest);
  await page.goto("/chat");
  await field(page).fill("give me a list");
  await field(page).press("Enter");
  await expect(page.getByText("That is all.")).toBeVisible();
  await page.getByRole("log").getByRole("button", { name: "Kemel" }).click();
  await expect(page.getByRole("dialog", { name: "Kemel, Kyrgyzstan" })).toBeVisible();
});

test("a question can be about an episode or a player picked by hand", async ({ page }) => {
  await at(page, latest);
  await page.goto("/chat");
  await page.getByRole("button", { name: "Ask about Episode 3" }).click();
  await page.getByRole("button", { name: "Who left in Episode 3?" }).click();
  await expect(said(page).first()).toHaveText("Who left in Episode 3?");
  await expect(page.getByText("next.")).toBeVisible();
  await page.getByRole("button", { name: "A player" }).click();
  await page.getByRole("searchbox").fill("usa");
  await page.getByRole("dialog", { name: "Pick a player" }).getByRole("listitem").getByRole("button").click(); // exactly one
  await expect(field(page)).toHaveAttribute("placeholder", "Ask about Dewhon");
  await field(page).fill("what does he do for work?");
  await page.keyboard.press("Enter");
  await expect(said(page).last()).toHaveText("About Dewhon from the United States: what does he do for work?");
});

test("a question asked before the episode is known goes out once it is", async ({ page }) => {
  await page.goto("/chat");
  await field(page).fill("how does this work");
  await page.keyboard.press("Enter");
  await page.getByRole("dialog", { name: "How far are you?" }).getByRole("button", { name: /Price of Power/ }).click();
  await expect(said(page)).toHaveText(["how does this work"]);
  await expect(page.getByText("next.")).toBeVisible();
});

test("Stop neither sends a draft nor answers a double tap", async ({ page }) => {
  await at(page, latest);
  await page.goto("/chat");
  await field(page).fill("slow please");
  await page.getByRole("button", { name: "Send" }).click();
  await page.getByRole("button", { name: "Stop" }).click(); // the second half of a double tap
  await expect(page.getByRole("log").getByText("plays for")).toBeVisible();
  await field(page).fill("half typed");
  await page.waitForTimeout(500);
  await page.getByRole("button", { name: "Stop" }).click();
  await expect(page.getByRole("log").getByRole("alert")).toContainText("Stopped.");
  await expect(said(page)).toHaveCount(1);
  await expect(field(page)).toHaveValue("half typed");
});

test("when the AI money is gone the chat says so and offers the coffee link", async ({ page }) => {
  await at(page, latest);
  await page.goto("/chat");
  await field(page).fill("are you broke");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("alert").getByText("Voting still works")).toBeVisible();
  await expect(page.getByRole("alert").getByRole("link", { name: "Buy me a coffee" })).toHaveAttribute("href", "https://buymeacoffee.com/shrix1");
});

test("going back an episode hides what came later and empties the chat", async ({ page }) => {
  await at(page, latest);
  await page.goto("/chat");
  await field(page).fill("give me a list");
  await page.keyboard.press("Enter");
  await expect(page.getByText("That is all.")).toBeVisible();
  await page.getByRole("banner").getByRole("button", { name: `Ep ${latest}` }).click();
  await page.getByRole("dialog").getByRole("button", { name: /The World Competes/ }).click();
  await expect(page.getByText("That is all.")).toHaveCount(0);
  await page.goto("/who-is-left");
  await expect(page.getByRole("button", { name: "Show it anyway" })).toBeVisible();
});

test("a player page gives nothing away: to strangers, and to people who are not that far", async ({ browser }) => {
  const covers: string[] = [];
  for (const id of ["us", "kg"]) {
    const p = players.find((x) => x.id === id)!; // one is out, the other still in
    const stranger = await browser.newPage({ baseURL: "http://localhost:8790" });
    await stranger.goto(`/contestants/${p.slug}`);
    await expect(stranger.getByText(/Out in Episode|Still in\./)).toBeHidden();
    await stranger.locator("summary").click();
    await expect(stranger.getByText(/Out in Episode|Still in\./).first()).toBeVisible();
    const early = await browser.newPage({ baseURL: "http://localhost:8790" });
    await at(early, 1);
    await early.goto(`/contestants/${p.slug}`);
    const cover = early.locator("main div", { has: early.getByRole("button", { name: "Show it anyway" }) }).last().locator("..");
    covers.push((await cover.innerText()).replace(/\s+/g, " "));
    await expect(early.getByText(/Out in Episode/)).toHaveCount(0);
  }
  expect(covers[0]).toBe(covers[1]);
});

test("a recap is never readable before its cover is up", async ({ browser }) => {
  // without scripts from the site the page stays as it is before the cover can appear
  const page = await (await browser.newContext({ baseURL: "http://localhost:8790" })).newPage();
  await page.route("**/_next/static/chunks/**", (r) => (r.request().resourceType() === "script" ? r.abort() : r.continue()));
  await at(page, 2);
  await page.goto("/episodes/episode-5-worlds-collide");
  await expect(page.getByRole("heading", { name: "Worlds Collide" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "What happened" })).toBeHidden();
  await page.goto("/episodes/episode-2-500000-to-betray-your-team");
  await expect(page.getByRole("heading", { name: "What happened" })).toBeVisible();
});

test("light is the default, dark is remembered and there from the first moment", async ({ browser }) => {
  const page = await (await browser.newContext({ baseURL: "http://localhost:8790", colorScheme: "dark" })).newPage();
  const ground = () => page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor);
  await page.goto("/about");
  expect(await ground()).toBe("rgb(255, 255, 255)");
  await page.getByRole("button", { name: "Light or dark" }).click();
  await expect.poll(ground).toBe("rgb(11, 16, 48)");
  await page.route("**/_next/static/chunks/**", (r) => (r.request().resourceType() === "script" ? r.abort() : r.continue()));
  await page.goto("/episodes");
  expect(await ground()).toBe("rgb(11, 16, 48)");
});

test("search finds everyday names, surnames and names without accents", async ({ page }) => {
  await at(page, latest);
  await page.goto("/contestants");
  for (const [typed, found] of [["eniko", "Enikő"], ["USA", "Dewhon"], ["england", "Elvira"], ["gavin", "Dewhon"], ["holland", "Thirzah"]] as const) {
    await page.getByPlaceholder("Player or country").first().fill(typed);
    await expect(page.locator("main .card"), typed).toHaveCount(1);
    await expect(page.locator("main .card")).toContainText(found);
  }
});

test("every episode leads to Prime Video, and the free spot to a message on X", async ({ page }) => {
  await page.goto("/episodes");
  const links = await page.getByRole("link", { name: /^Watch Episode \d+ on Prime Video$/ }).evaluateAll((all) => all.map((a) => (a as HTMLAnchorElement).href));
  expect(links).toEqual(episodes.map((e) => e.prime));
  expect(new Set(links).size).toBe(10);
  await expect(page.getByRole("link", { name: /Your logo here/ })).toHaveAttribute("href", /^https:\/\/x\.com\/messages\/compose\?recipient_id=\d+&text=/);
});

test("a photo that fails on the fast address comes from the site itself", async ({ page }) => {
  await page.goto("/about");
  const src = await page.evaluate(async (slug) => {
    const i = new Image();
    i.src = `https://photos.invalid/players/${slug}-240.webp`;
    document.body.append(i);
    await new Promise((r) => setTimeout(r, 1500));
    return [i.src, i.naturalWidth] as const;
  }, players[0]!.slug);
  expect(src[0]).toContain(`localhost:8790/players/${players[0]!.slug}-240.webp`);
  expect(src[1]).toBeGreaterThan(0);
});

const routes = ["/", "/chat", "/episodes", "/episodes/episode-5-worlds-collide", "/episodes/episode-6-last-ship-standing", "/contestants", `/contestants/${left[0]!.slug}`, "/who-is-left", "/about", "/nowhere"];
for (const theme of ["light", "dark"])
  for (const route of routes)
    test(`${route} in ${theme} is accessible, fits the screen and logs no error`, async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => m.type() === "error" && !(route === "/nowhere" && /404/.test(m.text())) && errors.push(m.text()));
      await at(page, latest, theme);
      await page.goto(route);
      await page.waitForTimeout(900); // cards have finished appearing
      expect(await wider(page)).toBeLessThanOrEqual(0);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.html.slice(0, 140)).join(" || ")}`)).toEqual([]);
      expect(errors).toEqual([]);
      if (phone(page)) await expect(page.getByRole("navigation", { name: "Main" }).last()).toBeInViewport();
    });
