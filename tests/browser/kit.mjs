// Shared by the browser tests, which need Playwright. The site itself does not:
//   npm run test:browser
// Photographs and films are answered with plain colours, and a stand-in plays the AI provider, so
// nothing here reaches the internet.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { after, afterEach, before } from "node:test";
import { serve } from "../../scripts/start.mjs";

const { chromium } = createRequire(join(process.env.NODE_PATH ?? process.cwd(), "x"))("playwright");
export const { houses } = JSON.parse(readFileSync(new URL("../../site/houses.json", import.meta.url)));
let server;
export let browser, url;

/** Start the site and a browser for one file of tests. Each file has its own port, so they run at once. */
export function start(port) {
  before(async () => {
    ({ server, url } = await serve({ port }));
    browser = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] });
  });
  // A page left open goes on drawing its film and its model, and slows the tests after it.
  afterEach(() => Promise.all(browser.contexts().map(context => context.close())));
  after(async () => { await browser.close(); server.close(); });
}

export async function open(path, options = {}) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, ...options });
  await context.route(/images\.unsplash\.com/, route => {
    const size = new URL(route.request().url()).searchParams;
    return route.fulfill({ contentType: "image/svg+xml", body: `<svg xmlns="http://www.w3.org/2000/svg" width="${size.get("w")}" height="${size.get("h")}"><rect width="100%" height="100%" fill="#333"/></svg>` });
  });
  await context.route(/images\.pexels\.com/, route => route.fulfill({ contentType: "image/svg+xml", body: '<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900"><rect width="100%" height="100%" fill="#453"/></svg>' }));
  // No clip plays here, so every test also shows that the stills carry the page on their own.
  await context.route(/videos\.pexels\.com/, route => route.fulfill({ status: 204 }));
  // A missing button fails its test in ten seconds, not thirty.
  context.setDefaultTimeout(10000);
  const page = await context.newPage();
  page.faults = [];
  page.on("pageerror", error => page.faults.push(error.message));
  page.on("console", message => { if (message.type() === "error") page.faults.push(message.text()); });
  await page.goto(url + path);
  await page.waitForLoadState("networkidle");
  return page;
}
/** The bar goes up while a page is read, so come back a little, as a visitor would, and press a button in it. */
export const press = async (page, what) => {
  // An earlier scroll may still be gliding, so wait until the page has stood still.
  await page.evaluate(async () => {
    for (let at = null, still = 0; still < 3; still = at === scrollY ? still + 1 : 0) {
      at = scrollY;
      await new Promise(done => setTimeout(done, 60));
    }
  });
  await page.evaluate(() => scrollBy({ top: -40, behavior: "instant" }));
  await page.waitForSelector(".bar:not(.away)");
  await page.click(`.bar [data-open="${what}"]:visible`);
};
export const send = async (page, text) => {
  await page.fill("#ns-input", text);
  await page.press("#ns-input", "Enter");
};
export const lastReply = page => page.locator("#ns-msgs .ns-msg.bot").last();
