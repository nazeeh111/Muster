// Optional contributor check. Only test tooling needs playwright-core and axe-core.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { chromium } = require("playwright-core");
const axe = require("axe-core");

async function exercise(browser, width) {
  const page = await browser.newPage({
    viewport: { width, height: 900 },
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(10_000);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const first = await page.goto("http://127.0.0.1:8000/");
  assert.equal(first.status(), 200);
  assert.equal(await first.text(), fs.readFileSync("index.html", "utf8"));
  await page.getByText("4/5 filled · 1 reference change", { exact: true }).waitFor();
  const compare = page.getByRole("button", { name: "Compare 3 options" });
  const choice = page.getByLabel("What if you made this change?");
  const save = page.getByRole("button", { name: "Save confirmed change" });
  const project = () => page.locator("#project-json").inputValue();
  const start = await project();
  await page.evaluate(axe.source);
  async function inspect(state) {
    await page.screenshot({ path: `work/screens/${width}-${state}.png` });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    const violations = await page.evaluate(async () => {
      const result = await window.axe.run({ runOnly: {
        type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
      } });
      return result.violations.map((v) => [v.id, v.nodes.map((node) => node.target)]);
    });
    assert.deepEqual(violations, []);
  }
  await inspect("rota");
  await compare.press("Enter");
  await choice.waitFor();
  assert.equal(await choice.evaluate((node) => node === document.activeElement), true);
  await choice.press("End");
  await page.getByText("5/5 filled · 0 reference changes", { exact: true }).waitFor();
  await inspect("preview");
  assert.equal(await project(), start);
  await choice.press("Escape");
  await choice.waitFor({ state: "hidden" });
  assert.equal(await compare.evaluate((node) => node === document.activeElement), true);
  await compare.press("Enter");
  await choice.selectOption({ label: "Cy · add Saturday · morning" });
  await page.getByText("5/5 filled · 0 reference changes", { exact: true }).waitFor();
  await save.press("Enter");
  await page.getByText("Saved in this browser", { exact: true }).waitFor();
  assert.equal(await page.locator("#result-status").textContent(), "5/5 filled · 0 reference changes");
  const confirmed = JSON.parse(await project());
  assert.deepEqual(confirmed.people.find((p) => p.id === "cy").availability, ["sun", "sat"]);
  assert.equal(confirmed.positions.find((p) => p.id === "welcome").lockedPersonId, "bob");
  await page.getByRole("button", { name: "Undo", exact: true }).press("Enter");
  assert.equal(await project(), start);
  await page.getByRole("button", { name: "Calculate repair" }).press("Enter");
  await compare.waitFor();
  assert.deepEqual(errors, []);
  await page.close();
  console.log(`Verified ${width}px preview, consent boundary, focus and undo`);
}

(async () => {
  fs.mkdirSync("work/screens", { recursive: true });
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    for (const width of [320, 390, 768, 1440]) await exercise(browser, width);
  } finally {
    await browser.close();
  }
})().catch((error) => { console.error(error); process.exitCode = 1; });
