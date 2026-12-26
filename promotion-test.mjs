import { chromium } from "playwright";
import { fresh } from "./tournament.mjs";
import { Chess } from "chess.js";
import assert from "node:assert/strict";
const url = process.argv[2] || "http://127.0.0.1:5173/isla-brisa/";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1200, height: 800 } });
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(String(e));
    console.log(String(e));
  });
  p.on("console", (m) => {
    if (m.type() === "error") {
      errors.push(m.text());
      console.log(m.text().slice(-300));
    }
  });
  await p.goto(url);
  const icon = await p.locator('link[rel="icon"]').evaluate((e) => e.href);
  assert.ok(icon.endsWith("/isla-brisa/favicon.svg"));
  assert.ok(
    await p.evaluate(async (url) => {
      const img = new Image();
      img.src = url;
      await img.decode();
      return img.naturalWidth > 0;
    }, icon),
  );
  console.log("Favicon OK", icon);
  for (const [moves, piece, square, x] of [
    [["a4", "h5", "a5", "h4", "a6", "h3", "axb7", "hxg2"], "Dama", "a8", 344],
    [["a4", "Nc6", "a5", "d6", "a6", "h6", "axb7", "h5"], "Caballo", "b8", 417],
  ]) {
    const chess = new Chess();
    for (const m of moves) chess.move(m);
    assert.ok(
      chess
        .moves({ verbose: true })
        .some((m) => m.from === "b7" && m.to === square && m.promotion),
    );
    const state = { ...fresh(), active: true, moves };
    await p.evaluate((state) => {
      localStorage.setItem("brisa-copa-v1", JSON.stringify(state));
      localStorage.setItem("brisa-graficos", "0");
    }, state);
    await p.reload();
    await p.click("#campaign");
    await p.click("#next");
    await p.waitForSelector("dialog", { state: "hidden" });
    await p.click("#camera");
    await p.click("#speed");
    await p.waitForTimeout(500);
    await p.mouse.click(417, 217);
    await p.mouse.click(x, 144);
    await p.getByRole("button", { name: new RegExp(piece + " ·") }).click();
    if (piece === "Dama")
      await p.evaluate(() => document.querySelector("#camera").click());
    await p.waitForFunction(
      () =>
        document.querySelector("#status").textContent.startsWith("Coronación"),
      null,
      { timeout: 45000 },
    );
    console.log(await p.innerText("#status"));
    assert.match(await p.innerText("#status"), new RegExp(piece));
    await p.evaluate(async () => {
      let prev = performance.now(),
        elapsed = 0;
      while (elapsed < 1.6) {
        const now = await new Promise(requestAnimationFrame);
        elapsed += 0.002 * Math.min(120, now - prev);
        prev = now;
      }
      document.querySelector("#play").click();
    });
    await p.screenshot({ path: "/tmp/promo-" + piece + ".jpg" });
    await p.evaluate(() => document.querySelector("#play").click());
    await p.waitForFunction(
      () =>
        !document.querySelector("#status").textContent.includes("Coronación") &&
        !document.querySelector("#status").textContent.includes("pausa"),
    );
    console.log(await p.innerText("#status"));
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
