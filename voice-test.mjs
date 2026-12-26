import { chromium } from "playwright";
const browser = await chromium.launch({
  channel: "chrome",
  args: [
    "--no-sandbox",
    "--enable-unsafe-swiftshader",
    "--use-fake-device-for-media-stream",
    "--use-fake-ui-for-media-stream",
    "--use-file-for-fake-audio-capture=/tmp/isla-mic.wav",
  ],
});
try {
  const p = await browser.newPage({ viewport: { width: 720, height: 480 } });
  p.on("pageerror", console.log);
  p.on("console", (m) => {
    if (!m.text().includes("GL Driver")) console.log(m.text().slice(0, 200));
  });
  await p.goto("http://127.0.0.1:5173/isla-brisa/");
await p.click('[data-mode="2"]');
  await p.waitForSelector("#teams svg");
  await p.click("#music");
  await p.click("#voice");
  await p.getByText("Nueva partida para dos").click();
  for (let i = 0; i < 16; i++) {
    await p.waitForTimeout(1400);
    const line = await p.innerText("#listening");
    console.log(line, await p.innerText("#status"));
    if (line.endsWith("e2 → e4")) {
      await p.click("#voice");
      console.log("voz ok");
      break;
    }
  }
} finally {
  await browser.close();
}
