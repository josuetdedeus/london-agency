// What this site shares with other sites' assistants: three reads of the public records.
// Each runs in a hidden frame on this site's origin with a fresh copy of the records. It
// cannot see a visitor's private brief, chat, kept houses or viewing requests.
import { Agency } from "../js/agency.js";
import { readActions } from "../js/shared-reads.js";

const { houses } = await (await fetch(new URL("../houses.json", import.meta.url))).json();

export function registerActions(actions) {
  for (const action of readActions(new Agency(houses), houses)) {
    // Any site may read these, because every fact in them is already on the public pages.
    actions.register({ ...action, availability: "bridge", callerOrigins: ["*"] });
  }
}
