import { test as base, expect, type Page } from "@playwright/test";
/** Each test gets a new browser context, so it is a new visitor. Any console error fails it. */
const test = base.extend<{ page: Page }>({
  page: async ({ page }, provide) => {
    const errors: string[] = [];
    page.on("console", (m) => { if (m.type() === "error") errors.push(`${m.text()} ${m.location().url}`); });
    page.on("pageerror", (e) => errors.push(e.message));
    await provide(page);
    expect(errors, "console errors").toEqual([]);
  },
});
const button = (p: Page, name: string) => p.getByRole("button", { name, exact: true }).first();
const COUNTS = /\d+\s*(of|\/)\s*\d+/;
async function readiness(page: Page) {
  await page.goto("/app");
  await button(page, "Load sample company").click();
  await expect(button(page, "Load sample company")).toBeEnabled();
  for (const [id, pct, pass, total] of [["SOC2", "72.5%", 15, 20], ["HIPAA", "76.0%", 8, 11], ["INS", "53.8%", 4, 6]] as const) {
    const box = page.getByTestId(`readiness-${id}`);
    await expect(box).toContainText(pct);
    await expect(box).toContainText(COUNTS);
    await expect(box).toContainText(new RegExp(`\\b${pass}\\b[\\s\\S]*\\b${total}\\b`));
  }
}
test("F1 Readiness per framework", async ({ page }) => { await readiness(page); });
test("F1 at 360 px", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await readiness(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});
test("F2 Evidence to controls", async ({ page }) => {
  await page.goto("/app");
  await button(page, "Load sample evidence").click();
  await button(page, "Map").click();
  const rows = page.getByTestId("map-result");
  await expect(rows).toHaveCount(6);
  for (const [control, expiry] of [["CC6.1", "1 Sep 2027"], ["CC6.2", "13 Nov 2026"], ["CC7.5", "16 Nov 2026"], ["CC6.6", "20 Nov 2027"], ["CC6.7", "12 Jun 2027"]])
    await expect(rows.filter({ hasText: control }).filter({ hasText: expiry })).not.toHaveCount(0);
  const undated = rows.filter({ hasText: "Vendor register" });
  await expect(undated).toContainText("CC9.2"); await expect(undated).toContainText("R12"); await expect(undated).toContainText(/rejected/i);
  await expect(page.locator("body")).not.toContainText("FAKE-demo-Secret");
});
test("F3 Ranked gaps with the math", async ({ page }) => {
  await page.goto("/app");
  await expect(page.getByTestId("gap-row").first()).toContainText("Admin MFA");
  await button(page, "Show the math for Admin MFA: 18").click();
  const math = page.getByTestId("gap-math");
  for (const t of ["3 × 3 × 2.0 = 18", "R3", "MFA enforced for all users", "3 admins without MFA"]) await expect(math).toContainText(t);
});
test("F4 Fix and watch it move", async ({ page }) => {
  await page.goto("/app");
  await expect(page.getByTestId("readiness-SOC2")).toContainText("72.5%");
  await expect(page.getByTestId("gap-row").first()).toContainText("Admin MFA");
  await button(page, "Mark Admin MFA as Fixed").click();
  await expect(page.getByTestId("readiness-SOC2")).toContainText("80.0%");
  await expect(page.getByTestId("gap-row").first()).toContainText("Backup restore test");
});
test("F5 Honest questionnaire answers", async ({ page }) => {
  await page.goto("/app/questionnaire");
  await button(page, "Draft answers").click();
  const rows = page.getByTestId("answer-row");
  await expect(rows).toHaveCount(12, { timeout: 60_000 });
  await expect(rows.filter({ hasText: /pending|waiting/i })).toHaveCount(12, { timeout: 60_000 });
  const want: [string, string, string | null][] = [
    ["multi-factor", "No", null], ["encrypted at rest", "Yes", "E08"], ["review user access", "Partial", "E11"], ["restoring from backup", "No", null],
    ["incident response plan", "Yes", "E09"], ["HIPAA risk analysis", "Yes", "E12"], ["hold BAAs", "Partial", "E17"], ["scan for vulnerabilities", "Yes", "E13"],
    ["security training", "No", null], ["monitor systems", "Yes", "E10"], ["software changes", "Yes", "E14"], ["professional liability", "Needs human answer", null]];
  for (const [q, value, id] of want) {
    const row = rows.filter({ hasText: q });
    await expect(row.getByText(value, { exact: true }).first()).toBeVisible();
    if (id) await expect(row).toContainText(id);
  }
});
test("F6 Human approval", async ({ page }) => {
  await page.goto("/demo-admin");
  const item = page.getByTestId("approval-item").first();
  await expect(item.getByTestId("approval-status")).toHaveText("pending");
  const send = item.getByRole("button", { name: "Send to the hospital" });
  await expect(send).toBeDisabled();
  const early = await page.request.post("/api/action", { data: { role: "owner", action: { type: "send_answer", questionId: "Q3" } } });
  expect((await early.json()).ok, "the server refuses to send before approval").toBe(false);
  await item.getByRole("button", { name: /^Review/ }).click();
  await expect(item.getByRole("button", { name: "Approve" })).toBeDisabled();
  await item.getByLabel("Reason").selectOption({ index: 1 });
  await item.getByRole("button", { name: "Approve" }).click();
  await expect(item.getByTestId("approval-status")).toHaveText("approved");
  await expect(send).toBeEnabled();
  await page.goto("/demo-user");
  await expect(page.getByTestId("approval-status").first()).toContainText(/approved/i);
});
test("F7 Learning from a correction", async ({ page }) => {
  await page.goto("/demo-admin");
  const similar = page.getByTestId("similar-result");
  await button(page, "Run similar case").click();
  await expect(similar.getByText("Pass", { exact: true })).toBeVisible();
  await button(page, "Override").click();
  await expect(similar).toHaveCount(0);
  await button(page, "Run similar case").click();
  await expect(similar.getByText("Fail", { exact: true })).toBeVisible();
  await expect(similar).toContainText(/your correction/i); await expect(similar).toContainText("does not accept SMS codes");
});
test("F8 Answer with its source", async ({ page }) => {
  await page.goto("/app");
  await page.getByRole("button", { name: "Can one admin skip MFA?" }).click();
  const answer = page.getByTestId("ask-answer");
  await expect(answer).toContainText("R3");
  await answer.getByRole("button", { name: /Open rule R3/ }).first().click();
  await expect(page.locator("dialog[open]")).toContainText("One admin without MFA fails it");
  await page.getByRole("button", { name: "Close rule" }).click();
  await page.getByRole("button", { name: "What is the best pizza in Austin?" }).click();
  await expect(answer).toContainText("I don't know, ask a person");
});
test("F9 Tamper check", async ({ page }) => {
  await page.goto("/audit");
  await button(page, "Verify chain").click();
  await expect(page.getByTestId("chain-result")).toContainText("Chain valid");
  await button(page, "Simulate tampering").click();
  await expect(page.getByTestId("chain-result")).not.toContainText("Chain valid");
  const row = page.getByTestId("tampered-row");
  await expect(row).toHaveCount(1); await expect(row).toContainText("Was:"); await expect(row).toContainText("Now:");
});
