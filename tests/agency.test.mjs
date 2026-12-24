// The agency's rules: searching, comparing, viewing requests and dates.
import assert from "node:assert/strict";
import test from "node:test";
import { addDays, Agency, londonDate } from "../site/js/agency.js";
import { DEMO_LABEL, HOMES } from "../site/js/homes.js";

const NOW = () => new Date("2027-01-05T12:00:00Z");
const ids = result => result.homes.map(home => home.id);
const VALID = { homeId: "hackney-flat", date: "2027-01-06", slot: "morning", name: "Sam Lee", email: "sam@example.com" };

test("there are three homes and every one is labelled", () => {
  assert.equal(HOMES.length, 3);
  assert.equal(DEMO_LABEL, "Demo, not for sale");
  for (const home of new Agency(NOW).search().homes) {
    assert.equal(home.label, "Demo, not for sale");
  }
});

test("each search filter works, on both sides of its limit", () => {
  const agency = new Agency(NOW);
  assert.deepEqual(ids(agency.search({})), ["hackney-flat", "walthamstow-house", "greenwich-flat"]);
  assert.deepEqual(ids(agency.search({ area: "Greenwich" })), ["greenwich-flat"]);
  assert.deepEqual(ids(agency.search({ type: "flat" })), ["hackney-flat", "greenwich-flat"]);
  assert.deepEqual(ids(agency.search({ maxPrice: 560000 })), ["hackney-flat", "greenwich-flat"]);
  assert.deepEqual(ids(agency.search({ maxPrice: 559999 })), ["hackney-flat"]);
  assert.deepEqual(ids(agency.search({ maxPrice: 0 })), []);
  assert.deepEqual(ids(agency.search({ minPrice: 560000 })), ["walthamstow-house", "greenwich-flat"]);
  assert.deepEqual(ids(agency.search({ minPrice: 560001 })), ["walthamstow-house"]);
  assert.deepEqual(ids(agency.search({ minBedrooms: 2 })), ["walthamstow-house", "greenwich-flat"]);
  assert.deepEqual(ids(agency.search({ outdoorSpace: true })), ["hackney-flat", "walthamstow-house"]);
  assert.deepEqual(ids(agency.search({ outdoorSpace: false })).length, 3);
  assert.deepEqual(ids(agency.search({ stepFree: true })), ["hackney-flat"]);
  assert.deepEqual(ids(agency.search({ minBedrooms: 2, maxPrice: 600000 })), ["greenwich-flat"]);
  assert.equal(agency.search({ minPrice: 2, maxPrice: 1 }).ok, false);
});

test("comparing shows both homes and the price difference, in either order", () => {
  const agency = new Agency(NOW);
  const result = agency.compare("hackney-flat", "greenwich-flat");
  assert.deepEqual(ids(result), ["hackney-flat", "greenwich-flat"]);
  assert.equal(result.priceDifference, "Top-floor flat, Greenwich costs £85,000 more.");
  assert.equal(agency.compare("greenwich-flat", "hackney-flat").priceDifference, result.priceDifference);
  assert.deepEqual(result.rows[0], { label: "Price", first: "£475,000", second: "£560,000", same: false });
  assert.equal(result.rows.find(row => row.label === "Bathrooms").same, true);
  assert.equal(agency.compare("hackney-flat", "hackney-flat").ok, false);
  assert.equal(agency.compare("hackney-flat", "nope").field, "secondId");
  assert.equal(agency.compare("nope", "hackney-flat").field, "firstId");
});

test("a viewing request is checked in full, then stored once", () => {
  const agency = new Agency(NOW);
  const refused = {
    homeId: [undefined, "nope"],
    date: [undefined, "", "6 January", "2027-02-30", "2027-01-05", "2027-01-04", "2027-04-06"],
    slot: [undefined, "evening"],
    name: [undefined, "   ", "x".repeat(81)],
    email: [undefined, "sam", "sam@example", "a b@example.com", `${"x".repeat(120)}@example.com`],
  };
  for (const [field, values] of Object.entries(refused)) {
    for (const value of values) {
      const result = agency.requestViewing({ ...VALID, [field]: value });
      assert.equal(result.ok, false, `${field} ${value}`);
      assert.equal(result.field, field);
    }
  }
  assert.equal(agency.requests.length, 0);
  // The first and last days allowed are both accepted.
  assert.equal(agency.checkViewing({ ...VALID, date: "2027-04-05" }).ok, true);
  const made = agency.requestViewing({ ...VALID, name: "  Sam Lee ", email: " sam@example.com " });
  assert.equal(made.request.reference, "DEMO-001");
  assert.equal(made.request.name, "Sam Lee");
  assert.equal(made.request.email, "sam@example.com");
  assert.equal(made.request.day, "Wednesday, 6 January 2027");
  assert.equal(made.request.label, "Demo, not for sale");
  assert.match(made.request.note, /nothing is sent/);
  assert.equal(agency.requestViewing({ ...VALID, email: "SAM@example.com" }).ok, false);
  assert.equal(agency.requests.length, 1);
});

test("dates follow London, across midnight, clock changes and leap days", () => {
  assert.equal(londonDate(new Date("2027-06-30T23:30:00Z")), "2027-07-01");
  assert.equal(londonDate(new Date("2027-01-05T23:30:00Z")), "2027-01-05");
  assert.equal(addDays("2027-03-27", 2), "2027-03-29");
  assert.equal(addDays("2028-02-28", 1), "2028-02-29");
});
