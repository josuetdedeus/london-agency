// What the assistant can do on this page. The runtime offers each action to the agent as
// website_<name>. The rules live in js/agency.js and js/brief.js, never here.
import { SLOTS } from "./js/agency.js";
import { told } from "./js/brief.js";
import { state } from "./js/state.js";
import { readActions } from "./js/shared-reads.js";

const houses = await state.load();
const houseId = description => ({ type: "string", enum: houses.map(house => house.id), description });
const day = description => ({ type: "string", format: "date", description });
const none = { type: "object", properties: {}, additionalProperties: false };
const object = (required, properties) => ({ type: "object", additionalProperties: false, required, properties });

const currentPage = {
  name: "current_page",
  description: "Which house the visitor has open on this page, if any. Call it first when the visitor says \"it\", \"here\" or \"this house\" and has named no house. Changes nothing.",
  effect: "read",
  inputSchema: none,
  execute: () => {
    const house = state.agency.find(state.current());
    return house ? { ok: true, open: { id: house.id, name: house.name, label: "Demo, not for sale" } } : { ok: true, open: null, note: "No house is open. Ask which house the visitor means." };
  },
};

const matchBrief = {
  name: "match_brief",
  description: "Match the houses to the answers the visitor gave in Find your house, on the visitor's own device. Returns only the names that fit, public facts in their favour and one drawback each. It never returns the visitor's figures or reasons, and you must not guess at them. Call it when the visitor asks what suits them or mentions their answers or their brief.",
  effect: "read",
  inputSchema: none,
  execute: () => told(state.brief, state.houses),
};

const planDay = {
  name: "plan_viewing_day",
  description: "Put one to three houses of the same office into a sensible order for one day, with visiting times and estimated drives. Changes nothing and books nothing. Ask for a missing house or day.",
  effect: "read",
  inputSchema: object(["houseIds", "date"], {
    houseIds: { type: "array", items: houseId("A house id."), description: "One to three house ids, all London or all The West." },
    date: day("The day, YYYY-MM-DD."),
    start: { type: "string", description: "Start time as HH:MM. Leave out for 09:30." },
  }),
  execute: ({ houseIds, date, start }) => state.agency.planDay(houseIds, date, /^([01]\d|2[0-3]):[0-5]\d$/.test(start ?? "") ? start : undefined),
};

const openRoom = {
  name: "open_room",
  description: "Turn the page to a house, open its timber model at one room and return the room's facts. Get the room id from website_read_house first. Changes only what the visitor is looking at.",
  effect: "write",
  inputSchema: object(["houseId", "roomId"], { houseId: houseId("The house's id."), roomId: { type: "string", maxLength: 40, description: "The room's id from the house's record." } }),
  execute: ({ houseId, roomId }) => state.openRoom(houseId, roomId),
};

const requestViewing = {
  name: "request_viewing",
  description: "Request a demonstration viewing of one house. Call it only when the visitor asks for a viewing, and ask for any missing house, day, morning or afternoon, name or email. Never choose or invent them. The browser asks the visitor to confirm. Returns a reference and a note: say the note, because nothing is sent and no viewing is booked.",
  // "irreversible" makes the runtime wait for the visitor's yes. Never change it.
  effect: "irreversible",
  inputSchema: object(["houseId", "date", "slot", "name", "email"], {
    houseId: houseId("The house's id."),
    date: day("The day the visitor wants, YYYY-MM-DD."),
    slot: { type: "string", enum: [...SLOTS], description: "The time of day the visitor chose." },
    name: { type: "string", minLength: 1, maxLength: 80, description: "The name the visitor gave." },
    email: { type: "string", minLength: 1, maxLength: 120, description: "The email the visitor gave." },
    question: { type: "string", maxLength: 400, description: "A question to ask on the day, if the visitor has one." },
  }),
  execute: details => state.agency.requestViewing(details),
};

export function registerActions(actions) {
  for (const action of [...readActions(state.agency, houses), currentPage, matchBrief, planDay, openRoom, requestViewing]) {
    actions.register(action);
  }
}
