// The three public reads. This page's assistant uses them, and so may any other site's,
// through bridge/bridge-actions.js. They return only what the public pages show.
import { SILENT } from "./agency.js";

export function readActions(agency, houses) {
  const houseId = description => ({ type: "string", enum: houses.map(house => house.id), description });
  const yes = description => ({ type: "boolean", description });
  const count = description => ({ type: "integer", minimum: 0, maximum: 1000000000, description });
  return [
    {
      name: "search_houses",
      description: `Search the twenty demonstration houses in London, the English countryside, Montana and Wyoming. Every filter is optional; leave them all out for every house. Returns id, name, label, place, price, size and one line each, with the days a viewing may be requested. Changes nothing.`,
      effect: "read",
      inputSchema: {
        type: "object", additionalProperties: false,
        properties: {
          office: { type: "string", enum: ["london", "west"], description: "london for England, west for Montana and Wyoming." },
          region: { type: "string", enum: [...new Set(houses.map(house => house.region))], description: "One region only." },
          minBedrooms: count("Fewest bedrooms."), minAcres: count("Fewest deeded acres."),
          minPrice: count("Lowest price, whole units."), maxPrice: count("Highest price, whole units."),
          currency: { type: "string", enum: ["GBP", "USD"], description: "Currency of the prices given. GBP when left out." },
          room: { type: "string", maxLength: 30, description: "A kind of room, in the singular, such as library, studio or tack room." },
          garden: yes("Only houses with a garden."), stepFree: yes("Only houses with level access."), water: yes("Only houses with water on or beside the land."),
          quiet: yes("Only quiet settings."), parking: yes("Only houses with room for cars."), study: yes("Only houses with a room to work in."), modern: yes("Only modern houses."), stock: yes("Only houses with working livestock."),
          winterRoad: yes("False for only houses whose road stays open all winter, true for only those that are hard to reach."), predators: yes("False for only houses outside wolf and bear country, true for only those in it."), listed: yes("False for only houses that are not listed buildings, true for only those that are."),
        },
      },
      execute: filters => ({ ...agency.search(filters), viewingDays: agency.viewingDays() }),
    },
    {
      name: "read_house",
      description: `Read one house's whole record: price, tenure, history, dated and sourced facts, rooms with sizes, what is worth knowing against it, and the neighbourhood. Call it before you state any fact about a house. If the record lacks something, say "${SILENT}" and offer to ask at the viewing. Changes nothing.`,
      effect: "read",
      inputSchema: { type: "object", additionalProperties: false, required: ["houseId"], properties: { houseId: houseId("The house's id from website_search_houses.") } },
      execute: ({ houseId }) => agency.record(houseId),
    },
    {
      name: "compare_houses",
      description: "Set two different houses side by side: facts, what only one of them has, and the drawbacks of each. Changes nothing.",
      effect: "read",
      inputSchema: { type: "object", additionalProperties: false, required: ["firstId", "secondId"], properties: { firstId: houseId("The first house's id."), secondId: houseId("The second house's id. It must differ.") } },
      execute: ({ firstId, secondId }) => agency.compare(firstId, secondId),
    },
  ];
}
