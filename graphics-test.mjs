import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 720, height: 480 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(String(e)));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(-400));
  });
  const click = (s) => p.locator(s).click({ timeout: 25000 });
  const width = () => p.locator("body>canvas").evaluate((c) => c.width);
  await p.goto("http://127.0.0.1:5173/isla-brisa/");
  await click("#prefs");
  const field = "[name=graphics]";
  assert.equal(await p.inputValue(field), "auto");
  await p.selectOption(field, "0");
  await click("#options button");
  const low = await width();
  await p.reload();
  await click("#prefs");
  assert.equal(await p.inputValue(field), "0");
  await click("#close");
  await click('[data-mode="2"]');
  assert.equal(await width(), low);
  const status = await p.innerText("#status");
  for (const value of ["1", "2", "auto"]) {
    await click("#settings");
    await p.selectOption(field, value);
    await click("#options button");
    await p.waitForTimeout(500);
    assert.equal(await p.innerText("#status"), status);
    const w = await width();
    console.log({ value, w });
    if (value === "1") assert.equal(w, 720);
    if (value === "2") assert.ok(w > 720);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
