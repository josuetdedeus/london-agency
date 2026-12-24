// The three things the assistant can do. agent-manifest.json loads this module, and the
// runtime offers each action to the agent as website_<name>. No business rules here: they
// live in js/agency.js. Import js/page.js by the URL index.html uses (no ?v= query), or
// the assistant gets a second copy of the page's state.
import { Agency, SLOTS } from "./js/agency.js";
import { HOMES } from "./js/homes.js";
import { Page } from "./js/page.js";

const IDS = HOMES.map(home => home.id);
const homeId = description => ({ type: "string", enum: IDS, description });
const price = description => ({ type: "integer", minimum: 0, maximum: 100000000, description });

const searchHomes = {
  name: "search_homes",
  description: "Search the demo homes. Every filter is optional; leave them all out to read every home. Returns each match with its id, label, price, area, type, bedrooms, bathrooms, floor area, outdoor space and step-free access, plus today's date in London and the days and times a viewing can be requested. Call it before answering about homes or dates, and again in each turn that needs them. Changes nothing on the page.",
  effect: "read",
  inputSchema: {
    type: "object",
    additionalProperties: false,
    properties: {
      area: { type: "string", enum: Agency.areas(), description: "London area. For any other area, leave this out and say there is no home there." },
      type: { type: "string", enum: [...new Set(HOMES.map(home => home.type))], description: "Kind of home." },
      minPrice: price("Lowest price in whole pounds."),
      maxPrice: price("Highest price in whole pounds."),
      minBedrooms: { type: "integer", minimum: 0, maximum: 20, description: "Fewest bedrooms." },
      outdoorSpace: { type: "boolean", description: "True for only homes with outdoor space." },
      stepFree: { type: "boolean", description: "True for only homes with step-free access." },
    },
  },
  execute: filters => ({
    ...Page.current.agency.search(filters),
    viewingDays: Page.current.agency.viewingDays(),
  }),
};

const compareHomes = {
  name: "compare_homes",
  description: "Compare exactly two different demo homes, fact by fact, with the price difference. Call it when the visitor asks to compare two homes, with ids from website_search_homes. Changes nothing on the page.",
  effect: "read",
  inputSchema: {
    type: "object",
    additionalProperties: false,
    required: ["firstId", "secondId"],
    properties: {
      firstId: homeId("The first home's id."),
      secondId: homeId("The second home's id. It must differ from the first."),
    },
  },
  execute: ({ firstId, secondId }) => Page.current.agency.compare(firstId, secondId),
};

const requestViewing = {
  name: "request_viewing",
  description: "Request a demo viewing of one home. Call it only when the visitor asks for a viewing. First ask for any missing home, date, morning or afternoon, name or email; never choose or invent them. In the turn you call it, first call website_search_homes for today's date and the days allowed. The browser asks the visitor to confirm. Returns a reference and a note: say the note, because nothing is sent and no real viewing is booked.",
  // "irreversible" makes the runtime wait for the visitor's yes. Never change it.
  effect: "irreversible",
  inputSchema: {
    type: "object",
    additionalProperties: false,
    required: ["homeId", "date", "slot", "name", "email"],
    properties: {
      homeId: homeId("The home's id from website_search_homes."),
      date: { type: "string", format: "date", description: "The day the visitor wants, YYYY-MM-DD." },
      slot: { type: "string", enum: [...SLOTS], description: "The time of day the visitor chose." },
      name: { type: "string", minLength: 1, maxLength: 100, description: "The name the visitor gave." },
      email: { type: "string", minLength: 1, maxLength: 150, description: "The email the visitor gave." },
    },
  },
  execute: details => Page.current.requestViewing(details),
};

export function registerActions(actions) {
  for (const action of [searchHomes, compareHomes, requestViewing]) {
    actions.register(action);
  }
}
