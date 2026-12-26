import { fresh, finish } from "./tournament.mjs";
import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1200, height: 800 } });
  p.on("pageerror", console.log);
  p.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 200));
  });
  await p.goto("http://127.0.0.1:5173/isla-brisa/");
  await p.click("#campaign");
  console.log(await p.innerText(".panel"));
  await p.screenshot({ path: "/tmp/copa.jpg" });
  await p.click("#opts");
  assert.equal(await p.inputValue("#options input"), "1000");
  await p.fill("#options input", "1200");
  await p.click("#options button");
  await p.click("#next");
  await p.waitForSelector("dialog", { state: "hidden" });
  console.log(await p.innerText("#b"));
  await p.reload();
  await p.click("#campaign");
  await p.waitForSelector("#next");
  console.log(await p.innerText("#next"));
  await p.click("#resign");
  await p.click("#sure");
  console.log(await p.innerText(".panel"));
  await p.click("#table");
  assert.equal(await p.locator(".standing").count(), 17);
  console.log("clasificación OK");
  const t = fresh();
  for (let i = 0; i < 6; i++) {
    t.active = true;
    finish(t, 1, "Jaque mate");
  }
  t.active = true;
  t.moves = ["e4", "e5", "Bc4", "Nc6", "Qh5", "Nf6"];
  await p.evaluate(
    (t) => localStorage.setItem("brisa-copa-v1", JSON.stringify(t)),
    t,
  );
  await p.reload();
  await p.click("#campaign");
  await p.click("#next");
  await p.waitForSelector("dialog", { state: "hidden" });
  await p.click("#camera");
  await p.click("#speed");
  await p.click("#speed");
  await p.waitForTimeout(600);
  await p.mouse.click(856, 363);
  await p.mouse.click(710, 217);
  console.log(await p.innerText("#status"));
  await p.waitForSelector('#finale[data-phase="replay"]');
  console.log("Repetición OK");
  await p.waitForSelector('#finale[data-phase="dance"]', { timeout: 120000 });
  await p.waitForTimeout(1200);
  await p.screenshot({ path: "/tmp/dance.jpg" });
  console.log("Baile OK");
  await p.waitForSelector(".panel", { timeout: 90000 });
  assert.match(await p.innerText(".panel"), /Isla conquistada/);
  console.log("Final OK");
  await p.click("#next");
  assert.match(await p.innerText(".panel"), /RONDA 1 DE 7/);
  console.log("Nueva copa OK");
} finally {
  await browser.close();
}
