import { chromium } from "playwright";
import assert from "node:assert/strict";
import { fresh } from "./tournament.mjs";
import { presets } from "./presets.mjs";
import { readFileSync, existsSync } from "node:fs";
const types = JSON.parse(readFileSync("types.json"));
presets.forEach((ids, i) =>
  ids?.forEach((id) => {
    assert.equal(types[id][0], i);
    assert.ok(existsSync("public/pokemon/" + id + ".glb"));
  }),
);
const b = await chromium.launch({
  channel: "chrome",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({ viewport: { width: 1200, height: 800 } });
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e);
    console.log(String(e));
  });
  p.on("console", (m) => {
    if (m.type() === "error") {
      errors.push(m.text());
      console.log(m.text().slice(-600));
    }
  });
  const click = (s) => p.locator(s).click({ timeout: 15000 });
  await p.goto("http://127.0.0.1:5173/isla-brisa/");
  await p.waitForSelector("#campaign");
  await p.waitForTimeout(2100);
  await p.screenshot({ path: "/tmp/start.jpg" });
  await click("#prefs");
  assert.equal(await p.inputValue("[name=initial]"), "1000");
  await p.fill("[name=initial]", "1300");
  await click("#options button");
  await click("#lineup");
  await p.selectOption("#teamType", "13");
  assert.match(await p.innerText(".slots"), /Pikachu/);
  await p.fill("#trainer2", "Luna");
  await p.screenshot({ path: "/tmp/types.jpg" });
  await click("#save");
  await p.waitForSelector("dialog", { state: "hidden" });
  await p.reload();
  await click("#campaign");
  assert.match(await p.innerText(".panel"), /1300/);
  await click("#close");
  await click('[data-mode="2"]');
  assert.match(await p.innerText("#w small"), /ELÉCTRICO/i);
  assert.equal(await p.innerText("#b strong"), "Luna");
  console.log("Menú, equipo y Elo OK");
  const state = fresh();
  state.active = true;
  state.moves = ["e4", "e5", "Qh5", "Nc6"];
  await p.evaluate((state) => {
    localStorage.setItem("brisa-copa-v1", JSON.stringify(state));
    localStorage.setItem("isla-equipos", JSON.stringify({ wq: 25 }));
  }, state);
  await p.reload();
  await click("#campaign");
  await click("#next");
  await p.waitForSelector("dialog", { state: "hidden" });
  await click("#camera");
  await p.waitForTimeout(650);
  await p.evaluate(() => {
    for (let i = 0; i < 3; i++) document.querySelector("#speed").click();
  });
  await p.mouse.click(856, 363);
  await p.mouse.click(637, 363);
  console.log(await p.innerText("#status"));
  assert.match(await p.innerText("#status"), /Rayo/);
  await p.evaluate(() => document.querySelector("#camera").click());
  await p.mouse.move(10, 250);
  await p.waitForTimeout(2950);
  await p.screenshot({ path: "/tmp/rayo.jpg" });
  await p.waitForSelector("#checkAlert", { timeout: 45000 });
  assert.match(await p.innerText("#checkAlert"), /E8/);
  await p.screenshot({ path: "/tmp/jaque.jpg" });
  assert.equal(errors.length, 0);
} finally {
  await b.close();
}
