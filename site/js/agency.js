// The agency's rules: searching, comparing and requesting a viewing. No page code here,
// so the page, the assistant and the tests all share one set of rules. An operation that
// refuses returns {ok: false, reason, field} and changes nothing.
import { DEMO_LABEL, HOMES } from "./homes.js";

export const SLOTS = ["morning", "afternoon"];
export const VIEWING_NOTE = "Demo only: nothing is sent to anyone and no real viewing is booked.";
const LAST_VIEWING_DAY = 90;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const refuse = (reason, field) => ({ ok: false, reason, field });
const isGiven = value => value !== undefined && value !== null && value !== "";

export function money(pounds) {
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
    maximumFractionDigits: 0,
  }).format(pounds);
}

/** Today's date in London as YYYY-MM-DD, wherever the visitor is. */
export function londonDate(now) {
  const parts = {};
  for (const { type, value } of new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/London", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(now)) {
    parts[type] = value;
  }
  return `${parts.year}-${parts.month}-${parts.day}`;
}

/** Add days to a YYYY-MM-DD date. It works in UTC, so clock changes cannot shift the day. */
export function addDays(date, days) {
  const day = new Date(`${date}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() + days);
  return day.toISOString().slice(0, 10);
}

/** True for a real calendar date written as YYYY-MM-DD, so 2027-02-30 is refused. */
function isDate(text) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    return false;
  }
  const day = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(day.getTime()) && day.toISOString().slice(0, 10) === text;
}

/** Write a YYYY-MM-DD date in words, such as "Monday, 15 February 2027". */
export function dayInWords(date) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC", weekday: "long", day: "numeric", month: "long", year: "numeric",
  }).format(new Date(`${date}T00:00:00Z`));
}

/** One home as plain data, always with its demo label. */
export function describeHome(home) {
  return {
    id: home.id,
    label: DEMO_LABEL,
    name: home.name,
    area: home.area,
    type: home.type,
    price: money(home.price),
    bedrooms: home.bedrooms,
    bathrooms: home.bathrooms,
    floorArea: `${home.floorAreaSqM} sq m`,
    outdoorSpace: home.outdoorSpace,
    stepFreeAccess: home.stepFree ? "Yes" : "No",
    summary: home.summary,
  };
}

const COMPARED = {
  price: "Price",
  area: "Area",
  type: "Type",
  bedrooms: "Bedrooms",
  bathrooms: "Bathrooms",
  floorArea: "Floor area",
  outdoorSpace: "Outdoor space",
  stepFreeAccess: "Step-free access",
};

export class Agency {
  /**
   * :param now: Returns the current time. Tests pass a fixed one.
   */
  constructor(now = () => new Date()) {
    this.now = now;
    this.requests = [];
  }

  static find(id) {
    return HOMES.find(home => home.id === id) || null;
  }

  static areas() {
    return [...new Set(HOMES.map(home => home.area))];
  }

  /** The days a viewing can be requested for, worked out fresh each time. */
  viewingDays() {
    const today = londonDate(this.now());
    return {
      today,
      todayInWords: dayInWords(today),
      firstDay: addDays(today, 1),
      lastDay: addDays(today, LAST_VIEWING_DAY),
      slots: [...SLOTS],
    };
  }

  /** Find homes. Every filter is optional; with none, all homes match. */
  search(filters = {}) {
    const { area, type, minPrice, maxPrice, minBedrooms, outdoorSpace, stepFree } = filters;
    if (isGiven(minPrice) && isGiven(maxPrice) && minPrice > maxPrice) {
      return refuse("The lowest price is above the highest price.", "minPrice");
    }
    const homes = HOMES.filter(home =>
      (!isGiven(area) || home.area === area)
      && (!isGiven(type) || home.type === type)
      && (!isGiven(minPrice) || home.price >= minPrice)
      && (!isGiven(maxPrice) || home.price <= maxPrice)
      && (!isGiven(minBedrooms) || home.bedrooms >= minBedrooms)
      && (!outdoorSpace || home.outdoorSpace !== "None")
      && (!stepFree || home.stepFree));
    return { ok: true, count: homes.length, totalHomes: HOMES.length, homes: homes.map(describeHome) };
  }

  /** Compare two different homes, one row per fact. */
  compare(firstId, secondId) {
    const first = Agency.find(firstId);
    const second = Agency.find(secondId);
    if (!first || !second) {
      return refuse("Choose two homes from the list.", first ? "secondId" : "firstId");
    }
    if (first === second) {
      return refuse("Choose two different homes to compare.", "secondId");
    }
    const homes = [describeHome(first), describeHome(second)];
    const gap = second.price - first.price;
    return {
      ok: true,
      homes,
      rows: Object.entries(COMPARED).map(([key, label]) => ({
        label,
        first: String(homes[0][key]),
        second: String(homes[1][key]),
        same: homes[0][key] === homes[1][key],
      })),
      priceDifference: gap === 0
        ? "Both homes have the same price."
        : `${gap > 0 ? second.name : first.name} costs ${money(Math.abs(gap))} more.`,
    };
  }

  /**
   * Check a viewing request without making it. The confirmation dialog shows this result,
   * so the visitor sees exactly what would be stored.
   */
  checkViewing(details) {
    const home = Agency.find(details.homeId);
    if (!home) {
      return refuse("Choose a home from the list.", "homeId");
    }
    const date = String(details.date ?? "").trim();
    if (!isDate(date)) {
      return refuse("Give the date as a real day, written YYYY-MM-DD.", "date");
    }
    const days = this.viewingDays();
    if (date < days.firstDay || date > days.lastDay) {
      return refuse(`Choose a day from ${dayInWords(days.firstDay)} to ${dayInWords(days.lastDay)}.`, "date");
    }
    if (!SLOTS.includes(details.slot)) {
      return refuse("Choose morning or afternoon.", "slot");
    }
    const name = String(details.name ?? "").trim();
    if (!name || name.length > 80) {
      return refuse("Give a name of up to 80 characters.", "name");
    }
    const email = String(details.email ?? "").trim();
    if (!EMAIL.test(email) || email.length > 120) {
      return refuse("Give an email address, such as name@example.com.", "email");
    }
    const repeat = this.requests.some(request => request.homeId === home.id && request.date === date
      && request.slot === details.slot && request.email.toLowerCase() === email.toLowerCase());
    if (repeat) {
      return refuse("You have already requested this viewing.", "date");
    }
    return {
      ok: true,
      viewing: {
        homeId: home.id,
        home: home.name,
        label: DEMO_LABEL,
        date,
        day: dayInWords(date),
        slot: details.slot,
        name,
        email,
      },
    };
  }

  /** Store a viewing request in page memory. Call it only after the visitor confirms. */
  requestViewing(details) {
    const check = this.checkViewing(details);
    if (!check.ok) {
      return check;
    }
    const request = {
      reference: `DEMO-${String(this.requests.length + 1).padStart(3, "0")}`,
      ...check.viewing,
      note: VIEWING_NOTE,
    };
    this.requests.push(request);
    return { ok: true, request: { ...request } };
  }
}
