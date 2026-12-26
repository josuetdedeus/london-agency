// The three public reads, for this page's assistant and for other sites' assistants.
export function reads(listings) {
  const id = description => ({ type: "string", enum: listings.records.map(record => record.id), description });
  return [
    {
      name: "search_properties", effect: "read",
      description: "Search this agency's properties. Every filter is optional. Returns id, name, status, place, price and features. Changes nothing.",
      inputSchema: {
        type: "object", additionalProperties: false, properties: {
          words: { type: "string", maxLength: 100, description: "Words to look for in the name, place, summary or features." },
          maxPrice: { type: "integer", minimum: 1, maximum: 1000000000000, description: "Highest price, whole units. Give the currency too." },
          currency: { type: "string", enum: [...new Set(listings.records.map(record => record.price.currency))], description: "Currency of maxPrice." },
          minBedrooms: { type: "integer", minimum: 0, maximum: 50, description: "Fewest bedrooms." },
          ...(listings.tags.length && { has: { type: "array", items: { type: "string", enum: listings.tags }, description: "Features a property must have." } }),
        },
      },
      execute: filters => listings.search(filters),
    },
    {
      name: "read_property", effect: "read",
      description: "Read one property's whole record: price, sourced facts and what is worth knowing against it. Call it before you state any fact. Changes nothing.",
      inputSchema: { type: "object", additionalProperties: false, required: ["propertyId"], properties: { propertyId: id("The property's id from website_search_properties.") } },
      execute: ({ propertyId }) => listings.read(propertyId),
    },
    {
      name: "compare_properties", effect: "read",
      description: "Set two different properties side by side, drawbacks included. Changes nothing.",
      inputSchema: { type: "object", additionalProperties: false, required: ["firstId", "secondId"], properties: { firstId: id("The first property's id."), secondId: id("The second property's id.") } },
      execute: ({ firstId, secondId }) => listings.compare(firstId, secondId),
    },
  ];
}
