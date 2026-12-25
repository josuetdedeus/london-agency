import assert from "node:assert/strict";
import { test } from "node:test";
import { open, start, url } from "./kit.mjs";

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
  await page.click(".rail-menu");
  const film = page.locator('#menu [data-hold="film"]');
  await film.click();
  assert.equal(await film.innerText(), "Play film");
  assert.equal(await film.getAttribute("aria-pressed"), "true");
  const sound = page.locator("#menu [data-sound]");
  for (const pressed of ["true", "false"]) {
    await sound.click();
    await page.waitForFunction(want => document.querySelector("#menu [data-sound]").getAttribute("aria-pressed") === want, pressed);
  }
  await page.context().close();
});
