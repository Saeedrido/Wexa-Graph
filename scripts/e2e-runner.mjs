// e2e-runner.mjs — runs the Next dev server, waits for it, runs the
// Playwright checks, then kills the server. All inside ONE Windows Node
// process so no shell backgrounding is required.
import { spawn } from "node:child_process";
import http from "node:http";
import fs from "node:fs";

const cwd = "C:\\Users\\Prof. Timehin\\Desktop\\wexa-graph";
const BASE = "http://localhost:3000";
const devLog = fs.openSync("dev.log", "w");

function waitForServer(timeoutMs) {
  return new Promise((resolve, reject) => {
    const start = Date.now();
    const tryOnce = () => {
      const req = http.get(BASE, (res) => { res.destroy(); resolve(true); });
      req.on("error", () => {
        if (Date.now() - start > timeoutMs) reject(new Error("server did not start in time"));
        else setTimeout(tryOnce, 1500);
      });
    };
    tryOnce();
  });
}

function killTree(pid) {
  spawn("cmd.exe", ["/c", `taskkill /pid ${pid} /t /f`], { cwd, windowsHide: true, stdio: "ignore" });
}

const dev = spawn("cmd.exe", ["/c", "npm run dev"], {
  cwd, windowsHide: true, stdio: ["ignore", devLog, devLog],
});

let testCode = -1;
try {
  await waitForServer(150000);
  console.log("SERVER READY");
  const test = spawn("node", ["scripts/playwright-check.mjs"], {
    cwd, windowsHide: true, stdio: "inherit",
  });
  testCode = await new Promise((r) => test.on("exit", r));
  console.log("TEST EXIT CODE:", testCode);
} catch (e) {
  console.log("RUNNER ERROR:", e.message);
} finally {
  try { killTree(dev.pid); } catch {}
  // backup: kill anything still on :3000
  spawn("cmd.exe", ["/c", "for /f \"tokens=5\" %a in ('netstat -ano ^| findstr :3000 ^| findstr LISTENING') do taskkill /pid %a /f"], { cwd, windowsHide: true, stdio: "ignore" });
  setTimeout(() => process.exit(testCode === 0 ? 0 : 1), 2000);
}
