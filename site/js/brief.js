// The private brief. It is read here, in the visitor's browser, and nowhere else. Only
// told() ever reaches the assistant, and the page shows the visitor exactly what it says.
import { inPounds } from "./agency.js";
import { measure } from "./plan.js";

export const STORE = "private-brief";
export const PLACES = { london: "London", country: "English countryside", montana: "Montana", wyoming: "Wyoming" };
const REGIONS = { london: "London", country: "English countryside", montana: "Montana", wyoming: "Wyoming" };
export const WANTS = {
  garden: "A garden", land: "Land", water: "Water on or beside it", quiet: "Quiet", study: "A room to work in",
  parking: "Room for cars", stepFree: "Level access", old: "An old house", modern: "A modern house", stock: "Working livestock",
};
export const AVOID = {
  listed: "Listed building rules", attached: "Shared walls", needsWork: "Work to be done", remote: "Being remote",
  winterRoad: "A road that closes in winter", predators: "Wolves or bears nearby",
};
// Said only as a public fact about the house. Level access is held back, because it could
// say something about the visitor's health.
const FACT = {
  garden: "has a garden", land: "has land", water: "has water on or beside it", quiet: "is quiet", study: "has a room to work in",
  parking: "has room for cars", old: "is an old house", modern: "is a modern house", stock: "carries working livestock",
};

const has = (house, want) => want === "old" ? house.built < 1920 : Boolean(house.traits[want]);

/** Clean whatever the form or the browser's store gives. */
export function readBrief(raw = {}) {
  const number = value => {
    const digits = Number(String(value ?? "").replace(/[^\d.]/g, ""));
    return Number.isFinite(digits) && digits > 0 ? digits : null;
  };
  const list = (value, allowed) => (Array.isArray(value) ? value : []).filter(key => Object.hasOwn(allowed, key));
  const text = value => String(value ?? "").slice(0, 1200).trim();
  return {
    ceiling: number(raw.ceiling), currency: raw.currency === "USD" ? "USD" : "GBP",
    bedrooms: number(raw.bedrooms), places: list(raw.places, PLACES), wants: list(raw.wants, WANTS), avoid: list(raw.avoid, AVOID),
    reasons: text(raw.reasons), other: text(raw.other),
  };
}

export const isEmpty = brief => !brief.ceiling && !brief.bedrooms && !brief.places.length && !brief.wants.length && !brief.avoid.length && !brief.reasons && !brief.other;

/** Weigh every house against the brief. For the visitor's own page only. */
export function weigh(brief, houses) {
  return houses.map(house => {
    const against = [];
    if (brief.ceiling && inPounds(house.price) > inPounds({ amount: brief.ceiling, currency: brief.currency })) {
      against.push("above your ceiling");
    }
    if (brief.places.length && !brief.places.some(place => REGIONS[place] === house.region)) {
      against.push("outside the places you chose");
    }
    if (brief.bedrooms && measure(house).bedrooms < brief.bedrooms) {
      against.push("too few bedrooms");
    }
    if (brief.wants.includes("stepFree") && !house.traits.stepFree) {
      against.push("no level access");
    }
    for (const key of brief.avoid) {
      if (house.traits[key]) {
        against.push(AVOID[key].toLowerCase());
      }
    }
    const wants = brief.wants.filter(want => want !== "stepFree");
    const met = wants.filter(want => has(house, want));
    const missed = wants.filter(want => !has(house, want));
    return { id: house.id, out: against.length > 0, against, met, missed, score: met.length - missed.length * 1.5 };
  }).sort((a, b) => Number(a.out) - Number(b.out) || b.score - a.score || a.against.length - b.against.length);
}

/** What the assistant is told: the houses that fit, and public facts about them. */
export function told(brief, houses) {
  if (isEmpty(brief)) {
    return { ok: false, reason: "There is no private brief yet. The visitor can write one on the Private Brief page. Do not ask for private figures in the chat." };
  }
  const fits = weigh(brief, houses).filter(item => !item.out).slice(0, 4);
  return {
    ok: true,
    matches: fits.map(item => {
      const house = houses.find(one => one.id === item.id);
      return {
        id: house.id, name: house.name, label: "Demo, not for sale", place: house.place,
        because: item.met.map(want => `It ${FACT[want]}.`),
        drawback: house.worth[0].text,
      };
    }),
    note: fits.length
      ? "Matched on the visitor's own device. Their figures and reasons were not shared with you. Do not guess or ask about them."
      : "No house fits the whole brief. The page shows the visitor why. Do not ask for their figures.",
  };
}

const MONEY = /(?:[£$€]\s?\d[\d,.]*\s?(?:k|m|bn|mil|million|thousand)?\b)|(?:\b\d[\d,.]*\s?(?:k|m|mil|million|thousand|grand)\b)|(?:\b\d{1,3}(?:,\d{3}){1,3}\b\s?(?:pounds|dollars|gbp|usd)?)|(?:\b\d+(?:\.\d+)?\s?(?:pounds|dollars|gbp|usd|quid)\b)|(?:\b\d{6,9}\b)/gi;
const LIFE = /\b(?:my|our|his|her|their)\s+(?:budget|ceiling|limit|divorce|inheritance|salary|income|bonus|net worth|savings|trust|diagnosis|illness|separation)\b|\b(?:can|could|can't|cannot)\s+afford\b|\b(?:going|been) through (?:a |my )?divorce\b/gi;

const digits = text => String(text).replace(/(\d)[,\s](?=\d{3}\b)/g, "$1");
/** The ways a visitor or a model might write one figure. */
function spellings(amount) {
  const out = [String(amount)];
  if (amount >= 1e6) {
    const m = String(Number((amount / 1e6).toFixed(3)));
    out.push(`${m}m`, `${m} m`, `${m}million`, `${m} million`, `${m} mil`);
  }
  if (amount >= 1000) {
    out.push(`${amount / 1000}k`);
  }
  return out;
}
/** Four words in a row from something the visitor wrote in private. */
function phrases(text) {
  const words = text.toLowerCase().match(/[\p{L}\p{N}']+/gu) ?? [];
  return words.slice(0, -3).map((_, i) => words.slice(i, i + 4).join(" "));
}

/** Parts of the private brief that appear in a text. Empty means none of it is there. */
export function leaks(text, brief) {
  const plain = digits(text).toLowerCase();
  const loose = (plain.match(/[\p{L}\p{N}']+/gu) ?? []).join(" ");
  const found = [];
  if (brief.ceiling && spellings(brief.ceiling).some(form => new RegExp(`(^|[^\\d.])${form.replace(".", "\\.")}(?![\\d])`).test(plain))) {
    found.push("your ceiling");
  }
  if (phrases(brief.reasons).some(phrase => loose.includes(phrase))) {
    found.push("your reasons");
  }
  if (phrases(brief.other).some(phrase => loose.includes(phrase))) {
    found.push("your other notes");
  }
  return found;
}

/** What in a chat message looks private, so the page can ask before it is sent. */
export function looksPrivate(text, brief) {
  const found = [...(String(text).match(MONEY) ?? []), ...(String(text).match(LIFE) ?? [])].map(part => part.trim());
  return [...new Set([...found, ...leaks(text, brief)])];
}
