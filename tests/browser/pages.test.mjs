import assert from "node:assert/strict";
import { test } from "node:test";
import { houses, open, start, url } from "./kit.mjs";

start(4260);

test("every page of both takes loads with no error, no overflow and every link sound", async () => {
  const paths = ["", "find/", "about/", "houses/", "compare/", "brief/", "day/", "kept/", "left/", "colophon/", ...houses.map(house => `houses/${house.id}/`)];
  const links = new Set();
  await Promise.all([[1280, ""], [1280, "west/"], [390, ""], [390, "west/"]].map(async ([width, base]) => {
    for (const path of paths) {
      if (base && ["find/", "about/"].includes(path)) continue;
      const page = await open(base + path, { viewport: { width, height: 800 } });
      assert.deepEqual(page.faults, [], `${base}${path} at ${width}`);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${base}${path} is wider than ${width}`);
      assert.equal(await page.locator("h1").count(), 1);
      (await page.locator('a[href^="/"]').evaluateAll(all => all.map(a => a.getAttribute("href")))).forEach(href => links.add(href.split(/[?#]/)[0]));
      await page.context().close();
    }
  }));
  for (const href of links) {
    assert.equal((await fetch(new URL(href, url))).status, 200, href);
  }
});
