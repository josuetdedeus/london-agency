import assert from "node:assert/strict";
import { test } from "node:test";
import { houses, open, start, url } from "./kit.mjs";

start(4260);

test("every page loads with no error, no overflow and every link sound", async () => {
  const paths = ["", "find/", "about/", "houses/", "no-such-page", ...houses.map(house => `houses/${house.id}/`)];
  const links = new Set();
  await Promise.all([1280, 390].map(async width => {
    for (const path of paths) {
      const page = await open(path, { viewport: { width, height: 800 } });
      assert.deepEqual(page.faults.filter(fault => !(path === "no-such-page" && fault.includes("404"))), [], `${path} at ${width}`);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${path} is wider than ${width}`);
      assert.equal(await page.locator("h1").count(), 1);
      (await page.locator('a[href^="/"]').evaluateAll(all => all.map(a => a.getAttribute("href")))).forEach(href => links.add(href.split(/[?#]/)[0]));
      await page.context().close();
    }
  }));
  for (const href of links) {
    assert.equal((await fetch(new URL(href, url))).status, 200, href);
  }
});

test("every old address leads to the new one", async () => {
  for (const [old, now] of [["west/", "/"], ["west/houses/snowline/", "/houses/snowline/"], ["west/houses/", "/houses/"], ["brief/", "/find/"], ["west/brief", "/find/"], ["left/", "/about/#device"], ["agents/", "/about/#assistants"], ["colophon/", "/about/"], ["compare/", "/houses/"]]) {
    const first = await fetch(url + old, { redirect: "manual" });
    assert.equal(first.status, 301, old);
    assert.equal(first.headers.get("location"), now, old);
    assert.equal((await fetch(url + old)).status, 200, old);
  }
});
