// Draws the still pictures of the timber models, and the link-preview cards that use them.
// Only needed after a plan changes. It needs Playwright and ffmpeg, which the site does not:
//   node scripts/stills.mjs [house-id ...]   ("home" draws the two home cards)
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { serve } from "./start.mjs";
import { wordmark } from "./templates/brand.mjs";

const require = createRequire(join(process.env.NODE_PATH ?? process.cwd(), "x"));
const { chromium } = require("playwright");
const site = fileURLToPath(new URL("../site/", import.meta.url));
const { houses } = JSON.parse(readFileSync(join(site, "houses.json"), "utf8"));
const wanted = process.argv.slice(2);
const { server, url } = await serve({ port: 4190 });
const browser = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] });
["stills", "share"].forEach(folder => mkdirSync(join(site, folder), { recursive: true }));
const encode = (from, to, ...options) => { execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", from, ...options, to]); rmSync(from); };

async function card(page, take, name, line, still) {
  const west = take === "west";
  await page.setViewportSize({ width: 1200, height: 630 });
  await page.goto(`${url}${west ? "west/" : ""}404.html`);
  await page.evaluate(async ({ west, name, line, still }) => {
    const face = getComputedStyle(document.body).fontFamily;
    const box = document.createElement("div");
    box.style.cssText = `position:fixed;inset:0;z-index:999;background:${west ? "#0b0f11" : "#17110c"};color:${west ? "#d3d7d5" : "#dccbae"};font-family:${face}`;
    if (still) {
      const image = Object.assign(new Image(), { src: still });
      image.style.cssText = "position:absolute;right:-90px;top:-34px;width:980px;max-width:none";
      const shade = document.createElement("div");
      const ground = west ? "11 15 17" : "23 17 12";
      shade.style.cssText = `position:absolute;inset:0;background:linear-gradient(20deg,rgb(${ground}) 26%,rgb(${ground} / 0) 62%)`;
      box.append(image, shade);
      await image.decode();
    }
    const title = document.createElement("p");
    title.textContent = name;
    const long = name.length > 26;
    const type = west ? `font-weight:800;letter-spacing:-.05em;font-size:${long ? 96 : 112}px` : `letter-spacing:-.01em;font-size:${long ? 84 : 104}px`;
    title.style.cssText = `position:absolute;left:56px;bottom:${west ? 88 : 98}px;max-width:900px;line-height:.92;${type}`;
    const small = document.createElement("p");
    small.textContent = line;
    small.style.cssText = "position:absolute;left:60px;bottom:46px;font-size:25px;opacity:.85";
    const brand = document.querySelector(".brand").cloneNode(true);
    brand.style.cssText = "position:absolute;left:56px;top:44px;font-size:24px";
    box.append(title, small, brand);
    document.body.append(box);
    await document.fonts.ready;
  }, { west, name, line, still });
  await page.waitForTimeout(200);
}

for (const house of houses.filter(item => !wanted.length || wanted.includes(item.id))) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.route(/images\.unsplash\.com/, route => route.abort());
  await page.goto(`${url}houses/${house.id}/`);
  await page.addStyleTag({ content: "*{background:none!important}body>*:not(main),main .title-spread,.stage-bar,.room-list{visibility:hidden!important}.model{position:fixed!important;inset:0 auto auto 0!important;width:1400px!important;height:850px!important;aspect-ratio:auto!important;z-index:99}.model img{display:none}" });
  await page.locator("[data-model]").scrollIntoViewIfNeeded();
  await page.waitForSelector(".model.live canvas");
  await page.waitForTimeout(3500);
  await page.screenshot({ path: "/tmp/still.png", omitBackground: true, clip: { x: 0, y: 0, width: 1400, height: 850 } });
  encode("/tmp/still.png", join(site, `stills/${house.id}.webp`), "-quality", "82");
  await card(page, house.office, house.name, `${house.place}. Demo, not for sale.`, `/stills/${house.id}.webp`);
  await page.screenshot({ path: "/tmp/card.png" });
  encode("/tmp/card.png", join(site, `share/${house.id}.jpg`), "-q:v", "4");
  await page.close();
  console.log(house.id);
}
if (!wanted.length || wanted.includes("home")) {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  const { width, parts } = wordmark(17);
  await page.setContent(`<body style="margin:0;background:#2c3d2f"><svg viewBox="0 0 1200 630" width="1200" height="630"><defs><linearGradient id="g" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#8fa0a4"/><stop offset=".55" stop-color="#e6c79c"/><stop offset=".78" stop-color="#d9dea8"/><stop offset="1" stop-color="#5f7058"/></linearGradient></defs><svg x="90" y="190" width="1020" height="${1020 / width * 100}" viewBox="0 0 ${width} 100" fill="url(#g)">${parts}</svg></svg></body>`);
  await page.screenshot({ path: "/tmp/card.png" });
  encode("/tmp/card.png", join(site, "share/home.jpg"), "-q:v", "3");
  for (const [take, name, still] of [["london", "Find a house without telling us your budget", "fallow-court"], ["west", "Find a ranch. Keep your budget to yourself", "hard-winter"]]) {
    await card(page, take, name, "London, Montana and Wyoming. Demo, not for sale.", `/stills/${still}.webp`);
    await page.screenshot({ path: "/tmp/card.png" });
    encode("/tmp/card.png", join(site, `share/${take}.jpg`), "-q:v", "4");
  }
}
await browser.close();
server.close();
