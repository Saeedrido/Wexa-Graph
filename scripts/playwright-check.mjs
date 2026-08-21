// Standalone Playwright UI verification for wexa-graph.
// Run on WINDOWS (needs the Windows-native Next dev server + Chromium):
//   npm i -D playwright && npx playwright install chromium
//   node scripts/playwright-check.mjs
import { chromium } from "playwright";

const BASE = process.env.BASE_URL || "http://localhost:3000";
const NAV_LABELS = [
  "Dashboard", "Developers", "Projects", "Skills",
  "Recommend", "Matching", "Graph",
];

const results = [];
let failures = 0;
function record(name, ok, detail) {
  detail = detail || "";
  if (!ok) failures++;
  results.push({ name: name, ok: ok, detail: detail });
  console.log((ok ? "PASS" : "FAIL") + "  " + name + (detail ? "  -- " + detail : ""));
}

async function getJson(path) {
  const r = await fetch(BASE + path);
  if (!r.ok) throw new Error(path + " -> " + r.status);
  return r.json();
}

async function checkPage(page, path, opts) {
  const expectContent = opts && opts.expectContent;
  const errors = [];
  const failed = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
  page.on("requestfailed", (r) => failed.push(r.url()));
  page.on("response", (r) => { if (r.status() >= 500) failed.push(r.status() + " " + r.url()); });

  await page.goto(BASE + path, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForTimeout(1500);

  const navCount = await page.locator("nav").count();
  record(path + " :: single nav", navCount === 1, "nav count=" + navCount);

  const linkTexts = await page.locator("nav a").allInnerTexts();
  const missing = NAV_LABELS.filter((l) => !linkTexts.includes(l));
  record(path + " :: nav links", missing.length === 0, missing.length ? "missing " + missing : "all 7 present");

  record(path + " :: no console errors", errors.length === 0, errors.slice(0, 3).join(" | "));
  record(path + " :: no failed requests", failed.length === 0, failed.slice(0, 3).join(" | "));

  if (expectContent) {
    const ok = await page.locator(expectContent).count();
    record(path + " :: content rendered", ok > 0, 'selector "' + expectContent + '" count=' + ok);
  }

  page.removeAllListeners();
  return { errors: errors, failed: failed };
}

// END_CHUNK_A

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();

  await checkPage(page, "/", { expectContent: "text=Developer Skill" });
  await checkPage(page, "/developers", { expectContent: "text=Developer Explorer" });
  await checkPage(page, "/projects", { expectContent: "text=Project Explorer" });
  await checkPage(page, "/skills", { expectContent: "text=Skill Explorer" });
  await checkPage(page, "/recommend", { expectContent: "text=Recommend Projects" });
  await checkPage(page, "/matching", { expectContent: "text=Match Developers" });
  await checkPage(page, "/graph", { expectContent: "text=Graph Relationship" });

  await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1500);
  let badge = "";
  try { await page.waitForSelector("text=/Database (connected|unavailable)/", { timeout: 20000 }); } catch (e) {}
  badge = await page.locator("text=/Database (connected|unavailable)/").first().innerText().catch(() => "");
  record("dashboard :: db status badge", /connected|unavailable/.test(badge), 'badge="' + badge + '"');

  try {
    const devs = await getJson("/api/developers");
    const id = devs.data[0].id;
    await page.goto(BASE + "/developers/" + id, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1500);
    await page.waitForSelector("text=Projects worked on", { timeout: 20000 }).catch(() => {});
    const navNow = await page.locator("nav").count();
    record("flow :: developer detail single nav", navNow === 1, "nav=" + navNow);
    record("flow :: developer detail content",
      (await page.locator("text=Skills").count()) > 0 &&
      (await page.locator("text=Projects worked on").count()) > 0);
  } catch (e) { record("flow :: developer detail", false, String(e)); }

  try {
    const projs = await getJson("/api/projects");
    const id = projs.data[0].id;
    await page.goto(BASE + "/projects/" + id, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1500);
    await page.waitForSelector("text=Required skills", { timeout: 20000 }).catch(() => {});
    const navNow = await page.locator("nav").count();
    record("flow :: project detail single nav", navNow === 1, "nav=" + navNow);
    record("flow :: project detail content",
      (await page.locator("text=Required skills").count()) > 0 &&
      (await page.locator("text=Team").count()) > 0);
  } catch (e) { record("flow :: project detail", false, String(e)); }

  try {
    const skills = await getJson("/api/skills");
    const id = skills.data[0].id;
    await page.goto(BASE + "/skills/" + id, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1500);
    await page.waitForSelector("text=Related skills", { timeout: 20000 }).catch(() => {});
    const navNow = await page.locator("nav").count();
    record("flow :: skill detail single nav", navNow === 1, "nav=" + navNow);
    record("flow :: skill detail content",
      (await page.locator("text=Related skills").count()) > 0);
  } catch (e) { record("flow :: skill detail", false, String(e)); }

// END_CHUNK_B

  try {
    const devs = await getJson("/api/developers");
    const id = devs.data[0].id;
    await page.goto(BASE + "/recommend?developerId=" + id, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(2000);
    await page.waitForSelector("a[href^='/projects/']", { timeout: 20000 }).catch(() => {});
    const navNow = await page.locator("nav").count();
    record("flow :: recommend single nav", navNow === 1, "nav=" + navNow);
    const recCount = await page.locator("a[href^='/projects/']").count();
    record("flow :: recommend results", recCount > 0, "project links=" + recCount);
  } catch (e) { record("flow :: recommend", false, String(e)); }

  try {
    const projs = await getJson("/api/projects");
    const id = projs.data[0].id;
    await page.goto(BASE + "/matching?projectId=" + id, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(2000);
    await page.waitForSelector("text=/\\d+% match/", { timeout: 20000 }).catch(() => {});
    const navNow = await page.locator("nav").count();
    record("flow :: matching single nav", navNow === 1, "nav=" + navNow);
    const matchCount = await page.locator("text=/\\d+% match/").count();
    record("flow :: matching results", matchCount > 0, "matches=" + matchCount);
  } catch (e) { record("flow :: matching", false, String(e)); }

  try {
    await page.goto(BASE + "/graph", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1000);
    await page.locator("button:has-text('Developer')").click();
    await page.locator("input[type=search]").fill("Ada");
    await page.waitForTimeout(800);
    await page.locator("button:has-text('Ada')").first().click();
    await page.waitForTimeout(1500);
    await page.waitForSelector("svg", { timeout: 20000 }).catch(() => {});
    const svg = await page.locator("svg").count();
    const navNow = await page.locator("nav").count();
    record("flow :: graph single nav", navNow === 1, "nav=" + navNow);
    record("flow :: graph svg rendered", svg > 0, "svg count=" + svg);
  } catch (e) { record("flow :: graph", false, String(e)); }

  try {
    await page.goto(BASE + "/developers", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1200);
    await page.waitForSelector("a[href^='/developers/']", { timeout: 20000 }).catch(() => {});
    const before = await page.locator("a[href^='/developers/']").count();
    await page.locator("input[type=search]").fill("Ada");
    await page.waitForTimeout(1200);
    const after = await page.locator("a[href^='/developers/']").count();
    record("flow :: developer search filters", after <= before, "before=" + before + " after=" + after);
  } catch (e) { record("flow :: search", false, String(e)); }

  try {
    await page.goto(BASE + "/developers", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1000);
    await page.locator("input[type=search]").fill("zzzzznobody");
    await page.waitForTimeout(1200);
    await page.waitForSelector("text=/No developers match/", { timeout: 20000 }).catch(() => {});
    const empty = await page.locator("text=/No developers match/").count();
    record("flow :: empty state shows", empty > 0, "empty markers=" + empty);
  } catch (e) { record("flow :: empty state", false, String(e)); }

  try {
    for (const vp of [{ width: 375, height: 667, name: "mobile" }, { width: 1280, height: 800, name: "desktop" }]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
      await page.waitForTimeout(1200);
      const navNow = await page.locator("nav").count();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      record("viewport " + vp.name + " :: single nav", navNow === 1, "nav=" + navNow);
      record("viewport " + vp.name + " :: no horizontal overflow", overflow <= 2, "overflowPx=" + overflow);
    }
  } catch (e) { record("viewport check", false, String(e)); }

  try {
    const paths = ["/api/health", "/api/stats", "/api/developers", "/api/projects", "/api/skills"];
    let leak = "";
    for (const p of paths) {
      const txt = await (await fetch(BASE + p)).text();
      if (/bolt\+s:\/\/|COGNODB_PASSWORD|cognodb/.test(txt)) { leak = p; break; }
    }
    record("security :: no creds in API responses", leak === "", leak ? "leak in " + leak : "clean");
  } catch (e) { record("security :: API scan", false, String(e)); }

  await browser.close();

  console.log("\n================ SUMMARY ================");
  console.log("Total: " + results.length + "  Passed: " + (results.length - failures) + "  Failed: " + failures);
  process.exit(failures > 0 ? 1 : 0);
})().catch((e) => { console.error("FATAL", e); process.exit(2); });

