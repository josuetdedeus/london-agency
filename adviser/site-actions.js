// What this page's assistant can do. Both only read, and both go through the other
// agency's own bridge, where they appear in the list on the page.
import { agencies, agency } from "./agencies.js";
import { secondReading } from "./questions.js";

const which = { type: "string", enum: agencies.map(item => item.id), description: "The agency: homes, the one with twenty houses, or agency for Harbour & Fell." };
const line = ({ ask, says, source, date }) => ({ ask, ...(says && { recordSays: says, source, date }) });

export function registerActions(actions) {
  actions.register({
    name: "list_houses", effect: "read",
    description: "List the houses that both agencies publish: id, agency, name, place, price and status. Changes nothing.",
    inputSchema: { type: "object", additionalProperties: false, properties: {} },
    execute: async () => {
      const lists = await Promise.all(agencies.map(async item => (await item.houses().catch(() => [])).map(house => ({ ...house, agency: item.id }))));
      return { ok: true, houses: lists.flat() };
    },
  });
  actions.register({
    name: "second_reading", effect: "read",
    description: "Read one house's record at its agency, check it against the questions a careful buyer asks, and show the report on the page. Returns what is missing, what is only touched on, what is answered with sources and dates, and the drawbacks. Changes nothing.",
    inputSchema: {
      type: "object", additionalProperties: false, required: ["agency", "houseId"],
      properties: { agency: which, houseId: { type: "string", maxLength: 80, description: "The house's id from website_list_houses." } },
    },
    execute: async ({ agency: id, houseId }) => {
      const at = agency(id);
      if (!(await at.houses()).some(house => house.id === houseId)) return { ok: false, reason: "There is no house with that id at that agency." };
      const report = globalThis.showReading ? await globalThis.showReading(id, houseId) : secondReading(await at.record(houseId));
      return { ok: true, name: report.name, place: report.place, price: report.price, label: report.label, agency: at.name, link: at.link(houseId), questionsAsked: report.asked, missing: report.missing.map(line), touchedOn: report.touched.map(line), answered: report.answered.map(line), worthKnowing: report.against };
    },
  });
}
