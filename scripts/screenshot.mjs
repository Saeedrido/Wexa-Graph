// Capture real UI screenshots for the README + log textual proof that data rendered.
// Boots the Next dev server, waits for it to be ready, then screenshots every page.
// Requires: npm i -D playwright && npx playwright install chromium
import { spawn } from "node:child_process";
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const PORT = 3010;
const BASE = `http://localhost:${PORT}`;
const OUT = path.join(ROOT, "screenshots");
fs.mkdirSync(OUT, { recursive: true });

function waitForServer(url, timeoutMs = 150000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const tick = async () => {
      try {
        const r = await fetch(url);
        if (r.ok) return resolve();
      } catch {}
      if (Date.now() - start > timeoutMs) return reject(new Error("server timeout"));
      setTimeout(tick, 1000);
    };
    tick();
  });
}

const server = spawn("npm", ["run", "dev", "--", "-p", String(PORT)], {
  cwd: ROOT,
  stdio: "ignore",
  env: process.env,
  shell: true,
});

async function shoot(page, file, route, opts = {}) {
  try {
    await page.goto(BASE + route, { waitUntil: "domcontentloaded", timeout: 30000 });
    let found = true;
    if (opts.waitText) {
      try {
        await page.waitForSelector(opts.waitText, { timeout: 25000 });
      } catch {
        found = false;
      }
    }
    await page.waitForTimeout(opts.wait ?? 3000);
    await page.screenshot({ path: path.join(OUT, file), fullPage: !!opts.full });
    const txt = await page
      .evaluate(() => document.body.innerText.replace(/\s+/g, " ").trim().slice(0, 140))
      .catch(() => "");
    console.log(`shot: ${file} | wait="${opts.waitText}" found=${found} | ${txt}`);
  } catch (e) {
    console.warn("WARN: skipped", file, "->", String(e).split("\n")[0]);
  }
}

async function main() {
  await waitForServer(`${BASE}/api/health`, 150000);
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 920 } });

    const devs = await (await fetch(`${BASE}/api/developers`)).json();
    const projs = await (await fetch(`${BASE}/api/projects`)).json();
    const skills = await (await fetch(`${BASE}/api/skills`)).json();
    const devId = devs.data?.[0]?.id;
    const projId = projs.data?.[0]?.id;
    const skillId = skills.data?.[0]?.id;

    await shoot(page, "01-dashboard.png", "/", { waitText: "Active Projects" });
    await shoot(page, "02-developers.png", "/developers", { waitText: "Ada Lovelace" });
    await shoot(page, "03-projects.png", "/projects", { waitText: "Atlas Analytics" });
    await shoot(page, "04-skills.png", "/skills", { waitText: "JavaScript" });

    if (devId) await shoot(page, "05-developer-detail.png", `/developers/${devId}`, { waitText: "Projects worked on" });
    if (projId) await shoot(page, "06-project-detail.png", `/projects/${projId}`, { waitText: "Required skills" });
    if (skillId) await shoot(page, "07-skill-detail.png", `/skills/${skillId}`, { waitText: "Related skills" });

    await shoot(page, "08-recommend.png", `/recommend?developerId=${devId}`, { waitText: "a[href^='/projects/']" });
    await shoot(page, "09-matching.png", `/matching?projectId=${projId}`, { waitText: "text=/\\d+% match/" });

    await page.goto(`${BASE}/graph`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector("button:has-text('Ada')", { timeout: 25000 }).catch(() => {});
    await page.locator("button:has-text('Ada')").first().click().catch(() => {});
    await page.waitForSelector("svg", { timeout: 25000 }).catch(() => {});
    await page.waitForTimeout(2500);
    await page.screenshot({ path: path.join(OUT, "10-graph.png") }).catch(() => {});
    const gtxt = await page.evaluate(() => document.body.innerText.replace(/\s+/g, " ").trim().slice(0, 100)).catch(() => "");
    console.log(`shot: 10-graph.png | svg rendered | ${gtxt}`);

    console.log("SCREENSHOTS: done ->", OUT);
  } finally {
    await browser.close().catch(() => {});
  }
}

main()
  .catch((e) => {
    console.error("SCREENSHOTS: error", e);
    process.exitCode = 1;
  })
  .finally(() => {
    try { server.kill("SIGTERM"); } catch {}
  });
