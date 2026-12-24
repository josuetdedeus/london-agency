// What this page's assistant can do. All of it only reads.
import { Listings } from "./listings.js";
import { reads } from "./reads.js";

const { records } = await (await fetch(new URL("listings.json", import.meta.url))).json();
const listings = new Listings(records);

export function registerActions(actions) {
  reads(listings).forEach(action => actions.register(action));
  actions.register({
    name: "match_brief", effect: "read",
    description: "Match the properties to the visitor's private brief, on their own device. Returns the names that fit and one drawback each, never the visitor's figures or reasons.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    execute: () => listings.match(globalThis.privateBrief?.()),
  });
}
