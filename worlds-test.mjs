import { chromium } from "playwright";
import { fresh, finish } from "./tournament.mjs";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1080, height: 720 } });
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e);
    console.log(String(e));
  });
  p.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 320));
  });
  const go = (sel) => p.locator(sel).click({ timeout: 20000 });
  await p.goto("http://127.0.0.1:5173/isla-brisa/");
  await go("#campaign");
  await go("#worlds");
  assert.equal(await p.locator(".realm:disabled").count(), 2);
  for (let w = 0; w < 3; w++) {
    const t = fresh(1000, w);
    for (let i = 0; i < 6; i++) {
      t.active = true;
      finish(t, 1, "Mate");
    }
    t.active = true;
    t.moves = ["e4", "e5", "Bc4", "Nc6", "Qh5", "Nf6", "Qxf7#"];
    await p.evaluate((state) => {
      const key = "brisa-copa-v1";
      state.hall = JSON.parse(localStorage.getItem(key) || "{}").hall || [];
      localStorage.setItem(key, JSON.stringify(state));
    }, t);
    await p.reload();
    await go("#campaign");
    await go("#next");
    await p
      .waitForSelector(".coronation", { timeout: 15000 })
      .catch(async (e) => {
        console.log((await p.innerText("body")).slice(-700));
        throw e;
      });
    console.log("cinema", w);
    if (!w) {
      for (let j = 0; j < 3; j++) {
        await p.waitForTimeout(j ? 5100 : 1900);
        await p.screenshot({ path: "/tmp/premio" + j + ".jpg" });
      }
    } else await go(".coronation button");
    await p.waitForSelector(".panel");
    console.log(await p.innerText(".panel"));
    await go("#hall");
    assert.equal(await p.locator(".record").count(), w + 1);
    if (w === 2) await p.screenshot({ path: "/tmp/honores.jpg" });
    await go("#back");
    if (w !== 2) {
      await go("#next");
      await p.reload();
      await go("#campaign");
      await p.waitForSelector(".panel");
      console.log(await p.innerText(".maplabel"));
      await p.screenshot({ path: "/tmp/mapa" + w + ".jpg" });
      await go("#worlds");
      assert.equal(await p.locator(".realm:disabled").count(), 1 - w);
      await go("#back");
      await go("#next");
      await p.waitForSelector("dialog", { state: "hidden" });
      console.log("rival", await p.innerText("#b"));
    }
  }
  assert.equal(errors.length, 0);
} finally {
  await browser.close();
}
