// The agency's rules and the private brief, with no browser and no assistant.
import assert from "node:assert/strict";
import test from "node:test";
import { read } from "./globals.mjs";
import { Agency, SILENT, sunset } from "../site/js/agency.js";
import { isEmpty, leaks, looksPrivate, readAmount, readBrief, told, weigh } from "../site/js/brief.js";
import { Ledger } from "../site/js/ledger.js";
import { findDay, lookUp, ReadingClerk } from "../site/js/reader.js";

const { houses } = JSON.parse(read("houses.json"));
const agency = new Agency(houses, () => new Date("2027-01-05T12:00:00Z"));
const viewing = (changes = {}) => ({ houseId: "tide-house", date: "2027-01-19", slot: "morning", name: "Sam Lee", email: "sam@example.com", ...changes });

test("search holds to every filter, in either currency", () => {
  assert.equal(agency.search().count, 20);
  assert.equal(agency.search({ office: "west" }).count, 10);
  const dollars = agency.search({ maxPrice: 6500000, currency: "USD" }).houses.map(house => house.id);
  const pounds = agency.search({ maxPrice: 5000000, currency: "GBP" }).houses.map(house => house.id);
  assert.deepEqual(dollars, pounds, "the demonstration rate is 1.3");
  for (const { id } of agency.search({ winterRoad: false, office: "west" }).houses) {
    assert.equal(Boolean(agency.find(id).traits.winterRoad), false);
  }
  assert.equal(agency.search({ minPrice: 9, maxPrice: 1 }).ok, false);
});

test("a record carries sources, dates and drawbacks, and says what to do when silent", () => {
  for (const { id } of houses) {
    const record = agency.record(id);
    assert.equal(record.label, "Demo, not for sale");
    assert.ok(record.worthKnowing.length >= 3, id);
    assert.deepEqual(record.throughTheYear.map(note => note.season), ["winter", "spring", "summer", "autumn"], id);
    for (const item of [...record.facts, ...record.worthKnowing]) {
      assert.ok(item.source && /^\d{4}-\d{2}$/.test(item.date), `${id}: ${JSON.stringify(item)}`);
    }
    assert.match(record.ifNotHere, new RegExp(SILENT));
  }
  assert.equal(agency.record("mayfair").ok, false);
});

test("a day of viewings is ordered, timed and kept to one office", () => {
  const plan = agency.planDay(["old-place", "hard-winter", "timber-section"], "2027-03-10", "08:00");
  assert.equal(plan.ok, true);
  assert.equal(plan.stops.filter(stop => stop.kind === "house").length, 3);
  assert.match(plan.stops[0].bring, /road/i);
  assert.equal(agency.planDay(["old-place", "tide-house"], "2027-02-10").ok, false);
  assert.equal(agency.planDay([], "2027-02-10").ok, false);
  assert.equal(agency.planDay(["old-place"], "2027-02-30").ok, false);
  assert.match(new Agency(houses, () => new Date("2026-12-20T12:00:00Z")).checkDay("2026-12-25").reason, /public holiday/);
});

test("a viewing request is refused for each missing or broken part", () => {
  for (const change of [{ houseId: "mayfair" }, { date: "2027-01-05" }, { date: "2027-04-06" }, { date: "19/01/2027" }, { slot: "night" }, { name: "  " }, { name: "x".repeat(81) }, { email: "sam" }, { email: `${"a".repeat(120)}@b.co` }, { question: "x".repeat(401) }]) {
    assert.equal(agency.checkViewing(viewing(change)).ok, false, JSON.stringify(change).slice(0, 60));
  }
  assert.equal(agency.requestViewing(viewing()).request.reference, "DEMO-001");
  assert.equal(agency.requestViewing(viewing()).ok, false, "the same request twice");
});

const brief = readBrief({ ceiling: "£6,000,000", currency: "GBP", bedrooms: 3, places: ["london", "country"], wants: ["garden", "stepFree"], avoid: ["listed"], reasons: "We are leaving after a long illness in the family", other: "No house where anyone famous lived" });

test("what the assistant is told holds no figure, reason, note or rejected house", () => {
  const { ceiling, reasons, other } = brief;
  const text = JSON.stringify(told(brief, houses));
  assert.deepEqual(leaks(text, brief), []);
  for (const secret of [String(ceiling), "6,000,000", "6m", reasons, other, "illness", "famous", "ceiling", "budget", "level access", "listed"]) {
    assert.ok(!text.toLowerCase().includes(secret.toLowerCase()), secret);
  }
  const out = weigh(brief, houses).filter(item => item.out);
  out.forEach(item => assert.ok(!text.includes(`"${item.id}"`), item.id));
  assert.equal(told(readBrief({}), houses).ok, false);
});

test("what is said about a house is the same whatever the visitor ticked", () => {
  const plain = told(readBrief({ places: ["country"] }), houses).matches;
  const picky = told(readBrief({ places: ["country"], wants: ["quiet", "old", "study"], reasons: "Nobody knows yet that we are going" }), houses).matches;
  for (const match of picky) {
    const same = plain.find(item => item.id === match.id);
    if (same) assert.deepEqual(match, same);
  }
  assert.ok(picky.some(match => plain.some(item => item.id === match.id)));
});

test("the brief form survives broken and hostile input", () => {
  for (const raw of [undefined, {}, { ceiling: "NaN", places: "london", wants: ["__proto__", "constructor", "garden"], avoid: null }, { ceiling: -5, bedrooms: "lots" }]) {
    const clean = readBrief(raw);
    assert.ok(clean.wants.every(want => want === "garden"));
    assert.equal(clean.ceiling === null || clean.ceiling > 0, true);
  }
  assert.ok(isEmpty(readBrief({ ceiling: "none" })));
  assert.equal(readBrief({ reasons: "x".repeat(9000) }).reasons.length, 1200);
});

test("private figures in a chat message are caught, and ordinary questions are not", () => {
  for (const text of ["We can go to £4.2m", "my budget is tight", "up to 6 million dollars", "around 750k", "we could afford it", "after my divorce", "I have 3,500,000 pounds", "leaving after a long illness", "about two million to spend", "we are divorcing", "my wife left me", "one and a half million at most", "max 4.2 mill", "my dad has dementia", "I lost my job in march", "I am hiding this purchase from my wife", "nobody knows we are selling", "my mother can no longer manage the stairs", "7 200 000 at most", "up to 900 000", "about 6.500.000"]) {
    assert.ok(looksPrivate(text, brief).length, text);
  }
  for (const text of ["Which houses have three bedrooms?", "Has The Tide House ever flooded?", "What happened in the 2021 fire?", "Is the road open in January 2027?", "Compare Hard Winter Ranch and The Old Place", "Do the nine thousand books stay?", "Does the wall have 2 million bricks?", "Are all 4,180 acres deeded?", "Has one family kept the house since 1802?", "Do the owners keep the horses away from the road?", "Who looks after the place?", "Did the owner lose the lease?"]) {
    assert.deepEqual(looksPrivate(text, brief), [], text);
  }
});

test("a price is read however it is written, or not at all", () => {
  for (const [text, amount] of [["£6,000,000", 6e6], ["4 500 000", 4.5e6], ["4.500.000", 4.5e6], ["4.5m", 4.5e6], ["$9 million", 9e6], ["four million", 4e6], ["four and a half million", 4.5e6], ["half a million", 5e5], ["750k", 7.5e5], ["4", null], ["lots", null], ["-5000000", null], ["", null]]) {
    assert.equal(readAmount(text), amount, text);
  }
});

test("no house is called quiet when its own record says otherwise", () => {
  for (const house of houses.filter(item => item.traits.quiet)) {
    assert.doesNotMatch(house.worth.map(item => item.text).join(" "), /\b(?:party boats|jets|piano|Schools at both ends|Underground runs)\b/, house.name);
  }
});

test("the ledger finds the brief in what was typed, and is not fooled by a public price", () => {
  const price = readBrief({ ceiling: 8400000 });
  const body = (user, tool) => JSON.stringify({ messages: [{ role: "user", content: user }, { role: "tool", content: tool }] });
  assert.deepEqual(Ledger.found(body("Tell me about it", "The Tide House costs £8,400,000"), price), []);
  assert.deepEqual(Ledger.found(body("I can pay 8.4m", ""), price), ["your ceiling"]);
  assert.deepEqual(Ledger.found(body("hello", "leaving after a long illness"), brief), ["your reasons"]);
});

test("every question printed on a house's page has its own lines, and each is really in the record", () => {
  for (const house of houses) {
    const record = agency.record(house.id);
    const turn = [{ tool_calls: [{ function: { name: "website_read_house", arguments: "{}" } }] }];
    const clerk = new ReadingClerk({ houses, today: () => "2027-01-05", current: () => house.id });
    house.questions.forEach((question, i) => {
      assert.ok(house.answers[i].length, question);
      const reply = clerk.answer(`About ${house.name}: ${question}`, { content: JSON.stringify(record) }, turn);
      assert.equal(reply.split("\n\n").length, house.answers[i].length + 1, `${house.name}: ${question}`);
    });
  }
});

test("the reading clerk answers every suggested question from the record, or says it is silent", () => {
  let silent = 0;
  for (const house of houses) {
    for (const question of house.questions) {
      const lines = lookUp(agency.record(house.id), question);
      silent += lines.length ? 0 : 1;
      const all = JSON.stringify(agency.record(house.id));
      lines.forEach(line => assert.ok(line.from, question) || assert.ok(all.includes(line.text.split(/: |\. /).filter(part => part.length > 6).at(-1).slice(-16).replaceAll("\"", "\\\"")), line.text));
    }
  }
  assert.equal(silent, 0, "no suggested question should meet a silent record");
  assert.deepEqual(lookUp(agency.record("tide-house"), "What colour is the postman's bicycle?"), []);
});

test("a question with one right line gets that line, and nothing near it", () => {
  const ask = (id, question) => {
    const result = agency.record(id);
    const turn = [{ tool_calls: [{ function: { name: "website_read_house", arguments: "{}" } }] }];
    return new ReadingClerk({ houses, today: () => "2027-01-05", current: () => id }).answer(question, { content: JSON.stringify(result) }, turn);
  };
  assert.match(ask("fallow-court", "How much does it cost to heat?"), /Wood pellets and electricity: £16,300 a year/);
  assert.doesNotMatch(ask("fallow-court", "How much does it cost to heat?"), /guide price/);
  assert.match(ask("hard-winter", "Do the mineral rights convey?"), /Mineral rights: Half/);
  assert.match(ask("sallow-hall", "What did it sell for last time?"), /Last sold: 2008/);
  assert.match(ask("marsh-rectory", "Is there an EPC?"), /Energy rating/);
  assert.match(ask("marsh-rectory", "How many AUMs come with it?"), /The record does not say/);
  assert.match(ask("marsh-rectory", "How much is it?"), /guide price is £4,850,000/);
});

test("every house has the page a solicitor asks for, with a source and a date on each line", () => {
  for (const house of houses) {
    assert.equal(house.papers.length, house.id === "hard-winter" ? 14 : 8, house.name);
    house.papers.forEach(item => assert.ok(item.value && item.source && /^2026-\d\d$/.test(item.date), `${house.name}: ${item.label}`));
  }
});

test("a day of viewings knows the light and the roads", () => {
  const at = new Agency(houses, () => new Date("2027-01-05T10:00:00Z"));
  const winter = at.planDay(["lodgepole", "small-hours"], "2027-03-10", "08:00");
  assert.match(winter.warning, /both need a snowmobile/);
  assert.equal(winter.stops.filter(stop => stop.kind === "snow").length, 4);
  const dark = at.planDay(["sallow-hall", "marsh-rectory", "pightle-farm"], "2027-01-14", "11:00");
  assert.equal(dark.ok, false);
  assert.match(dark.reason, /The sun sets at about 1[56]:\d\d that day, and you would not reach .* until 1[678]:\d\d\. Leave .* for another day, or start by \d\d:\d\d\.$/);
  const by = dark.reason.match(/start by (\d\d:\d\d)/)[1];
  assert.equal(at.planDay(["sallow-hall", "marsh-rectory", "pightle-farm"], "2027-01-14", by).ok, true, "the start it offers must work");
  assert.doesNotMatch(at.planDay(["hard-winter", "lodgepole", "cottonwood"], "2027-01-14").reason, /start by/);
  assert.equal(at.planDay(["marsh-rectory"], "2027-01-14").warning, null);
  const asked = { slot: "morning", name: "Ada Bell", email: "ada@example.com" };
  assert.match(at.checkViewing({ ...asked, houseId: "lodgepole", date: "2027-01-14" }).viewing.travel, /closed to cars/);
  assert.equal(at.checkViewing({ ...asked, houseId: "sage-flat", date: "2027-01-14" }).viewing.travel, undefined);
  // Familiar sunset times, to within six minutes. They catch a wrong clock or a wrong sign.
  const near = (value, clock) => assert.ok(Math.abs(value - clock) <= 6, `${value} is not near ${clock}`);
  near(sunset([51.5, -0.12], "2027-01-14", "Europe/London"), 16 * 60 + 17);
  near(sunset([45.68, -111.04], "2027-01-14", "America/Denver"), 17 * 60 + 5);
  near(sunset([51.5, -0.12], "2027-06-21", "Europe/London"), 21 * 60 + 21);
});

test("days are read the usual ways", () => {
  assert.equal(findDay("on 12 February", "2027-01-05"), "2027-02-12");
  assert.equal(findDay("March 3rd, 2027", "2027-01-05"), "2027-03-03");
  assert.equal(findDay("2027-02-01 please", "2027-01-05"), "2027-02-01");
  assert.equal(findDay("on 2 January", "2027-01-05"), "2028-01-02");
  assert.equal(findDay("soon", "2027-01-05"), null);
});

test("the sentence on both home pages is true of told()", () => {
  const words = "Your budget and your reasons stay on your own device, and the assistant is told only which houses match.";
  for (const page of ["index.html", "west/index.html"]) assert.ok(read(page).includes(words), page);
  const brief = readBrief({ ceiling: "9,123,456", currency: "GBP", places: ["country"], reasons: "The lease on Orchard Street ends in June", other: "My sister has the dog" });
  const given = told(brief, houses);
  assert.deepEqual(Object.keys(given).sort(), ["matches", "note", "ok"]);
  assert.ok(given.matches.length > 0 && given.matches.length <= 4);
  for (const match of given.matches) {
    const house = houses.find(item => item.id === match.id);
    // Each match is the same whoever asks: a public record, and nothing about the visitor.
    assert.deepEqual(Object.keys(match).sort(), ["about", "drawback", "facts", "id", "label", "name", "place"]);
    assert.deepEqual([match.about, match.drawback, match.place], [house.line, house.worth[0].text, house.place]);
  }
  assert.deepEqual(leaks(JSON.stringify(given), brief), []);
  assert.doesNotMatch(JSON.stringify(given), /9.?123|Orchard|sister/);
});
