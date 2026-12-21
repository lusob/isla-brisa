import assert from "node:assert/strict";
import { chromium } from "playwright";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const p = await browser.newPage({ viewport: { width: 1200, height: 800 } });
p.on("pageerror", console.log);
p.on("console", (m) => console.log(m.text().slice(0, 200)));
await p.goto("http://127.0.0.1:5173/");
await p.click("#teams");
await p.click("[data-role=q]");
await p.fill(".picker input", "Pikachu");
await p.click('[data-id="25"]');
await p.waitForTimeout(1400);
await p.screenshot({ path: "/tmp/teams.jpg" });
await p.click("[data-side=b]");
await p.click("[data-role=k]");
await p.fill(".picker input", "Mewtwo");
await p.click('[data-id="150"]');
await p.click("#save");
await p.waitForSelector("dialog", { state: "hidden" });
await p.reload();
await p.click("#teams");
assert.match(await p.innerText("[data-role=q]"), /Pikachu/);
await p.click("[data-side=b]");
assert.match(await p.innerText("[data-role=k]"), /Mewtwo/);
console.log("Equipos OK");
await browser.close();
