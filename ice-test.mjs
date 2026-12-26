import { chromium } from "playwright";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const p = await browser.newPage({ viewport: { width: 1200, height: 800 } });
p.on("pageerror", console.log);
p.on("console", (m) => {
  if (m.type() === "error") console.log(m.text());
});
await p.goto("http://127.0.0.1:5173/isla-brisa/");
await p.click('[data-mode="2"]');
await p.waitForSelector("#teams svg");
const press = (sel) => p.locator(sel).dispatchEvent("click");
await press("#camera");
await p.click("#sound");
await p.screenshot({ path: "/tmp/topice.jpg" });
for (const [x, y] of [
  [637, 583],
  [637, 437],
  [563, 217],
  [563, 363],
  [344, 583],
  [344, 510],
  [563, 363],
  [637, 437],
]) {
  await p.mouse.click(x, y);
  const msg = await p.innerText("#status");
  console.log(msg);
  if (msg.includes("→"))
    await p.waitForFunction(() =>
      document.querySelector("#status").textContent.includes("Turno"),
    );
}
await press("#camera");
await p.waitForTimeout(1700);
await p.screenshot({ path: "/tmp/ice1.jpg" });
await p.screenshot({ path: "/tmp/ice2.jpg" });
await p.waitForFunction(() =>
  document.querySelector("#status").textContent.includes("Turno 3 · Kael"),
);
console.log("captura OK");
await browser.close();
