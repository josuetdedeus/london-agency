import assert from "node:assert/strict";
import { test } from "node:test";
import { open, start, url } from "./kit.mjs";

start(4300);

test("every drawing and picture appears as the page is scrolled, at common window sizes", async () => {
  await Promise.all([[1366, 768], [1440, 900], [1536, 864], [390, 844]].map(async ([width, height]) => {
    const page = await open("houses/weavers-house/", { viewport: { width, height } });
    for (const path of ["houses/weavers-house/", "west/houses/hard-winter/", "", "west/"]) {
      await page.goto(`${url}${path}`);
      const end = await page.evaluate(() => document.body.scrollHeight);
      for (let y = 0; y < end; y += 400) {
        await page.mouse.wheel(0, 400);
        await page.waitForTimeout(16);
      }
      await page.waitForFunction(() => !document.querySelector(".wait:not(.seen), .hold:not(.seen)"), null, { timeout: 3000 })
        .catch(() => assert.fail(`${path || "home"} still hides something at ${width}`));
    }
    await page.context().close();
  }));
});
