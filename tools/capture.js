// 홈페이지의 움직이는 사무실을 한 장면씩 찍는다. 홈페이지의 사무실이 바뀌었을 때만 돌린다.
//
//     npm install playwright && npx playwright install chromium
//     node tools/capture.js frames          (1분쯤 걸린다)
//     python tools/pack.py frames           (찍은 장면을 art/base.webp와 art/track.json으로 묶는다)
//
// 시계를 가짜로 바꿔 한 번에 0.1초씩만 흐르게 하므로, 느린 컴퓨터에서도 같은 장면이 나온다.
const { chromium } = require("playwright"), fs = require("fs"), path = require("path");

const SITE = "https://hacknyang-back.github.io/", out = process.argv[2] ?? "frames";
const VIEW = [380, 110, 3100, 1590];  // 사무실 그림(3952x1752)에서 보여 줄 곳: 왼쪽, 위, 폭, 높이
const WIDTH = 1400, HEIGHT = Math.round(WIDTH * VIEW[3] / VIEW[2]), STEP = 100, COUNT = Number(process.argv[3] ?? 300), S = WIDTH / VIEW[2] / 2;

// 사무실 코드에서 바꾸는 곳. 글은 draw.py가 크게 다시 쓰니 빼고, 작아서 보이지 않는 떨림은 멈춰서 파일을 줄인다
const PAINT = [
  ["function bubble(x, y, text, o = {}) {", "function bubble(x, y, text, o = {}) { return;"],
  ["if (!names[o.id] || !shown(o)) continue;", "continue;"],
  ["return { r: rect(o), away: Boolean(away(o)) }", "return { r: rect(o), away: Boolean(away(o)), head: head(o) }"],
  ["c = clock + o.beat, sleepy", "c = Math.floor((clock + o.beat) / .3) * .3, sleepy"],
  ["let up = 1 + (sleepy ? .017 : .011) * (.5 - .5 * Math.cos(c / (sleepy ? 4.6 : 3.4) * TAU))", "let up = 1 + (sleepy ? .03 * (Math.sin(c / 2.4 * TAU) > 0) : 0)"],
  ["up += (c % 2.6 < 1.9 ? Math.abs(Math.sin(c * 7.5)) : 0) * .012; ", ""],
  ["lean += Math.sin(c * 2.4) * .8;", "lean += Math.sin(c * 2.4) > 0 ? .8 : -.8;"],
  ["t = still ? 0 : clock; return [NET.x", "t = still ? 0 : Math.floor(clock / .4) * .4; return [NET.x"],
  [".1 * Math.sin(clock * 2 + n)", ".1 * Math.sin(Math.floor(clock / .4) * .8 + n)"],
  ["drawGlow(g, glow, clock,", "drawGlow(g, glow, Math.floor(clock / .3) * .3,"],
];
const STAGE = [["const story = createStory({", "window.office = paint;\nconst story = createStory({"]];

function edit(list) {
  return async (route) => {
    const r = await route.fetch();
    let code = await r.text();
    for (const [from, to] of list) {
      if (!code.includes(from)) throw new Error(`홈페이지의 코드가 바뀌어 이 줄을 찾지 못했다: ${from}`);
      code = code.replace(from, () => to);
    }
    await route.fulfill({ response: r, body: code });
  };
}
const rest = (ms) => new Promise((then) => setTimeout(then, ms));

(async () => {
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch(), context = await browser.newContext({ viewport: { width: WIDTH / 2, height: HEIGHT / 2 }, deviceScaleFactor: 2, bypassCSP: true });
  const page = await context.newPage();
  await page.clock.install({ time: new Date("2026-12-29T09:00:00") });
  await page.route("**/office/paint.js", edit(PAINT));
  await page.route("**/office/stage.js", edit(STAGE));
  await page.route("**/office/base-2400.webp", async (route) => route.fulfill({ response: await route.fetch({ url: SITE + "office/base-3952.webp" }) }));
  await page.goto(SITE, { waitUntil: "load" });
  await page.addStyleTag({ content: `body > *:not(#stage), .tip { display: none !important } body { margin: 0; overflow: hidden }
    #stage { position: fixed !important; inset: 0 !important; margin: 0 !important; aspect-ratio: auto !important }
    .world { width: ${3952 * S}px !important; height: ${1752 * S}px !important; left: ${-VIEW[0] * S}px !important; top: ${-VIEW[1] * S}px !important; aspect-ratio: auto !important }
    .world > picture { mask: none !important; -webkit-mask: none !important }` });
  await page.evaluate(() => document.body.prepend(document.querySelector("#stage")));
  for (let i = 0; !await page.evaluate(() => document.documentElement.classList.contains("alive")); i++) {
    if (i > 400) throw new Error("사무실이 움직이지 않는다");
    await page.clock.runFor(16); await rest(30);
  }
  for (let i = 0; i < 20; i++) { await page.clock.runFor(16); await rest(20); }

  const cats = await page.evaluate(async () => Object.keys((await import("/office/cast.js")).CATS)), frames = [];
  for (let i = 0; i < COUNT; i++) {
    frames.push(await page.evaluate((ids) => Object.fromEntries(ids.map((id) => { const { head, away } = window.office.where(id); return [id, [Math.round(head[0]), Math.round(head[1]), Number(away)]]; })), cats));
    await page.screenshot({ path: path.join(out, `f${String(i).padStart(4, "0")}.png`) });
    await page.clock.runFor(STEP);
  }
  fs.writeFileSync(path.join(out, "track.json"), JSON.stringify({ view: VIEW, size: [WIDTH, HEIGHT], step: STEP, frames }));
  await browser.close();
  console.log(`${frames.length}장면을 ${out}에 담았다`);
})().catch((e) => { console.error(e); process.exit(1); });
