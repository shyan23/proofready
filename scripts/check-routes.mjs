// Opens every route as a new visitor, 4 at a time, and writes public/evidence/routes.json.
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";
const url = (process.env.BASE_URL ?? "http://localhost:3000").replace(/\/$/, "");
const routes = ["/", "/app", "/app/questionnaire", "/features", "/demo-user", "/demo-admin", "/admin", "/data", "/security", "/architecture", "/audit", "/documentation", "/presentation", "/pitchdeck", "/launch", "/prompt"];
const browser = await chromium.launch({ args: process.env.EDGE_IP ? [`--host-resolver-rules=MAP ${new URL(process.env.BASE_URL).hostname} ${process.env.EDGE_IP}`] : [] });
async function check(route) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } }), problems = []; let status = 0;
  try {
    const page = await ctx.newPage();
    page.on("console", (m) => { if (m.type() === "error") problems.push(`console: ${m.text().slice(0, 140)}`); });
    page.on("pageerror", (e) => problems.push(`page error: ${e.message.slice(0, 140)}`));
    const res = await page.goto(url + route, { waitUntil: "load", timeout: 20000 });
    status = res?.status() ?? 0; if (status !== 200) problems.push(`status ${status}`);
    if (new URL(page.url()).pathname !== route) problems.push(`redirected to ${page.url()}`);
    await page.waitForTimeout(1000);
    const seen = await page.evaluate(() => ({ h1: document.querySelectorAll("h1").length, text: document.querySelector("main")?.innerText ?? "", noAlt: document.querySelectorAll("img:not([alt])").length, login: !!document.querySelector("input[type=password]") }));
    if (seen.h1 !== 1) problems.push(`${seen.h1} h1 elements`);
    if (seen.text.trim().length < 300) problems.push(`only ${seen.text.trim().length} characters of text`);
    if (seen.noAlt) problems.push(`${seen.noAlt} images without alt text`);
    if (seen.login) problems.push("login wall");
    const banned = seen.text.match(/lorem|\bTODO\b|coming soon/i); if (banned && route !== "/prompt") problems.push(`contains "${banned[0]}"`);
    await page.setViewportSize({ width: 360, height: 740 });
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (over > 0) problems.push(`${over}px too wide at 360 px`);
  } catch (e) { problems.push(String(e.message).split("\n")[0].slice(0, 160)); } finally { await ctx.close(); }
  const ok = "Heading, text, images, console and 360 px width checked" + (route === "/prompt" ? "; banned-word check skipped because this page quotes the brief" : "");
  return { route, status, pass: !problems.length, detail: problems.length ? problems.join("; ") : ok };
}
const at = new Date().toISOString(), results = Array(routes.length); let next = 0;
await Promise.all(Array.from({ length: 4 }, async () => { while (next < routes.length) { const i = next++; results[i] = await check(routes[i]); } }));
await browser.close();
let commit = null; try { commit = execFileSync("git", ["rev-parse", "--short", "HEAD"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim(); } catch {}
writeFileSync("public/evidence/routes.json", JSON.stringify({ at, commit, url, results }, null, 2) + "\n");
for (const r of results) console.log(r.pass ? "PASS" : "FAIL", r.status, r.route, r.pass ? "" : r.detail);
process.exitCode = results.every((r) => r.pass) ? 0 : 1;
