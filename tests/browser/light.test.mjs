// What the eye gets: words that can be read over the brightest frame, pictures left at their own
// brightness, and photographs large enough for the screen. MEASURE=1 prints every figure.
import assert from "node:assert/strict";
import { test } from "node:test";
import { browser, open, start, url } from "./kit.mjs";

start(4330);

const WINDOWS = [[1536, 730], [1440, 900], [1920, 1080], [1100, 800], [390, 844]];
const say = (...words) => process.env.MEASURE && console.log(...words);
const linear = value => ((value /= 255) <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
const light = ([r, g, b]) => 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);

/** A page on which every photograph and every film is pure white. */
async function white(path, [width, height]) {
  const page = await open("find/", { viewport: { width, height }, isMobile: width < 900 });
  const sheet = '<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900"><rect width="100%" height="100%" fill="#fff"/></svg>';
  await page.context().route(/images\.(unsplash|pexels)\.com/, route => route.fulfill({ contentType: "image/svg+xml", body: sheet }));
  await page.context().addInitScript(() => sessionStorage.setItem("opened", "1"));
  await page.goto(url + path);
  await page.addStyleTag({ content: "main img { filter: none !important; } *, *::before, *::after { transition-duration: 0s !important; }" });
  await page.waitForTimeout(400);
  return page;
}

/** Every dot of one part of the window, as the lightest, the darkest and the middle of all. */
async function dots(page, reader, box) {
  const shot = (await page.screenshot({ clip: box })).toString("base64");
  return reader.evaluate(async shot => {
    const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${shot}`)).blob());
    const pad = new OffscreenCanvas(image.width, image.height).getContext("2d");
    pad.drawImage(image, 0, 0);
    const { data } = pad.getImageData(0, 0, image.width, image.height);
    const all = [];
    for (let i = 0; i < data.length; i += 4) all.push([data[i], data[i + 1], data[i + 2]]);
    all.sort((a, b) => a[0] + a[1] + a[2] - b[0] - b[1] - b[2]);
    return { darkest: all[0], middle: all[all.length >> 1], lightest: all.at(-1) };
  }, shot);
}

test("white words can be read when the picture under them is pure white", async () => {
  const reader = await browser.newPage();
  const faint = [];
  await Promise.all(["", "houses/snowline/", "houses/sage-flat/", "houses/cottonwood/", "houses/"].flatMap(path => WINDOWS.map(async window => {
    const page = await white(path, window);
    // Which words, and their own colour, before they are made clear so that only the ground is left.
    const words = await page.evaluate(() => [...document.querySelectorAll(".opening-words h1, .opening-line, .house-where span, .scenes button, .opening-keys button, .between .over span, .half-word, .joined .over span, .joined .label b, .joined .label span, .other-side .headline span, .other-side .label b")]
      .filter(word => word.getClientRects().length && getComputedStyle(word).visibility === "visible")
      .map((word, i) => {
        word.dataset.word = i;
        const { color, fontSize } = getComputedStyle(word);
        return { name: word.textContent.trim() || "scene", color: color.match(/[\d.]+/g).slice(0, 3).map(Number), size: Number.parseFloat(fontSize) };
      }));
    assert.ok(words.length, path);
    // The bar's shade reaches below the bar, and would dim a word that starts under it.
    const under = await page.evaluate(() => [...document.querySelectorAll(".opening-words > *, .opening-side, .opening-keys")].filter(word => word.getBoundingClientRect().top < 150).map(word => word.className));
    assert.deepEqual(under, [], `${path || "home"} at ${window.join(" by ")}`);
    await page.addStyleTag({ content: ".bar { display: none !important; } .button, .scenes button::before, .scenes i, .sound::before { opacity: 0 !important; } .melt *, .half-word, .joined *, .other-side * { color: transparent !important; text-shadow: none !important; }" });
    for (const [i, { name, color, size }] of words.entries()) {
      const box = await page.evaluate(i => {
        const word = document.querySelector(`[data-word="${i}"]`);
        (word.closest(".melt, .split-stage, .joined, .other-side") ?? word).scrollIntoView({ block: "start", behavior: "instant" });
        const inside = document.createRange();
        inside.selectNodeContents(word);
        const { left, top, right, bottom } = word.textContent.trim() ? inside.getBoundingClientRect() : word.getBoundingClientRect();
        // A scene is a fine line across the middle of its button.
        const [x, y, low] = word.matches(".scenes button") ? [left, (top + bottom) / 2 - 3, (top + bottom) / 2 + 3] : [Math.max(0, left), Math.max(0, top), bottom];
        return { x, y, width: Math.min(innerWidth, right) - x, height: Math.min(innerHeight, low) - y };
      }, i);
      // Two words of the split are waiting above and below the window.
      if (box.width < 4 || box.height < 4) continue;
      const { lightest } = await dots(page, reader, box);
      const contrast = (light(color) + 0.05) / (light(lightest) + 0.05);
      say(path || "home", window.join("x"), name, `${size}px`, contrast.toFixed(2));
      if (contrast < (size >= 24 || name === "scene" ? 3 : 4.5)) faint.push(`${path || "home"} at ${window.join(" by ")}: "${name}" ${contrast.toFixed(2)}`);
    }
    await page.context().close();
  })));
  assert.deepEqual(faint, []);
});

test("the shade for the bar is the bar's own, and the ending has none", async () => {
  const reader = await browser.newPage();
  await Promise.all([[1536, 730], [390, 844]].map(async window => {
    const page = await white("", window);
    const [width] = window;
    const top = { x: 0, y: 0, width, height: 90 };
    for (const part of [".split", ".between", ".pair.joined", ".ending-film"]) {
      const at = await page.evaluate(part => document.querySelector(part).getBoundingClientRect().top + scrollY, part);
      await page.evaluate(to => scrollTo({ top: to - 60, behavior: "instant" }), at);
      await page.waitForTimeout(120);
      await page.evaluate(to => scrollTo({ top: to + 4, behavior: "instant" }), at);
      await page.waitForSelector(".bar.away", { state: "attached" });
      await page.waitForTimeout(120);
      const { darkest } = await dots(page, reader, top);
      say(part, width, "darkest dot with the bar away", darkest.join());
      assert.ok(Math.min(...darkest) > 245, `${part} is dark at the top with no bar: ${darkest}`);
    }
    await page.evaluate(() => scrollBy({ top: -3, behavior: "instant" }));
    await page.context().close();
  }));
});

test("the opening keeps its own brightness away from the words", async () => {
  const reader = await browser.newPage();
  const page = await white("", [1536, 730]);
  const share = await dots(page, reader, { x: 0, y: 170, width: 1536, height: 560 });
  const right = await dots(page, reader, { x: 1120, y: 170, width: 400, height: 260 });
  say("opening, middle dot", share.middle.join(), "right, darkest dot", right.darkest.join());
  assert.ok(Math.min(...right.darkest) > 245, `the sky on the right is dimmed: ${right.darkest}`);
  const clear = await dots(page, reader, { x: 0, y: 170, width: 700, height: 40 });
  say("over the headline, darkest", clear.darkest.join());
  assert.ok(Math.min(...clear.darkest) > 200, `the sky over the headline is dimmed: ${clear.darkest}`);
});

test("no photograph is stretched, at a density of 1.25 or on a phone", async () => {
  await Promise.all([["", 1536, 730, 1.25], ["houses/", 1536, 730, 1.25], ["houses/weavers-house/", 1536, 730, 1.25], ["", 390, 844, 3]].map(async ([path, width, height, deviceScaleFactor]) => {
    const page = await open(path, { viewport: { width, height }, deviceScaleFactor, isMobile: width < 900 });
    const end = await page.evaluate(() => document.body.scrollHeight);
    for (let y = 0; y < end; y += height / 2) {
      await page.evaluate(y => scrollTo({ top: y, behavior: "instant" }), y);
      await page.waitForTimeout(40);
    }
    await page.waitForLoadState("networkidle");
    const small = await page.evaluate(dense => [...document.querySelectorAll("main img:not(.haze), .ending img")].filter(image => image.offsetWidth && image.currentSrc && !image.currentSrc.startsWith(location.origin)).map(image => {
      // naturalWidth is in the page's own pixels, so the width of the file is read from its address.
      const has = Number(new URL(image.currentSrc).searchParams.get("w"));
      const needs = Math.max(image.offsetWidth, image.offsetHeight * (image.naturalWidth / image.naturalHeight)) * dense;
      const most = Math.max(...image.srcset.split(", ").map(one => Number.parseInt(one.split(" ").at(-1), 10)));
      return { file: image.currentSrc.match(/photo-\d+|videos\/\d+/)[0], has, needs: Math.round(needs), most };
    // Where the original itself is smaller than the space, the largest file there is will do.
    }).filter(({ has, needs, most }) => has < Math.min(needs, most) - 1), deviceScaleFactor);
    assert.deepEqual(small, [], `${path || "home"} at ${width}`);
    await page.context().close();
  }));
});
