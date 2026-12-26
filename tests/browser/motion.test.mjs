import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { browser, open, start, url } from "./kit.mjs";

start(4300);

test("every drawing and picture appears as the page is scrolled, at common window sizes", async () => {
  await Promise.all([[1366, 768], [1440, 900], [1536, 864], [390, 844]].map(async ([width, height]) => {
    const page = await open("houses/weavers-house/", { viewport: { width, height } });
    for (const path of ["houses/weavers-house/", "houses/hard-winter/", "", "houses/"]) {
      await page.goto(`${url}${path}`);
      const end = await page.evaluate(() => document.body.scrollHeight);
      for (let y = 0; y < end; y += 400) {
        await page.mouse.wheel(0, 400);
        await page.waitForTimeout(16);
      }
      await page.waitForFunction(() => !document.querySelector("main .wait"), null, { timeout: 3000 })
        .catch(() => assert.fail(`${path || "home"} still hides something at ${width}`));
    }
    await page.context().close();
  }));
});

test("film and sound can be stopped from any page", async () => {
  const page = await open("houses/tide-house/");
  const film = page.locator('.ending-keys [data-hold="film"]');
  await film.click();
  assert.equal(await film.innerText(), "Play film");
  assert.equal(await film.getAttribute("aria-pressed"), "true");
  const sound = page.locator(".ending-keys [data-sound]");
  for (const pressed of ["true", "false"]) {
    await sound.click();
    await page.waitForFunction(want => document.querySelector(".ending-keys [data-sound]").getAttribute("aria-pressed") === want, pressed);
  }
  await page.context().close();
});

test("the bar is clear over film, pale over the page, and comes back at the first move up", async () => {
  for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    const page = await open("", { viewport });
    await page.waitForSelector(".bar.clear:not(.away)");
    const go = (to, state) => page.evaluate(to => scrollTo({ top: to, behavior: "instant" }), to).then(() => page.waitForSelector(state, { state: "attached" }));
    await go(1200, ".bar.away");
    await go(1150, ".bar:not(.away):not(.clear)");
    await go(1400, ".bar.away");
    await go(0, ".bar.clear:not(.away)");
    await page.goto(`${url}houses/snowline/`);
    assert.equal(await page.locator(".bar-links [aria-current]").getAttribute("href"), "/houses/");
    await page.goto(`${url}houses/#west`);
    assert.equal(await page.locator(".bar-links [aria-current]").getAttribute("href"), "/houses/#west");
    await page.context().close();
  }
});

test("the opening fills the window, and nothing is soft until the page moves", async () => {
  for (const viewport of [{ width: 1536, height: 695 }, { width: 390, height: 844 }]) {
    const page = await open("", { viewport });
    const box = await page.locator(".opening .film").boundingBox();
    assert.deepEqual([box.x, box.y, box.width, box.height], [0, 0, viewport.width, viewport.height]);
    const foot = page.locator(".opening .foot");
    assert.equal(await foot.isVisible(), false);
    await page.evaluate(() => scrollTo({ top: innerHeight * 0.3, behavior: "instant" }));
    await foot.waitFor();
    await page.context().close();
  }
});

test("a desk plays the 3840 file where there is one, and never less than the 2560 one", async () => {
  // Every full-width and half-width film on the home page, at the window and density of a common laptop.
  const page = await open("", { viewport: { width: 1536, height: 730 }, deviceScaleFactor: 1.25 });
  const asked = await page.evaluate(async () => {
    const { films } = await import("/js/film.js");
    const out = [];
    for (const film of films.values()) {
      if (film.box.closest(".letters, dialog")) continue;
      for (let i = 0; i < film.cuts.length; i += 1) {
        film.next = null;
        film.prepare(i);
        const { uhd, qhd } = film.cuts[i];
        out.push({ full: film.box.clientWidth > 1000, best: film.next.src === (uhd ?? qhd), fair: [uhd, qhd].includes(film.next.src), src: film.next.src });
      }
    }
    return out;
  });
  assert.ok(asked.length >= 11 && asked.some(({ full }) => !full), "the opening, the split, the horses and the ending");
  for (const { full, best, fair, src } of asked) assert.ok(full ? best : fair, src);
});

test("a cut goes evenly from one clip to the next, and is never darker or lighter than both", async () => {
  // Four flat greys stand in for the clips, and every frame the browser draws is measured.
  const greys = [80, 150, 110, 180];
  const clips = greys.map(grey => readFileSync(new URL(`grey/${grey}.webm`, import.meta.url)));
  const context = await browser.newContext({ viewport: { width: 1000, height: 560 } });
  const ids = [];
  await context.route(/images\.(pexels|unsplash)\.com/, route => route.fulfill({ contentType: "image/svg+xml", body: '<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900"><rect width="100%" height="100%" fill="#505050"/></svg>' }));
  await context.route(/videos\.pexels\.com/, route => {
    const id = route.request().url().match(/video-files\/(\d+)/)[1];
    if (!ids.includes(id)) ids.push(id);
    const body = clips[ids.indexOf(id) % clips.length];
    const [, from = 0, to] = route.request().headers().range?.match(/bytes=(\d+)-(\d*)/) ?? [];
    const end = to ? Number(to) : body.length - 1;
    return route.fulfill({ status: 206, contentType: "video/webm", headers: { "accept-ranges": "bytes", "content-range": `bytes ${from}-${end}/${body.length}` }, body: body.subarray(Number(from), end + 1) });
  });
  await context.route(url, async route => {
    const answer = await route.fetch();
    return route.fulfill({ response: answer, body: (await answer.text()).replace(/&quot;stay&quot;:[\d.]+/g, "&quot;stay&quot;:1.5") });
  });
  const page = await context.newPage();
  const cuts = [];
  await page.exposeFunction("onCut", at => cuts.push(at));
  await page.goto(url);
  await page.evaluate(async () => {
    const { filmOf } = await import("/js/film.js");
    filmOf(document.querySelector(".opening [data-film]")).addEventListener("cut", () => window.onCut(Date.now() / 1000));
  });
  // Only the film and its shade are measured, so the words over them are put away.
  await page.addStyleTag({ content: ".opening-words, .opening-side, .bar, .intro { visibility: hidden !important; }" }).catch(() => {});
  const cdp = await context.newCDPSession(page);
  const frames = [];
  cdp.on("Page.screencastFrame", ({ data, metadata, sessionId }) => {
    frames.push({ data, at: metadata.timestamp });
    cdp.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
  });
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 90, maxWidth: 500, maxHeight: 280 });
  while (cuts.length < 5 && frames.length < 4000) await page.waitForTimeout(200);
  await cdp.send("Page.stopScreencast");
  const reader = await browser.newPage();
  // The middle right of the picture, away from every word.
  const light = await reader.evaluate(async all => {
    const pad = new OffscreenCanvas(60, 60).getContext("2d", { willReadFrequently: true });
    const out = [];
    for (const { data } of all) {
      const image = await createImageBitmap(await (await fetch(`data:image/jpeg;base64,${data}`)).blob());
      pad.drawImage(image, image.width * 0.62, image.height * 0.4, 60, 60, 0, 0, 60, 60);
      const { data: dots } = pad.getImageData(0, 0, 60, 60);
      out.push(dots.reduce((sum, dot, i) => sum + (i % 4 === 0 ? dot : 0), 0) / 3600);
    }
    return out;
  }, frames);
  // The first cut is the still giving way to the first clip. The three after it are film to film.
  for (let i = 1; i < 4; i += 1) {
    const level = (from, to) => light.filter((value, at) => frames[at].at > from && frames[at].at < to);
    const before = level(cuts[i] - 0.4, cuts[i] - 0.05).at(-1) ?? level(0, cuts[i]).at(-1);
    const after = level(cuts[i] + 1.75, cuts[i + 1] - 0.05)[0] ?? level(cuts[i] + 1.65, cuts[i + 1])[0];
    const turn = level(cuts[i] - 0.4, cuts[i] + 1.75);
    assert.ok(Math.abs(after - before) > 15, `cut ${i}: ${before} to ${after}`);
    assert.ok(turn.length > 8, `cut ${i} was measured in ${turn.length} frames`);
    const [low, high] = [Math.min(before, after) - 1.5, Math.max(before, after) + 1.5];
    for (const value of turn) assert.ok(value >= low && value <= high, `cut ${i}: ${value.toFixed(1)} is outside ${low.toFixed(1)} to ${high.toFixed(1)}`);
    // It rises or falls all the way, with no step back.
    const way = Math.sign(after - before);
    turn.reduce((last, value) => { assert.ok((value - last) * way > -1.5, `cut ${i} turns back at ${value.toFixed(1)}`); return value; });
  }
  await reader.close();
  await context.close();
});
