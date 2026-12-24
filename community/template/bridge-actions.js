// What other sites' assistants may ask: the public reads, on a fresh copy of the records.
import { Listings } from "../listings.js";
import { reads } from "../reads.js";

const { records } = await (await fetch(new URL("../listings.json", import.meta.url))).json();

export function registerActions(actions) {
  reads(new Listings(records)).forEach(action => actions.register({ ...action, availability: "bridge", callerOrigins: ["*"] }));
}
