// Draws the still pictures of the timber models, and the link-preview cards that use them.
// Only needed after a plan changes. It needs Playwright and ffmpeg, which the site does not:
//   node scripts/stills.mjs [house-id ...]   ("home" draws the home card, "cards" every house's card)
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { serve } from "./start.mjs";
import { SHORT, wordmark } from "./templates/brand.mjs";

const require = createRequire(join(process.env.NODE_PATH ?? process.cwd(), "x"));
const { chromium } = require("playwright");
const site = fileURLToPath(new URL("../site/", import.meta.url));
const { houses } = JSON.parse(readFileSync(join(site, "houses.json"), "utf8"));
const wanted = process.argv.slice(2);
const { server, url } = await serve({ port: 4190 });
const browser = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] });
["stills", "share"].forEach(folder => mkdirSync(join(site, folder), { recursive: true }));
const encode = (from, to, ...options) => { execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", from, ...options, to]); rmSync(from); };

const encodeCard = async (page, name) => { await page.screenshot({ path: "/tmp/card.png" }); encode("/tmp/card.png", join(site, `share/${name}.jpg`), "-q:v", "3"); };
/** A house's link preview: its timber model on the deep green, its name and its place. */
async function card(page, house) {
  await page.setViewportSize({ width: 1200, height: 630 });
  // A plain file, because the site's own pages refuse markup written into them.
  await page.goto(`${url}links.json`);
  const { width, parts } = wordmark(7.5);
  await page.setContent(`<link rel="stylesheet" href="${url}css/site.css"><body style="margin:0;background:#2c3d2f;color:#f6f1e9;overflow:hidden">
<div style="position:absolute;inset:0;background:#2c3d2f"></div>
<img src="${url}stills/${house.id}.webp" alt="" style="position:absolute;right:-120px;top:-40px;width:1000px">
<div style="position:absolute;inset:0;background:linear-gradient(18deg,#2c3d2f 22%,rgb(44 61 47 / 0) 58%)"></div>
<svg viewBox="0 0 ${width} 100" width="380" style="position:absolute;left:58px;top:50px" fill="currentColor">${parts}</svg>
<p style="position:absolute;left:54px;bottom:88px;font:200 104px/1 Drove;letter-spacing:-.02em">${house.name}</p>
<p style="position:absolute;left:58px;bottom:46px;font:400 25px 'Drove Text'">${house.place}. A demonstration.</p>`);
  await page.evaluate(() => Promise.all([document.fonts.load("200 100px Drove"), document.fonts.load("400 25px 'Drove Text'"), ...[...document.images].map(image => image.decode())]));
  await encodeCard(page, house.id);
}

for (const house of houses.filter(item => !wanted.length || wanted.includes("cards") || wanted.includes(item.id))) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  if (wanted.includes("cards")) {
    await card(page, house);
    await page.close();
    continue;
  }
  await page.route(/images\.unsplash\.com/, route => route.abort());
  await page.goto(`${url}houses/${house.id}/`);
  await page.waitForFunction(() => document.querySelector("[data-parts] [aria-expanded='false']"));
  await page.evaluate(() => document.querySelector("[data-parts]").dispatchEvent(new CustomEvent("open-part", { detail: "plans" })));
  await page.addStyleTag({ content: "*{background:none!important}body *{visibility:hidden!important}.model,.model canvas{visibility:visible!important}.stage{position:static!important}.part{animation:none!important}.model{position:fixed!important;inset:0 auto auto 0!important;width:1400px!important;height:850px!important;border-radius:0!important;z-index:99}" });
  await page.locator("[data-model]").scrollIntoViewIfNeeded();
  await page.waitForSelector(".model.live canvas");
  await page.waitForTimeout(3500);
  await page.screenshot({ path: "/tmp/still.png", omitBackground: true, clip: { x: 0, y: 0, width: 1400, height: 850 } });
  encode("/tmp/still.png", join(site, `stills/${house.id}.webp`), "-quality", "82");
  await card(page, house);
  await page.close();
  console.log(house.id);
}
if (!wanted.length || wanted.includes("home")) {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  const { width, parts } = wordmark(17, SHORT);
  await page.setContent(`<body style="margin:0;background:#2c3d2f"><svg viewBox="0 0 1200 630" width="1200" height="630"><defs><linearGradient id="g" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#8fa0a4"/><stop offset=".55" stop-color="#e6c79c"/><stop offset=".78" stop-color="#d9dea8"/><stop offset="1" stop-color="#5f7058"/></linearGradient></defs><svg x="90" y="190" width="1020" height="${1020 / width * 100}" viewBox="0 0 ${width} 100" fill="url(#g)">${parts}</svg></svg></body>`);
  await encodeCard(page, "home");
}
await browser.close();
server.close();
