/**
 * Generates the README screenshots with realistic sample content on a fresh database.
 * Run: npm run screenshots   (not part of the regular test suite)
 */
import { expect, test, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const TOKEN = "e2e-token-0123456789abcdefghijkl";
async function shot(page: Page, name: string) {
  const dismiss = page.getByRole("button", { name: "Dismiss" });
  while (await dismiss.count()) await dismiss.first().click(); // no toasts in the README images
  // a window as tall as the page: the menu and the background reach the bottom, like on a tall screen
  const height = await page.evaluate(() => document.querySelector("main")!.scrollHeight + document.querySelector("header")!.clientHeight);
  await page.setViewportSize({ width: 1440, height: Math.max(900, height) });
  await page.waitForTimeout(1000); // let the tab's boot-up animation finish
  await page.screenshot({ path: `../../docs/screenshots/${name}.png` });
  await page.setViewportSize({ width: 1440, height: 900 });
}

/** One panel on its own, without the header that stays on top while scrolling. */
async function panel(page: Page, title: string, name: string) {
  const box = page.locator("section", { has: page.getByRole("heading", { name: title }) });
  await page.setViewportSize({ width: 1440, height: 2400 });
  await page.waitForTimeout(1000);
  await box.screenshot({ path: `../../docs/screenshots/${name}.png` });
  await page.setViewportSize({ width: 1440, height: 900 });
}

async function send(page: Page, text: string) {
  await page.getByLabel("Message").fill(text);
  await page.getByRole("button", { name: "Send" }).click();
}

test("README screenshots", async ({ page }) => {
  test.setTimeout(300_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.locator("#stark-api-url").fill("http://127.0.0.1:8200");
  await page.getByPlaceholder("STARK_API_TOKEN from your .env").fill(TOKEN);
  await page.getByRole("button", { name: "Connect", exact: true }).click();
  await expect(page.getByText("Your AI social media team")).toBeVisible({ timeout: 15_000 });

  await page.getByRole("button", { name: "Command", exact: true }).click();
  for (const p of ["LinkedIn", "Mastodon", "Bluesky"]) {
    await send(page, `EDITH, write a ${p} post about our launch week`);
    await expect(page.getByText(new RegExp(`Here's a ${p} draft`))).toBeVisible({ timeout: 20_000 });
  }
  await send(page, "Friday, check our mentions and draft replies");
  await expect(page.getByText(/SIMULATED sample inbox/).last()).toBeVisible({ timeout: 20_000 });
  await send(page, "Wanda, give me three post ideas for our launch week"); // show an assistant's presence
  await expect(page.getByText("completed").first()).toBeVisible({ timeout: 20_000 });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(2500); // let the particles form
  await shot(page, "command");
  await page.keyboard.press("Control+Shift+Space"); // full-screen assistant
  await page.waitForTimeout(2500);
  await page.screenshot({ path: "../../docs/screenshots/assistant.png" });
  await page.keyboard.press("Escape");

  // Content: schedule one for tomorrow with auto-publish, simulate one, keep one as a draft
  await page.getByRole("button", { name: "Content", exact: true }).click();
  const cards = page.getByTestId("content-item");
  await expect(cards).toHaveCount(3);
  const linkedin = cards.filter({ hasText: "Three things we learned" });
  await linkedin.getByRole("button", { name: "Schedule" }).click();
  const t = new Date(Date.now() + 24 * 3600_000);
  t.setHours(9, 30, 0, 0);
  await linkedin.getByLabel("Publish date and time").fill(new Date(t.getTime() - t.getTimezoneOffset() * 60000).toISOString().slice(0, 16));
  await linkedin.getByRole("button", { name: "Save schedule" }).click();
  await expect(linkedin.getByText("auto-publish approved")).toBeVisible();
  const masto = cards.filter({ hasText: "Behind the scenes" });
  await masto.getByRole("button", { name: "Publish (simulation)" }).click();
  await masto.getByRole("button", { name: "Run simulation" }).click();
  await expect(masto.getByText("SIMULATED", { exact: true })).toBeVisible();
  const bsky = cards.filter({ hasText: "New video is up" });
  await bsky.getByRole("button", { name: "Publish (simulation)" }).click(); // show the confirm step
  await page.waitForTimeout(400);
  await shot(page, "content");
  await bsky.getByRole("button", { name: "Cancel" }).click();

  // Approval card: D.U.M.-E. asks before publishing from chat
  const id = (await bsky.innerText()).match(/cnt_[0-9a-f]{16}/)![0];
  await page.getByRole("button", { name: "Command", exact: true }).click();
  await send(page, `DUM-E, publish ${id}`);
  await expect(page.getByRole("button", { name: "Approve once" })).toBeVisible({ timeout: 20_000 });
  await page.waitForTimeout(400);
  await shot(page, "approval");
  await page.getByRole("button", { name: "Approve once" }).click();
  await expect(page.getByText(/whirr\s+SIMULATED publish/).last()).toBeVisible({ timeout: 20_000 });

  // Team review: parallel reviews + Ultron's challenge, shown in Tasks
  await send(page, "JARVIS, ask the whole team to review our launch week plan");
  await expect(page.getByText(/Team review complete/).last()).toBeVisible({ timeout: 30_000 });
  await page.getByRole("button", { name: "trace" }).last().click();
  await expect(page.getByText(/Agent messages \(\d+\)/)).toBeVisible();
  await page.waitForTimeout(500);
  await shot(page, "collaboration");

  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.getByText(/Setup · \d\/4/)).toBeVisible();
  await page.waitForTimeout(500);
  await shot(page, "start");

  await page.getByRole("button", { name: "Agents", exact: true }).click();
  await expect(page.getByRole("heading", { name: "ULTRON", exact: true })).toBeVisible();
  await page.waitForTimeout(400);
  await shot(page, "agents");

  await page.getByRole("button", { name: "Models", exact: true }).click();
  await expect(page.getByText(/free requests left today/)).toBeVisible();
  await page.waitForTimeout(400);
  await shot(page, "models");
  // Live, Calendar and Analytics. Analytics needs real engagement from Bluesky/Mastodon, which a test database
  // does not have, so that one screenshot uses clearly fictional sample numbers (README says so).
  await page.getByRole("button", { name: "Live", exact: true }).click();
  await send2(page);
  await page.waitForTimeout(1500);
  await shot(page, "live");

  await page.getByRole("button", { name: "Calendar", exact: true }).click();
  await expect(page.getByText("Drag a scheduled post", { exact: false })).toBeVisible();
  await shot(page, "calendar");

  await page.route("**/api/social/analytics*", (r) => r.fulfill({ json: sampleAnalytics() }));
  await page.getByRole("button", { name: "Analytics", exact: true }).click();
  await expect(page.getByText("Best slot so far")).toBeVisible();
  await page.waitForTimeout(800);
  await shot(page, "analytics");

  // Listening with clearly fictional sample posts (.example handles), and the Studio
  await page.route("**/api/listening/watches", (r) =>
    r.request().method() === "GET" ? r.fulfill({ json: { enabled: true, watches: sampleWatches() } }) : r.continue());
  await page.route("**/api/listening/mentions*", (r) => r.fulfill({ json: { mentions: sampleMentions(), competitors: [] } }));
  await page.getByRole("button", { name: "Listening", exact: true }).click();
  await expect(page.getByText("Draft reply").first()).toBeVisible();
  await shot(page, "listening");
  await page.getByRole("button", { name: "Studio", exact: true }).click();
  await page.getByLabel("Link or text to repurpose").fill("https://example.com/blog/how-we-plan-a-week-of-posts");
  await shot(page, "studio");

  await page.getByRole("button", { name: "Library", exact: true }).click();
  for (const [name, body] of [["New video", "New video is up: {title}. {one-line hook} {link}"], ["Weekly recap", "This week at {brand}: {three wins}. What should we build next?"]]) {
    await page.getByLabel("Name").fill(name);
    await page.getByLabel("Text").fill(body);
    await page.getByRole("button", { name: "Add", exact: true }).click();
    await expect(page.getByText(body)).toBeVisible();
  }
  await shot(page, "library");

  await page.getByRole("button", { name: "Automations", exact: true }).click();
  for (const r of ["Thank people who praise us", "Alert me about complaints and crises", "Friday recap of the week"]) {
    await page.getByRole("tab", { name: /Recipe gallery/ }).click();
    await page.getByRole("button", { name: `Use recipe ${r}` }).click();
    await expect(page.getByRole("switch", { name: new RegExp(`Switch ${r}`) })).toBeVisible();
  }
  await page.getByRole("switch", { name: /Switch Thank people/ }).click();
  await expect(page.getByText("1 on")).toBeVisible();
  await page.getByRole("button", { name: "Edit" }).nth(1).click();
  await expect(page.getByText("Edit automation")).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, 0));
  await shot(page, "automations");

  await page.getByRole("button", { name: "Compose", exact: true }).click();
  await page.getByLabel("Post text").fill("We just shipped a drag-and-drop calendar for STARK AI. Which feature should we build next? #opensource");
  await page.getByLabel("Who can reply").selectOption("followers");
  await page.evaluate(() => window.scrollTo(0, 0));
  await shot(page, "compose");

  // Video studio with a real clip made here (needs ffmpeg on PATH)
  const clip = path.join(mkdtempSync(path.join(tmpdir(), "stark-clip-")), "launch-week.mp4");
  execFileSync("ffmpeg", ["-loglevel", "error", "-loop", "1", "-i", "../../docs/social-preview.png", "-f", "lavfi", "-i", "sine=frequency=220:sample_rate=48000",
    "-t", "12", "-vf", "zoompan=z='1+0.002*on':d=1:x='(iw-iw/zoom)/2':y='(ih-ih/zoom)/2':s=1280x720:fps=25", "-pix_fmt", "yuv420p", "-shortest", clip]);
  await page.getByRole("button", { name: "Studio", exact: true }).click();
  await page.locator('input[type="file"][accept*="video/mp4"]').setInputFiles(clip);
  await expect(page.getByAltText("First frame of the cut")).toBeVisible({ timeout: 30_000 });
  const studio = page.locator("section", { has: page.getByRole("heading", { name: "Video studio" }) });
  await studio.getByLabel("Start (s)").fill("2");
  await studio.getByLabel("End (s)").fill("8");
  await studio.getByText("Square", { exact: false }).first().click();
  await studio.getByText("Captions", { exact: true }).first().click();
  await studio.getByLabel(/^Captions/).selectOption("burn");
  await studio.getByLabel("Caption script").fill("Three things we learned shipping in public.");
  await studio.getByLabel("Caption animation").selectOption("karaoke");
  await studio.getByRole("button", { name: /Export 2 sizes/ }).click();
  await expect(studio.getByText(/Export · done/)).toHaveCount(2, { timeout: 90_000 });
  await expect(page.getByAltText("Last frame of the cut")).toBeVisible();
  await page.waitForTimeout(500);
  await panel(page, "Video studio", "video");

  // Voice and local AI: a key or Ollama is not available here, so the status answers are samples; the screens are real.
  await page.route("**/api/voice/status", (r) => r.fulfill({ json: { engine: "gemini", configured: true, local_audio: true, local_reason: "", language: "auto", urdu_script: "urdu", fast: true, offline_stt: true } }));
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await expect(page.getByText("Voices: pick one for each assistant and press Hear")).toBeVisible();
  await panel(page, "STARK voice", "voice");
  await page.route("**/api/models/local", async (r) => {
    const real = await (await r.fetch()).json();
    const local = ["vision", "wanda"];
    await r.fulfill({ json: { ...real, enabled: true, error: null, models: ["llama3.2:3b", "qwen3:4b"],
      agents: AGENTS.map(([id, name]) => ({ id, name, provider: local.includes(id) ? "ollama" : "openrouter", model: "" })),
      jobs: [{ id: "s1", model: "qwen3:8b", status: "downloading", completed: 62, total: 100 }] } });
  });
  await page.getByRole("button", { name: "Models", exact: true }).click();
  await page.getByLabel("Agent for local model").selectOption("wanda");
  await page.getByLabel("Installed local model").selectOption("llama3.2:3b");
  await panel(page, "Local models (Ollama)", "local-ai");

  // Autopilot: a real campaign; its stories are samples, because the news of the day is not
  await page.route("**/api/autopilot/campaigns/*", async (r) => {
    if (r.request().method() !== "GET") return r.continue();
    const real = await (await r.fetch()).json();
    await r.fulfill({ json: { ...real, ...sampleCampaign(real) } });
  });
  await page.getByRole("button", { name: "Autopilot", exact: true }).click();
  await page.getByRole("button", { name: "Create your first campaign" }).click();
  await page.getByLabel("Campaign name").fill("Open-source news");
  await page.getByLabel("Topics (comma separated)").fill("open source, creator tools");
  await page.getByLabel("SEO keywords (comma separated)").fill("open source, content calendar");
  await page.getByLabel("Source type").selectOption("rss");
  await page.getByLabel("Source", { exact: true }).fill("http://127.0.0.1:8798/feed.xml");
  await page.getByRole("button", { name: "Create campaign" }).click();
  await expect(page.getByRole("heading", { name: "Open-source news" })).toBeVisible();
  await expect(page.getByText("fact-checked").first()).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, 0));
  await shot(page, "autopilot");

  // Brands last: an active brand filters every other view
  await page.getByRole("button", { name: "Brands", exact: true }).click();
  for (const b of SAMPLE_BRANDS) {
    await page.getByRole("button", { name: "New brand" }).click();
    for (const [label, value] of Object.entries(b)) await page.getByLabel(label).fill(value);
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.getByText(b["Voice and tone"])).toBeVisible();
  }
  await page.getByRole("button", { name: "Use", exact: true }).first().click();
  await expect(page.getByText("Agents are writing as")).toBeVisible();
  await page.getByRole("button", { name: "Edit", exact: true }).first().click();
  await shot(page, "brands");
});

const SAMPLE_BRANDS: Record<string, string>[] = [
  { Name: "Harbour Coffee", Colour: "#f59e0b", "Voice and tone": "Warm, short sentences, a little playful", Audience: "Coffee lovers in the city", "Hashtags it uses (comma separated)": "#coffee, #shoplocal", "Never use these words (the post checker blocks them)": "cheap, guaranteed", "Platforms (comma separated)": "bluesky, mastodon, threads", Guidelines: "Talk about our roasts, events and baristas. Never discuss other cafés." },
  { Name: "Paper Kite Studio", Colour: "#a78bfa", "Voice and tone": "Confident, clear, no jargon", Audience: "Small businesses that need a website", "Hashtags it uses (comma separated)": "#webdesign, #smallbusiness", "Platforms (comma separated)": "linkedin, bluesky" },
];

function sampleCampaign(c: { id: string; name: string }) {
  const item = (n: number, platform: string, text: string, title: string, hours: number, score: number) => ({
    id: `cnt_${String(n).repeat(16)}`, platform, kind: "post", text, thread: [], media: [], reply_to: null, campaign: c.name, sponsored: false, status: "scheduled",
    scheduled_for: new Date(Date.now() + hours * 3600_000).toISOString(), paused: false, simulated: true, external_url: null, created_by: "autopilot", error: null,
    check: { verdict: "pass", issues: [] }, review: null, due: false, fingerprint: `f${n}`, auto_publish: false,
    autopilot: { campaign_id: c.id, research_id: `r${n}`, source_url: "https://news.example/story", source_title: title, source: "rss:news.example", story_score: score, keywords: ["open source", "content calendar"], hashtags: ["#OpenSource"],
      gate: { verdict: "pass", score, reasons: [] }, fact_check: { supported: true, problems: [] }, trust: "copilot", slot: "09:00" },
  });
  return {
    items: [
      item(1, "bluesky", "A free toolkit now adds approval steps to AI agents, with 12 built-in rules. Would you let an agent post without asking? #OpenSource\n\nhttps://news.example/toolkit", "Open-source toolkit adds approval steps to AI agents", 14, 88),
      item(2, "mastodon", "How a volunteer project plans its posts: fill the calendar on Monday, then only react. What does your week look like? #OpenSource\n\nhttps://news.example/planning", "How a volunteer project plans a week of posts", 18, 81),
    ],
    research: [{ id: "r3", source: "rss:news.example", title: "Accessible colour palettes, explained", url: "https://news.example/colours", summary: "", published_at: new Date().toISOString(), score: 74, keywords: ["open source"], status: "new", note: null, created_at: new Date().toISOString() }],
  };
}

const AGENTS = [["vision", "VISION"], ["wanda", "WANDA"], ["jarvis", "J.A.R.V.I.S."], ["friday", "F.R.I.D.A.Y."], ["edith", "E.D.I.T.H."], ["ultron", "ULTRON"], ["jocasta", "JOCASTA"], ["dum_e", "D.U.M.-E."], ["u", "U"]];

function sampleWatches() {
  const at = new Date().toISOString();
  return [
    { id: "w1", kind: "keyword", query: "stark ai", platforms: ["bluesky", "mastodon"], label: "", enabled: true, interval_min: 15, last_run_at: at, last_error: null, created_at: at, new: 2 },
    { id: "w2", kind: "hashtag", query: "BuildInPublic", platforms: ["bluesky"], label: "", enabled: true, interval_min: 15, last_run_at: at, last_error: null, created_at: at, new: 1 },
    { id: "w3", kind: "account", query: "rival-sample.bsky.social", platforms: ["bluesky"], label: "", enabled: true, interval_min: 15, last_run_at: at, last_error: null, created_at: at, new: 0 },
  ];
}

function sampleMentions() {
  const ago = (m: number) => new Date(Date.now() - m * 60000).toISOString();
  const m = (id: string, watch: string, platform: string, author: string, text: string, category: string, mins: number) => ({
    id, watch_id: watch, platform, external_id: id, url: null, author, text, posted_at: ago(mins), likes: 2, reposts: 0, replies: 1, category, status: "new", created_at: ago(mins),
  });
  return [
    m("m1", "w1", "bluesky", "@curious-sample.example", "Does STARK AI work with Mastodon too, or only Bluesky?", "question", 4),
    m("m2", "w1", "mastodon", "@user-sample@social.example", "Scheduled posts didn't go out last night, anyone else seeing this?", "complaint", 31),
    m("m3", "w2", "bluesky", "@maker-sample.example", "Day 12 of #BuildInPublic: our open-source scheduler now has a calendar.", "general", 58),
  ];
}

/** Starts a team review over the API so the Live view has something to show. */
async function send2(page: Page) {
  await page.evaluate(async (token) => {
    await fetch("http://127.0.0.1:8200/api/chat", { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${token}` }, body: JSON.stringify({ message: "EDITH, write a Mastodon post about our launch week" }) });
  }, TOKEN);
}

function sampleAnalytics() {
  const now = Date.now();
  const texts = ["Launch week recap: three things we learned shipping in public.", "Behind the scenes of our editing workflow.", "New video is up: how seven agents plan a week of posts."];
  const posts = Array.from({ length: 26 }, (_, i) => {
    const likes = Math.round(4 + 30 * Math.abs(Math.sin(i * 1.7)));
    const reposts = Math.round(likes / 4);
    const replies = Math.round(likes / 6);
    return { id: `sample${i}`, platform: i % 3 ? "bluesky" : "mastodon", kind: "post", text: texts[i % 3], url: null, campaign: "", simulated: false,
      published_at: new Date(now - i * 26 * 3600e3 - (i % 5) * 3600e3).toISOString(), engagement: { likes, reposts, replies, quotes: 0 }, score: likes + 2 * (reposts + replies) };
  });
  const totals = posts.reduce((t, p) => ({ likes: t.likes + p.engagement.likes, reposts: t.reposts + p.engagement.reposts, replies: t.replies + p.engagement.replies, quotes: 0 }), { likes: 0, reposts: 0, replies: 0, quotes: 0 });
  return { counts: { bluesky: { published: 17, scheduled: 3, draft: 4 }, mastodon: { published: 9, draft: 2, failed: 1 } }, posts, totals, measured: posts.length, errors: [], fetched_at: new Date().toISOString() };
}
