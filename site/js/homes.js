// The demo homes. This is the only place their facts live: the page and the assistant
// both read them from here. Every home is made up and none is for sale.

export const DEMO_LABEL = "Demo, not for sale";

export const HOMES = Object.freeze([
  {
    id: "hackney-flat",
    name: "Garden flat, Hackney",
    area: "Hackney",
    type: "flat",
    price: 475000,
    bedrooms: 1,
    bathrooms: 1,
    floorAreaSqM: 48,
    outdoorSpace: "Private garden",
    stepFree: true,
    summary: "Placeholder text for a one-bedroom ground-floor flat.",
  },
  {
    id: "walthamstow-house",
    name: "Terraced house, Walthamstow",
    area: "Walthamstow",
    type: "house",
    price: 725000,
    bedrooms: 3,
    bathrooms: 2,
    floorAreaSqM: 96,
    outdoorSpace: "Private garden",
    stepFree: false,
    summary: "Placeholder text for a three-bedroom terraced house.",
  },
  {
    id: "greenwich-flat",
    name: "Top-floor flat, Greenwich",
    area: "Greenwich",
    type: "flat",
    price: 560000,
    bedrooms: 2,
    bathrooms: 1,
    floorAreaSqM: 67,
    outdoorSpace: "None",
    stepFree: false,
    summary: "Placeholder text for a two-bedroom top-floor flat.",
  },
].map(Object.freeze));
