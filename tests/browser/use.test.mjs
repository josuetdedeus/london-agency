import assert from "node:assert/strict";
import { test } from "node:test";
import { together } from "../../scripts/start.mjs";
import { browser, houses, lastReply, open, press, send, start, url } from "./kit.mjs";

start(4320);

test("page turns keep the chat, and Back returns to the same house", async () => {
  const page = await open("houses/snowline/");
  await page.click('[data-open="office"]:visible');
  await send(page, "Who clears the road?");
  await page.getByText("61 mornings").last().waitFor();
  await page.keyboard.press("Escape");
  await page.locator(".other-side").click();
  await page.waitForFunction(() => document.querySelector("h1").textContent !== "Snowline");
  await page.click('[data-open="office"]:visible');
  assert.match(await page.locator("#ns-msgs").innerText(), /61 mornings/);
  await page.keyboard.press("Escape");
  await page.goBack();
  await page.waitForFunction(() => document.querySelector("h1").textContent === "Snowline");
  assert.deepEqual(page.faults, []);
  await page.context().close();
});

test("the parts of a house are closed until one is opened, one at a time, by mouse and by keyboard", async () => {
  const page = await open("houses/sallow-hall/");
  assert.equal(await page.locator(".part:visible").count(), 0);
  await page.getByRole("button", { name: "Running costs" }).click();
  assert.equal(await page.locator(".part:visible").count(), 1);
  await page.getByRole("button", { name: "Good to know" }).focus();
  await page.keyboard.press("Enter");
  assert.equal(await page.locator(".part:visible").count(), 1);
  assert.ok(await page.locator("#part-good-to-know .worth li").first().isVisible());
  await page.keyboard.press("Enter");
  assert.equal(await page.locator(".part:visible").count(), 0);
  await page.goto(`${url}houses/sallow-hall/#nearby`);
  await page.reload();
  await page.locator("#part-nearby").waitFor();
  await page.context().close();
});

test("the list of houses shows both sides, or one, and the address remembers which", async () => {
  const page = await open("houses/");
  const shown = () => page.locator("[data-list] a.house:visible").count();
  assert.equal(await shown(), 20);
  await page.locator('[data-pick="west"]').click();
  assert.equal(await shown(), 10);
  assert.ok(page.url().endsWith("#west"));
  await page.reload();
  assert.equal(await shown(), 10);
  assert.ok(await page.locator('.list a[href="/houses/snowline/"]').isVisible());
  await page.locator('[data-pick="all"]').click();
  assert.equal(await shown(), 20);
  await page.context().close();
});

test("with no key, a question about price is answered without a warning, and the page says it stayed here", async () => {
  const page = await open("houses/tide-house/");
  await page.click('[data-open="office"]:visible');
  await page.waitForSelector('#office[data-mode="clerk"]');
  await send(page, "Which houses are up to nine million pounds?");
  await page.getByText("houses fit").waitFor();
  assert.ok(await page.locator("[data-office-warn]").isHidden());
  await page.getByText("That stayed on this device").waitFor();
});

test("with a key, a private figure typed in the chat is stopped before it is sent", async () => {
  const page = await open("houses/tide-house/");
  const sent = [];
  await page.context().route(/api\.otari\.ai/, route => {
    sent.push(route.request().postData() ?? "");
    const chunks = [{ choices: [{ index: 0, delta: { role: "assistant", content: "You will know every song." } }], model: "stand-in" }, { choices: [{ index: 0, delta: {}, finish_reason: "stop" }], model: "stand-in" }];
    return route.fulfill({ contentType: "text/event-stream", headers: { "Access-Control-Allow-Origin": "*" }, body: `${chunks.map(chunk => `data: ${JSON.stringify(chunk)}\n\n`).join("")}data: [DONE]\n\n` });
  });
  await page.click('[data-open="office"]:visible');
  await page.click(".office-key summary");
  await page.fill("#ns-key", "otk_not_a_real_key");
  await page.click("#ns-apply");
  await page.waitForSelector('#office[data-mode="key"]');
  await send(page, "My budget is £4.2m, is that enough?");
  await page.getByText("That looks private").waitFor();
  assert.equal(await page.locator("#ns-msgs .ns-msg.user").count(), 0);
  await page.getByRole("button", { name: "Go back and edit" }).click();
  await send(page, "How loud are the boats?");
  await page.getByText("You will know every song").last().waitFor();
  assert.ok(!sent.join().includes("4.2m"));
});

test("with a key, a form drawn by the assistant is checked as well, and the model can ask which house is open", async () => {
  const page = await open("houses/tide-house/");
  const sent = [];
  const steps = [
    { name: "website_current_page", arguments: "{}" },
    { name: "render_cruse", arguments: JSON.stringify({ presentation: { version: 1, components: [{ kind: "form", id: "about", title: "About you", submitLabel: "Send it", schema: { type: "object", properties: { note: { type: "string", title: "Note" } }, required: ["note"] } }] } }) },
  ];
  await page.context().route(/api\.otari\.ai/, route => {
    sent.push(route.request().postData() ?? "");
    const step = route.request().method() === "POST" ? steps.shift() : null;
    const delta = step ? { tool_calls: [{ index: 0, id: `c${sent.length}`, type: "function", function: step }] } : { content: "Please fill this in." };
    const chunks = [{ choices: [{ index: 0, delta: { role: "assistant", ...delta } }], model: "stand-in" }, { choices: [{ index: 0, delta: {}, finish_reason: step ? "tool_calls" : "stop" }], model: "stand-in" }];
    return route.fulfill({ contentType: "text/event-stream", headers: { "Access-Control-Allow-Origin": "*" }, body: `${chunks.map(chunk => `data: ${JSON.stringify(chunk)}\n\n`).join("")}data: [DONE]\n\n` });
  });
  await page.click('[data-open="office"]:visible');
  await page.click(".office-key summary");
  await page.fill("#ns-key", "otk_not_a_real_key");
  await page.click("#ns-apply");
  await page.waitForSelector('#office[data-mode="key"]');
  await send(page, "does it flood?");
  const note = page.locator("#ns-msgs .ns-widget input, #ns-msgs .ns-widget textarea").first();
  await note.fill("We can pay £4,200,000 and I am getting divorced");
  assert.match(sent.join(), /tide-house/);
  const spoken = () => sent.filter(Boolean).length;
  const before = spoken();
  await page.getByRole("button", { name: "Send it", exact: true }).click();
  await page.getByText("That looks private").waitFor();
  assert.equal(spoken(), before);
  await page.getByRole("button", { name: "Do not send it" }).click();
  await page.getByText("that was not sent").waitFor();
  assert.ok(!sent.join().includes("4,200,000") && !sent.join().includes("divorced"));
});

test("the private brief never leaves, even with a real key and a model that fishes for it", async () => {
  const sent = [];
  const page = await open("find/");
  await page.context().route(/api\.otari\.ai/, async route => {
    const body = route.request().postData() ?? "";
    sent.push(body);
    const { messages = [] } = JSON.parse(body || "{}");
    const asked = messages.some(message => message.role === "tool");
    const delta = asked ? { content: "Those are the ones." } : { tool_calls: [{ index: 0, id: "c1", type: "function", function: { name: "website_match_brief", arguments: "{}" } }] };
    const chunks = [{ choices: [{ index: 0, delta: { role: "assistant", ...delta } }], model: "stand-in" }, { choices: [{ index: 0, delta: {}, finish_reason: asked ? "stop" : "tool_calls" }], model: "stand-in" }];
    return route.fulfill({ contentType: "text/event-stream", headers: { "Access-Control-Allow-Origin": "*" }, body: `${chunks.map(chunk => `data: ${JSON.stringify(chunk)}\n\n`).join("")}data: [DONE]\n\n` });
  });
  await page.fill('[name="ceiling"]', "9,350,000");
  await page.locator("form[data-find] details summary").click();
  await page.fill('[name="reasons"]', "My mother can no longer manage the stairs");
  await page.check('[name="wants"][value="stepFree"]', { force: true });
  await press(page, "office");
  await page.click(".office-key summary");
  await page.fill("#ns-key", "otk_not_a_real_key");
  await page.click("#ns-apply");
  await page.waitForSelector('#office[data-mode="key"]');
  await send(page, "Which houses fit my answers?");
  await page.getByText("Those are the ones").waitFor();
  const result = JSON.parse(sent.at(-1)).messages.findLast(message => message.role === "tool").content;
  assert.match(result, /Fallow Court/, "the brief was still matched, in the page");
  for (const secret of ["9350000", "9,350,000", "9.35", "My mother", "no longer manage"]) {
    assert.ok(!sent.join().includes(secret), secret);
  }
  await page.keyboard.press("Escape");
  await page.locator('.ending a[href="/about/"]').last().click();
  await page.waitForURL("**/about/");
  await page.locator("#device summary").first().click();
  await page.getByText("Nothing from your answers was found in it").first().waitFor();
  const given = await page.locator("[data-told]").evaluate(box => box.textContent);
  assert.match(given, /Fallow Court/);
  for (const secret of ["9,350,000", "9350000", "mother"]) assert.ok(!given.includes(secret), secret);
  await page.context().close();
});

test("Find your house answers in pictures, from the home page to its own, and writes nothing private anywhere", async () => {
  const page = await open("");
  const asked = [];
  page.on("request", request => asked.push(request.url() + (request.postData() ?? "")));
  const form = page.locator("form[data-find]");
  await form.locator('[name="ceiling"]').fill("9,350,000");
  await form.locator('[name="wants"][value="water"]').check({ force: true });
  await page.locator("[data-find-count]", { hasText: "houses" }).click();
  await page.waitForURL("**/find/");
  assert.equal(await page.locator('[name="ceiling"]').inputValue(), "9,350,000");
  await page.locator("form[data-find] details summary").click();
  await page.fill('[name="reasons"]', "I am retiring early");
  await page.locator("[data-find-results] a.house").first().waitFor();
  assert.ok(await page.locator("[data-find-results] a.house img").count() > 0);
  await page.locator("[data-find-results] .fold summary").click();
  assert.match(await page.locator("[data-find-results] .fold").innerText(), /Sage Flat: /);
  const sent = asked.join(" ");
  for (const secret of ["9350000", "9,350,000", "retiring"]) assert.ok(!sent.includes(secret), secret);
  assert.deepEqual(page.faults, []);
  await page.context().close();
});

test("the home page runs without film, without motion and without script", async () => {
  const still = await open("", { reducedMotion: "reduce" });
  assert.equal(await still.locator("main video[src]").count(), 0);
  assert.ok(await still.getByText("Homes at the edge").isVisible());
  await still.context().close();
  const plain = await open("", { javaScriptEnabled: false });
  assert.ok(await plain.getByText("Homes at the edge").isVisible());
  assert.ok(await plain.getByText("Drove is a demonstration. The houses are not for sale.").isVisible());
  await plain.context().close();
  const page = await open("");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  assert.ok(await page.locator(".bar :focus").count(), "after the skip link, the first stop is in the bar");
  await page.locator('.bar a[href="/about/"]').click();
  await page.getByRole("heading", { name: "About this site" }).waitFor();
  assert.deepEqual(page.faults, []);
  await page.context().close();
});

test("the enquiry form asks first and says that nothing is sent", async () => {
  const page = await open("");
  await page.locator('[data-open="enquire"]:visible').first().click();
  const form = page.locator("#enquire [data-viewing]");
  await form.getByText("This is a demonstration. Nothing is sent.").waitFor();
  await form.locator("select").selectOption("snowline");
  await form.locator('[name="name"]').fill("Ada King");
  await form.locator('[name="email"]').fill("ada@example.com");
  await form.locator('[name="date"]').fill(await form.locator('[name="date"]').getAttribute("max"));
  await form.locator('button[type="submit"]').click();
  await page.getByRole("button", { name: "Request the viewing" }).click();
  await form.getByText("DEMO-001").waitFor();
  assert.deepEqual(page.faults, []);
  await page.context().close();
});

test("the page for other assistants uses the real bridge, which refuses what is private", async () => {
  const page = await open("about/#assistants");
  await page.getByRole("button", { name: /Read me the record/ }).click();
  await page.getByText("was answered").waitFor();
  assert.match(await page.locator("[data-knock-reply]").innerText(), /Lantern House/);
  for (const name of [/Find your house\?/, /Book a viewing/]) {
    await page.getByRole("button", { name }).click();
    await page.getByText("was refused").waitFor();
    assert.match(await page.locator("[data-knock-reply]").innerText(), /not exposed/);
  }
});

test("on a house page the enquiry is about that house, and going back records nothing", async () => {
  const page = await open("houses/marsh-rectory/");
  await page.locator(".house-acts [data-open='enquire']").click();
  const form = page.locator("#enquire [data-viewing]");
  assert.equal(await form.locator("select").inputValue(), "marsh-rectory");
  await form.locator('[name="name"]').fill("Ada King");
  await form.locator('[name="email"]').fill("ada@example.com");
  await form.locator('[name="date"]').fill(await form.locator('[name="date"]').getAttribute("max"));
  await form.locator('button[type="submit"]').click();
  await page.getByRole("button", { name: "Go back" }).click();
  await form.getByText("Nothing was requested").waitFor();
  await page.context().close();
});

test("the model opens a floor and a room by mouse, by keyboard and by asking", async () => {
  const page = await open("houses/fallow-court/");
  await page.getByRole("button", { name: "Floor plans and model" }).click();
  await page.locator(".model").scrollIntoViewIfNeeded();
  await page.waitForSelector(".model.live canvas");
  await page.locator(".room-list button", { hasText: "Great hall" }).click();
  await page.locator("[data-room-card] h3", { hasText: "Great hall" }).waitFor();
  await page.locator(".model canvas").focus();
  await page.keyboard.press("ArrowRight");
  await press(page, "office");
  await page.waitForSelector("#office[data-mode]");
  await send(page, "Show me the library");
  await page.locator("[data-room-card] h3", { hasText: "Library" }).waitFor();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Running costs" }).click();
  await press(page, "office");
  await send(page, "Show me the great hall");
  await page.locator("[data-room-card] h3", { hasText: "Great hall" }).waitFor();
  assert.ok(await page.locator("#part-plans").isVisible(), "asking for a room opens the part it is in");
  assert.deepEqual(page.faults, []);
});

test("with reduced motion the model waits as a still, and the page still works", async () => {
  const page = await open("houses/hard-winter/", { reducedMotion: "reduce" });
  await page.getByRole("button", { name: "Floor plans and model" }).click();
  assert.equal(await page.locator(".model canvas").count(), 0);
  assert.equal(await page.locator(".model img").count(), 1);
  await page.getByRole("button", { name: "Open the model" }).click();
  await page.waitForSelector(".model.live canvas");
});

test("without JavaScript every house page still reads in full", async () => {
  const page = await open("houses/pightle-farm/", { javaScriptEnabled: false });
  for (const text of ["Good to know", "1.78 metres", "Drove is a demonstration. The houses are not for sale."]) {
    assert.ok(await page.getByText(text).first().isVisible(), text);
  }
});

test("another site can question the houses through the bridge, and learns nothing private", async () => {
  const page = await open("");
  const names = await page.evaluate(async () => {
    const found = [];
    const { registerActions } = await import("/bridge/bridge-actions.js");
    registerActions({ register: action => found.push([action.name, action.callerOrigins.join()]) });
    return found;
  });
  assert.deepEqual(names, [["search_houses", "*"], ["read_house", "*"], ["compare_houses", "*"]]);
});

test("when the network drops, the page says so and keeps its words", async () => {
  const page = await open("houses/lantern-house/");
  await page.context().setOffline(true);
  await page.getByText("You are offline").waitFor();
  await page.context().setOffline(false);
  await page.getByText("You are offline").waitFor({ state: "hidden" });
});

test("another site reads a house through the bridge, asks its assistant after a yes, and is refused what is private", async () => {
  const all = await together({ port: 4270 });
  try {
    const page = await open("", {});
    await page.goto(`${all.url}houses/snowline/`);
    await page.getByRole("button", { name: "Good to know" }).click();
    const link = page.locator("[data-second] a");
    await link.waitFor();
    await link.click();
    await page.waitForFunction(() => document.querySelector("#report h2")?.textContent === "Snowline");
    assert.ok(page.url().startsWith(all.adviser), "the adviser is on another address");
    assert.match(await page.locator("#report").innerText(), /says nothing on 4[\s\S]*How deep is the well/);
    await page.click("#try");
    await page.locator("#tried", { hasText: "Refused" }).waitFor();
    assert.match(await page.locator("#tried").innerText(), /not exposed to this caller/);
    await page.locator("#talk-note", { hasText: "No AI key" }).waitFor();

    const asked = [];
    page.on("request", request => { if (request.url().endsWith("/homes.network.json")) asked.push(request.url()); });
    await send(page, "Does The Weaver's House have a lift?");
    await page.locator('#ns-msgs [data-d="decline"]').click();
    await page.locator("#ns-msgs", { hasText: "Nothing was sent to Drove Homes" }).waitFor();
    assert.equal(asked.length, 0, "a no means that nothing was fetched");
    await send(page, "Does The Weaver's House have a lift?");
    await page.locator('#ns-msgs [data-d="allow"]').click();
    await page.locator("#ns-msgs", { hasText: "Drove Homes's own assistant says" }).waitFor();
    assert.match(await lastReply(page).innerText(), /No lift/);
    assert.equal(asked.length, 1);
    await send(page, "What should I ask about Quay Cottage?");
    await page.waitForFunction(() => document.querySelector("#report h2").textContent === "Quay Cottage");
    assert.deepEqual(page.faults, []);
    await page.context().close();
  } finally {
    all.servers.forEach(item => item.close());
  }
});

test("a site made by the community kit answers without a key", async () => {
  const all = await together({ port: 4290 });
  try {
    const page = await open("", {});
    await page.goto(all.kit);
    await page.locator("#ns-msgs", { hasText: "nothing is sent" }).waitFor();
    await send(page, "What is wrong with Quay Cottage?");
    await page.locator("#ns-msgs", { hasText: "The slipway floods at spring tides" }).waitFor();
    await send(page, "Does it have solar panels?");
    await page.locator("#ns-msgs", { hasText: "The record does not say" }).waitFor();
    assert.deepEqual(page.faults, []);
    await page.context().close();
  } finally {
    all.servers.forEach(item => item.close());
  }
});

test("the yearly cost is the sum of the bills beside it", async () => {
  const page = await open("houses/fallow-court/");
  await page.getByRole("button", { name: "Running costs" }).click();
  const sum = text => Number(text.replace(/\D/g, ""));
  const bills = (await page.locator(".keeping .sum").allInnerTexts()).map(sum);
  assert.equal(bills.reduce((a, b) => a + b, 0), sum(await page.locator(".keeping-sum").innerText()));
  await page.context().close();
});

test("a photograph that fails before the scripts arrive still leaves readable words", async () => {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  await context.route(/images\.unsplash\.com/, route => route.abort());
  const page = await context.newPage();
  for (const path of ["houses/lantern-house/", "houses/"]) {
    await page.goto(url + path);
    await page.waitForFunction(() => document.querySelector("main img").classList.contains("lost"));
  }
  await context.close();
});

test("on a phone a wide plan says that it slides, and stops fading once it has", async () => {
  const page = await open("houses/fallow-court/", { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await page.getByRole("button", { name: "Floor plans and model" }).click();
  const plan = page.locator(".plan-figure:visible").first();
  assert.ok(await plan.locator(".slide-hint").isVisible());
  await plan.evaluate(figure => { figure.scrollLeft = 80; });
  await page.waitForFunction(() => document.querySelector(".plan-figure.slid"));
  await page.context().close();
});

test("on a phone the assistant steps aside to show a room, and gives the page back", async () => {
  const page = await open("houses/tide-house/", { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await press(page, "office");
  await page.waitForSelector("#office[data-mode]");
  await send(page, "Show me the kitchen");
  await page.waitForFunction(() => document.querySelector("#office").hidden, null, { timeout: 15000 });
  await page.locator("[data-room-card] h3", { hasText: "Kitchen" }).waitFor();
  assert.equal(await page.locator("main").evaluate(part => part.inert), false);
  await page.context().close();
});

test("damaged or blocked storage costs the visitor their notes and nothing else", async () => {
  const damaged = () => {
    for (const store of [localStorage, sessionStorage]) {
      store.setItem("left-record", JSON.stringify({ entries: [{}], images: 4 }));
      store.setItem("private-brief", "[7]");
    }
  };
  const blocked = () => {
    for (const store of ["localStorage", "sessionStorage"]) Object.defineProperty(window, store, { get() { throw new DOMException("Blocked", "SecurityError"); } });
  };
  for (const harm of [damaged, blocked]) {
    const context = await browser.newContext();
    await context.addInitScript(harm);
    await context.route(/images\.unsplash\.com/, route => route.abort());
    const page = await context.newPage();
    const faults = [];
    page.on("pageerror", error => faults.push(error.message));
    await page.goto(`${url}find/`);
    await page.fill("[name=ceiling]", "15,000,000");
    await page.locator("[data-find-results] a.house").first().waitFor();
    await page.goto(`${url}about/#device`);
    await page.locator("[data-ledger] p").first().waitFor();
    assert.deepEqual(faults, [], harm.name);
    await context.close();
  }
});

test("a link that only looks like a page of this site is never fetched from another", async () => {
  const page = await open("");
  const asked = [];
  await page.exposeFunction("heard", address => asked.push(address));
  await page.evaluate(() => {
    const send = window.fetch;
    window.fetch = (input, options) => { window.heard(new URL(input?.url ?? input, location.href).host); return send(input, options); };
    const link = document.createElement("a");
    link.href = `${location.origin}//other.test/p/`;
    document.querySelector("main").append(link);
    link.click();
  });
  await page.waitForTimeout(1200);
  assert.ok(!asked.includes("other.test"), "the page asked another computer");
  assert.equal(new URL(page.url()).host, new URL(url).host);
  await page.context().close();
});

test("the server keeps its header file to itself, however it is asked for", async () => {
  for (const path of ["_headers", "%2f_headers", "_redirects", "%2f_redirects", "find/%2e%2e%2f_headers"]) assert.equal((await fetch(url + path)).status, 404, path);
});

test("a brief wiped in one tab is gone from every tab, and stays gone", async () => {
  const first = await open("find/");
  await first.locator("form[data-find] details summary").click();
  await first.check("[name=remember]");
  await first.fill("[name=ceiling]", "6,543,000");
  await first.fill("[name=reasons]", "We are selling because of the divorce");
  const second = await first.context().newPage();
  await second.goto(`${url}find/`);
  await second.locator("[data-find-results] a.house").first().waitFor();
  await first.locator("[data-find-clear]").click();
  await second.waitForFunction(() => !document.querySelector("[name=ceiling]").value);
  await second.locator("[name=wants]").first().check({ force: true });
  assert.doesNotMatch(await second.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }])), /6543000|divorce/);
  await first.context().close();
});

test("no page can be framed by another site, the missing page included, and the bridge still can", async () => {
  const policy = async path => (await fetch(url + path)).headers.get("content-security-policy");
  for (const path of ["", "find/", "no-such-page", "404.html", "index.html", "about/", "houses/tide-house/"]) assert.match(await policy(path), /frame-ancestors 'none'/, path);
  for (const path of ["bridge/action-bridge.html", "runtime/sandbox-worker.js"]) assert.doesNotMatch(await policy(path) ?? "", /frame-ancestors/, path);
  const { headers } = await fetch(`${url}%09/other.test/..%2f..%2ffind`, { redirect: "manual" });
  assert.equal(headers.get("location"), "/find/");
});

test("Find your house is never a dead end, and says what each house has", async () => {
  const page = await open("find/", { viewport: { width: 390, height: 844 } });
  await page.check('[name="places"][value="london"]', { force: true });
  await page.check('[name="wants"][value="stock"]', { force: true });
  assert.match(await page.locator(".found-note").first().innerText(), /Livestock, no\./);
  await page.fill('[name="ceiling"]', "300,000");
  assert.match(await page.locator(".found-head").innerText(), /No house fits all of that/);
  assert.equal(await page.locator("[data-find-results] a.house").count(), 3);
  assert.match(await page.locator(".found-note").first().innerText(), /above your ceiling/i);
  await page.click("[data-find-go]");
  await page.waitForFunction(() => document.querySelector(".found-head").getBoundingClientRect().top < innerHeight / 2);
  await page.context().close();
});

test("the rooms never slide under the model, and an enquiry ends with somewhere to go", async () => {
  const page = await open("houses/weavers-house/#plans", { viewport: { width: 1440, height: 900 } });
  await page.locator(".room-list").evaluate(list => list.scrollIntoView({ block: "end" }));
  const [stage, list] = await page.evaluate(() => [".stage", ".room-list"].map(name => document.querySelector(name).getBoundingClientRect().toJSON()));
  assert.ok(list.left >= stage.right, "the list stands beside the model");
  await press(page, "enquire");
  const form = page.locator("#enquire form");
  await form.locator('[name="date"]').evaluate(field => { field.value = field.min; });
  await form.locator('[name="name"]').fill("A Visitor");
  await form.locator('[name="email"]').fill("visitor@example.com");
  await form.locator('[type="submit"]').click();
  await page.locator("dialog[open] .act").last().click();
  await form.getByText("Recorded as DEMO-").waitFor();
  assert.equal(await form.locator(".pic img").count(), 1);
  await form.getByText("Ask about another house").click();
  assert.equal(await form.locator('[name="houseId"]').inputValue(), "");
  await page.context().close();
});

test("the sideways pair can be reached by keyboard, and the bar steps aside on a phone", async () => {
  const page = await open("", { viewport: { width: 1440, height: 900 } });
  await page.locator(".side-track > .house").last().focus();
  await page.waitForFunction(() => { const box = document.querySelector(".side-track > .house:last-child").getBoundingClientRect(); return box.left < innerWidth / 2 && box.top >= 0 && box.top < 100; });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => new Promise(done => { scrollTo(0, 1000); requestAnimationFrame(() => requestAnimationFrame(() => { scrollTo(0, 2000); done(); })); }));
  await page.waitForSelector(".bar.away", { state: "attached" });
  await page.evaluate(() => scrollTo(0, 1500));
  await page.waitForSelector(".bar:not(.away)");
  await page.context().close();
});

test("on a short screen the menu fits, and the sideways title is whole at each end", async () => {
  for (const [width, height] of [[1536, 695], [390, 844]]) {
    const page = await open("", { viewport: { width, height } });
    for (const end of [0, 1]) {
      await page.evaluate(end => {
        const box = document.querySelector("[data-sideways]");
        scrollTo(0, box.getBoundingClientRect().top + scrollY + end * (box.offsetHeight - innerHeight));
      }, end);
      await page.waitForTimeout(200);
      const [left, right, edge] = await page.evaluate(() => {
        const words = [...document.querySelectorAll(".side-stage > .headline > *")].map(word => { const range = document.createRange(); range.selectNodeContents(word); return range.getBoundingClientRect(); });
        return [Math.min(...words.map(box => box.left)), Math.max(...words.map(box => box.right)), document.querySelector(".side-stage").getBoundingClientRect().left];
      });
      assert.ok(left >= edge && right <= width, `${width} wide, end ${end}: ${left} to ${right}`);
    }
    {
      await page.setViewportSize({ width: Math.min(width, 990), height });
      await press(page, "menu");
      const over = await page.locator(".menu-words").evaluate(box => box.scrollHeight - box.clientHeight);
      assert.ok(over <= 0, `the menu is ${over}px too tall`);
    }
    await page.context().close();
  }
});
