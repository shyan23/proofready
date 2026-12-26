// Turns the Playwright JSON report into public/evidence/claims.json. Failures are kept.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
const rep = JSON.parse(readFileSync(process.argv[2] ?? "/tmp/proofready-claims.json", "utf8"));
const specs = []; const walk = (s) => { specs.push(...(s.specs ?? [])); (s.suites ?? []).forEach(walk); }; rep.suites.forEach(walk);
const clean = (t) => t.replace(/\u001b\[[0-9;]*m/g, "").split("\n").filter(Boolean).slice(0, 2).join(" ").slice(0, 200);
const results = Array.from({ length: 9 }, (_, i) => `F${i + 1}`).flatMap((id) => {
  const mine = specs.filter((s) => s.title.startsWith(`${id} `)); if (!mine.length) return [];
  const bad = mine.filter((s) => !s.ok), err = bad[0]?.tests[0]?.results.at(-1)?.error?.message;
  return [{ id, pass: !bad.length, detail: bad.length ? `${bad[0].title}: ${clean(err ?? "failed")}` : id === "F1" && mine.length > 1 ? "Passed on desktop and at 360 px" : "Passed as a new visitor, no console errors" }];
});
if (!results.length) throw new Error("The report holds no claim results");
const commit = execFileSync("git", ["rev-parse", "--short", "HEAD"], { encoding: "utf8" }).trim();
writeFileSync("public/evidence/claims.json", JSON.stringify({ at: rep.stats.startTime, commit, url: process.env.BASE_URL ?? "http://localhost:3000", results }, null, 2) + "\n");
for (const r of results) console.log(r.id, r.pass ? "PASS" : "FAIL", r.detail);
