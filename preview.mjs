import { chromium } from "playwright";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const p = await browser.newPage({ viewport: { width: 1200, height: 800 } });
p.on("pageerror", console.log);
p.on("console", (m) => console.log(m.text().slice(0, 200)));
await p.goto("http://127.0.0.1:5173/");
await p.waitForTimeout(2000);
await p.screenshot({ path: "/tmp/arena.jpg" });
await p.click('#mode')
await p.getByText('Dos jugadores').click()
await p.click('#camera')
await p.click('#speed');await p.click('#speed')
await p.waitForTimeout(600)
for(const [x,y] of [[631,557],[631,431],[569,243],[569,369],[631,431],[569,369]]){
await p.mouse.click(x,y)
await p.waitForTimeout(900)
console.log(await p.innerText('#status'))
}
await p.waitForTimeout(2500)
console.log(await p.innerText('#status'))
await browser.close()
