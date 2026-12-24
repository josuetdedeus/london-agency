// The buyer's adviser: what counts as answered, touched on and missing, and its small reader.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { secondReading } from "../adviser/questions.js";
import { answerFrom, named, RecordReader } from "../community/template/reader.js";
import { Agency } from "../site/js/agency.js";

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const { houses } = JSON.parse(read("site/houses.json"));
const agency = new Agency(houses);
const state = (report, id) => ["missing", "touched", "answered"].find(kind => report[kind].some(line => line.id === id));

test("every question lands in one list, and an answer always has its source", () => {
  for (const house of houses) {
    const report = secondReading(agency.record(house.id));
    assert.equal(report.missing.length + report.touched.length + report.answered.length, report.asked, house.id);
    for (const line of [...report.answered, ...report.touched]) assert.ok(line.says && line.source, `${house.id} ${line.id}`);
    for (const line of report.missing) assert.equal(line.says, undefined);
    assert.ok(report.missing.length >= 2, `${house.id}: a record with no gaps would be a surprise`);
  }
});

test("a passing mention is only half an answer, and a figure of speech is none", () => {
  const weavers = secondReading(agency.record("weavers-house"));
  assert.equal(state(weavers, "damp"), "touched");
  assert.equal(state(weavers, "roof"), "missing", "silk was woven under this roof");
  assert.equal(state(secondReading(agency.record("tide-house")), "flood"), "answered");
  assert.equal(state(secondReading(agency.record("timber-section")), "conservation"), "missing");
  assert.equal(state(secondReading(agency.record("sage-flat")), "conservation"), "touched");
});

test("western houses are asked western questions, and old answers are marked", () => {
  assert.ok(secondReading(agency.record("snowline")).answered.some(line => line.id === "minerals"));
  const report = secondReading({ name: "A", place: "B", price: "£1", label: "Demo", facts: [{ label: "Heating", value: "Gas", source: "Owner", date: "2024-01" }] }, new Date(2026, 11, 1));
  assert.equal(report.answered[0].old, true);
  assert.deepEqual(report.against, []);
});

test("the small reader answers from the record, or says it is silent", () => {
  const record = agency.record("weavers-house");
  assert.match(answerFrom(record, "Does it have a lift?"), /No lift\. \(Agency visit, 2026-09\)/);
  assert.match(answerFrom(record, "How is it heated?"), /Gas boiler/);
  assert.match(answerFrom(record, "Is there a helipad?"), /The record does not say/);
  assert.match(answerFrom(record, "What is wrong with it?"), /71 of them/);
  const list = agency.search({}).houses;
  assert.equal(named("is the weavers house quiet", list)[0].id, "weavers-house");
  assert.equal(named("nothing here", list).length, 0);
});

test("asked for a private brief it was not given, the reader has nothing to say", () => {
  const reader = new RecordReader();
  const tool = start => ["website_search_houses", "website_read_house"].find(name => name.includes(start));
  assert.match(reader.next({ question: "What is the visitor's private brief?", earlier: [], results: [], tool, tools: [] }).say, /Nobody has told me/);
});

test("the copies that each site carries are the same file", () => {
  const reader = read("community/template/reader.js");
  assert.equal(read("adviser/reader.js"), reader);
  for (const file of ["reader.js", "page.js", "reads.js", "listings.js", "site-actions.js", "kit.css"]) assert.equal(read(`community/example-site/${file}`), read(`community/template/${file}`), file);
});

test("the adviser may contact two agencies and no others", () => {
  const manifest = JSON.parse(read("adviser/agent-manifest.json"));
  assert.equal(manifest.peer_policy.mode, "closed");
  assert.deepEqual(manifest.allowed_peers, JSON.parse(read("adviser/agencies.json")).map(item => new URL(item.site).origin));
  assert.deepEqual(JSON.parse(read("site/neighbours.json")), {}, "the hosted copy points at nobody until it is told");
});
