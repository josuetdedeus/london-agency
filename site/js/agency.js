// The agency's rules. No page code here, so the tests, the assistant, the shared bridge
// and the page itself all run the same thing.
import { measure, roomsOf, roomSize } from "./plan.js";

export const DEMO_LABEL = "Demo, not for sale";
export const SLOTS = ["morning", "afternoon"];
export const SILENT = "The record does not say";
export const VIEWING_NOTE = "This is a demonstration, so nothing is sent and no viewing is booked.";
/** A fixed demonstration rate, used only to sort houses priced in two currencies. */
export const DOLLARS_PER_POUND = 1.3;
export const OFFICES = { london: "London", west: "The West" };

const LAST_DAY = 90;
const CLOSED = ["12-25", "12-26", "01-01"];
const WORDS = {
  garden: "a garden", quiet: "a quiet setting", study: "a room to work in", parking: "parking on the property",
  land: "land", stepFree: "level access", modern: "a modern house", water: "water on or beside the land",
  listed: "legal protection as a listed building", attached: "shared walls", needsWork: "work to be done",
  remote: "a remote setting", winterRoad: "a hard road in winter", predators: "wolf or bear country", stock: "working livestock",
};

export const money = ({ amount, currency }) => new Intl.NumberFormat(currency === "GBP" ? "en-GB" : "en-US", { style: "currency", currency, maximumFractionDigits: 0 }).format(amount);
/** What a house costs to keep for a year: the lines on file, their sum, and what is left out of it. */
export function yearly(house) {
  const { lines, comesIn, notCounted, due } = house.keeping;
  const sum = amount => money({ amount, currency: house.price.currency });
  return {
    total: sum(lines.reduce((all, line) => all + line.amount, 0)),
    lines: lines.map(line => ({ ...line, amount: sum(line.amount) })),
    comesIn: comesIn && { ...comesIn, amount: sum(comesIn.amount) }, notCounted, due,
  };
}
/** The same, as two lines of the record. The date is the newest among the bills. */
function costs(house) {
  const { total, lines, comesIn, notCounted, due } = yearly(house);
  const date = house.keeping.lines.map(line => line.date).sort().at(-1);
  const low = text => text[0].toLowerCase() + text.slice(1);
  return [
    { label: "Yearly cost", value: `${total}, from bills on file. ${lines.map((line, i) => `${i ? low(line.label) : line.label}: ${line.amount}`).join("; ")}.${comesIn ? ` Coming in: ${comesIn.label}, ${comesIn.amount}.` : ""}${notCounted ? ` Not counted: ${low(notCounted)}` : ""}`, source: "Added up from the bills on file", date },
    { label: "Repairs due", value: due.join(" "), source: "Agency file", date: "2026-11" },
  ];
}
export const inPounds = ({ amount, currency }) => currency === "GBP" ? amount : amount / DOLLARS_PER_POUND;

/** Today's date in London as YYYY-MM-DD, whatever the visitor's own clock says. */
export function londonDate(now) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}
export function addDays(day, count) {
  const date = new Date(`${day}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + count);
  return date.toISOString().slice(0, 10);
}
export function dayInWords(day) {
  return new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${day}T12:00:00Z`));
}
/** Minutes as people say them: "45 minutes", "2 hours 5 minutes". */
export function timeInWords(minutes) {
  const [hours, rest] = [Math.floor(minutes / 60), minutes % 60];
  return [hours && `${hours} ${hours === 1 ? "hour" : "hours"}`, rest && `${rest} minutes`].filter(Boolean).join(" ");
}
/** "2026-08" as "August 2026". */
export const monthInWords = date => /^\d{4}-\d{2}/.test(date ?? "") ? new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${date.slice(0, 7)}-15T12:00:00Z`)) : date;
const realDay = day => typeof day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(day) && !Number.isNaN(Date.parse(day)) && addDays(day, 0) === day;

/** Straight-line distance in miles. */
export function miles([lat1, lon1], [lat2, lon2]) {
  const rad = Math.PI / 180;
  const a = Math.sin(((lat2 - lat1) * rad) / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(((lon2 - lon1) * rad) / 2) ** 2;
  return 7917.5 * Math.asin(Math.sqrt(a));
}

/** When the sun sets at a place on a day, in minutes after midnight on that place's own clock. */
export function sunset([lat, lon], date, zone) {
  const rad = Math.PI / 180;
  const noon = new Date(`${date}T12:00:00Z`);
  const year = (2 * Math.PI * (Math.floor((noon - Date.UTC(noon.getUTCFullYear(), 0, 0)) / 864e5) - 81)) / 364;
  const tilt = 23.45 * Math.sin(year);
  const drift = 9.87 * Math.sin(2 * year) - 7.53 * Math.cos(year) - 1.5 * Math.sin(year);
  const half = Math.acos((Math.cos(90.83 * rad) - Math.sin(lat * rad) * Math.sin(tilt * rad)) / (Math.cos(lat * rad) * Math.cos(tilt * rad))) / rad;
  const [hour, minute] = new Intl.DateTimeFormat("en-GB", { timeZone: zone, hour: "2-digit", minute: "2-digit" }).format(noon).split(":").map(Number);
  return Math.round(720 - 4 * lon - drift + 4 * half + (hour * 60 + minute - 720));
}
const ZONES = { london: "Europe/London", west: "America/Denver" };

/** Two houses lose their road in winter. This says whether a day falls in that time. */
export function overSnow(house, date) {
  const closed = house.overSnow;
  const day = date.slice(5);
  return closed && (day >= closed.from || day <= closed.to) ? { miles: closed.miles, minutes: Math.ceil((15 + closed.miles * 6) / 5) * 5 } : null;
}

const refuse = (reason, field) => ({ ok: false, reason, ...(field && { field }) });

export class Agency {
  constructor(houses, now = () => new Date()) {
    this.houses = houses;
    this.now = now;
    this.requests = [];
  }

  find(id) {
    return this.houses.find(house => house.id === id);
  }

  /** The short public entry for a house. */
  entry(house) {
    const size = measure(house);
    return {
      id: house.id, name: house.name, label: DEMO_LABEL, office: OFFICES[house.office], place: house.place,
      type: house.type, period: house.period, price: money(house.price), bedrooms: size.bedrooms,
      bathrooms: size.bathrooms, floorArea: house.office === "west" ? `${size.squareFeet.toLocaleString("en-US")} sq ft` : `${size.squareMetres} sq m`,
      ...(house.acres && { acres: house.acres }), inOneLine: house.line,
      ...(house.office === "west" && { winterRoad: house.facts.find(fact => fact.key === "winter").value }),
      levelAccess: house.facts.find(fact => fact.key === "access")?.value ?? SILENT,
      yearlyCost: `${yearly(house).total}, from bills on file${house.keeping.notCounted ? ". Insurance is not among them" : ""}`,
      drawback: house.worth[0].text,
    };
  }

  viewingDays() {
    const today = londonDate(this.now());
    let firstDay = addDays(today, 1);
    while (CLOSED.includes(firstDay.slice(5))) firstDay = addDays(firstDay, 1);
    return { today, todayInWords: dayInWords(today), firstDay, lastDay: addDays(today, LAST_DAY), slots: SLOTS };
  }

  search(filters = {}) {
    const { office, region, minBedrooms, minAcres, maxPrice, minPrice, room, currency = "GBP" } = filters;
    if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
      return refuse("The lowest price is above the highest price.", "minPrice");
    }
    const pounds = amount => inPounds({ amount, currency });
    const houses = this.houses.filter(house =>
      (!office || house.office === office)
      && (!region || house.region === region)
      && (minBedrooms === undefined || measure(house).bedrooms >= minBedrooms)
      && (minAcres === undefined || (house.acres ?? 0) >= minAcres)
      && (!room || roomsOf(house).some(item => item.name.toLowerCase().includes(room.trim().toLowerCase())))
      && (maxPrice === undefined || inPounds(house.price) <= pounds(maxPrice))
      && (minPrice === undefined || inPounds(house.price) >= pounds(minPrice))
      && ["garden", "quiet", "study", "parking", "land", "stepFree", "modern", "water", "stock"].every(key => !filters[key] || house.traits[key])
      && ["listed", "attached", "needsWork", "remote", "winterRoad", "predators"].every(key => filters[key] === undefined || Boolean(house.traits[key]) === filters[key]));
    return { ok: true, count: houses.length, houses: houses.map(house => this.entry(house)) };
  }

  /** Everything the agency holds on one house. */
  record(id) {
    const house = this.find(id);
    if (!house) {
      return refuse("There is no house with that id.", "houseId");
    }
    const imperial = house.office === "west";
    return {
      ok: true,
      ...this.entry(house),
      tenure: house.tenure,
      description: house.intro,
      history: house.history,
      facts: [...house.facts, ...(house.papers ?? []), ...costs(house)].map(({ label, value, source, date }) => ({ label, value, source, date })),
      worthKnowing: house.worth.map(({ text, source, date }) => ({ text, source, date })),
      rooms: roomsOf(house).filter(room => !["stair", "void"].includes(room.kind)).map(room => ({ id: room.id, name: room.name, floor: room.level, size: roomSize(room, imperial), note: room.note })),
      neighbourhood: house.neighbourhood,
      throughTheYear: Object.entries(house.seasons ?? {}).map(([season, { text, source, date }]) => ({ season, text, source, date })),
      ifNotHere: `${SILENT}. Offer to ask at the viewing.`,
    };
  }

  compare(firstId, secondId) {
    const [a, b] = [this.find(firstId), this.find(secondId)];
    if (!a || !b) {
      return refuse("There is no house with that id.", a ? "secondId" : "firstId");
    }
    if (a === b) {
      return refuse("Choose two different houses.", "secondId");
    }
    const [x, y] = [this.entry(a), this.entry(b)];
    const plain = (value, key) => typeof value === "number" ? value.toLocaleString("en-GB") : value ?? (key === "acres" ? "Under an acre" : SILENT);
    const rows = [["Price", "price"], ["Place", "place"], ["Built", "period"], ["Type", "type"], ["Bedrooms", "bedrooms"], ["Bathrooms", "bathrooms"], ["Floor area", "floorArea"], ["Acres", "acres"]]
      .map(([label, key]) => ({ label, first: plain(x[key], key), second: plain(y[key], key), same: x[key] === y[key] }));
    // The papers a buyer sets side by side. The two countries keep different ones, so a pair may lack a line.
    const line = (house, test) => this.record(house.id).facts.find(fact => test.test(fact.label))?.value.replace(/\.$/, "") ?? SILENT;
    rows.push(...[
      ["Tenure", house => house.tenure], ["Yearly cost", house => this.entry(house).yearlyCost], ["Repairs due", house => house.keeping.due.join(" ").replace(/\.$/, "")],
      ["Heating", house => line(house, /^heating/i)], ["Tax", house => line(house, /^(council|property) tax/i)], ["Level access", house => line(house, /^level access/i)],
      a.office === "london" && b.office === "london" && ["Listing", house => line(house, /^listing/i)], a.office === "london" && b.office === "london" && ["Energy rating", house => line(house, /^energy/i)],
      a.office === "west" && b.office === "west" && ["Winter road", house => line(house, /^winter road/i)], a.office === "west" && b.office === "west" && ["Water rights", house => line(house, /^water rights/i)],
      a.office === "west" && b.office === "west" && ["Mineral rights", house => line(house, /^mineral/i)],
      ["Drainage", house => line(house, /^(drainage|septic)/i)], ["Last sold", house => line(house, /^last sold/i)], ["Why it is for sale", house => line(house, /^why it is/i)],
    ].filter(Boolean).map(([label, get]) => ({ label, first: get(a), second: get(b), same: get(a) === get(b), paper: true })));
    const only = (one, other) => Object.keys(WORDS).filter(key => one.traits[key] && !other.traits[key]).map(key => WORDS[key]);
    return {
      ok: true, houses: [x, y], rows,
      onlyFirst: only(a, b), onlySecond: only(b, a),
      firstDrawbacks: a.worth.map(item => item.text), secondDrawbacks: b.worth.map(item => item.text),
    };
  }

  /** Put up to three houses of one office into a sensible order for one day. */
  planDay(ids, date, start = "09:30") {
    const houses = [...new Set(ids)].map(id => this.find(id));
    if (houses.includes(undefined)) {
      return refuse("There is no house with that id.", "houseIds");
    }
    if (houses.length < 1 || houses.length > 3) {
      return refuse("Choose between one and three houses for a day.", "houseIds");
    }
    if (new Set(houses.map(house => house.office)).size > 1) {
      return refuse("London and The West need separate trips.", "houseIds");
    }
    const day = this.checkDay(date);
    if (!day.ok) {
      return day;
    }
    const orders = houses.length < 3 ? [houses, [...houses].reverse()] : [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]].map(o => o.map(i => houses[i]));
    const length = order => order.slice(1).reduce((sum, house, i) => sum + miles(order[i].coords, house.coords), 0);
    const best = orders.reduce((a, b) => length(b) < length(a) ? b : a);
    const [hour, minute] = start.split(":").map(Number);
    let clock = hour * 60 + minute;
    const time = value => `${String(Math.floor(value / 60)).padStart(2, "0")}:${String(Math.round(value % 60)).padStart(2, "0")}`;
    const stops = [];
    const snowy = houses.filter(house => overSnow(house, date));
    const late = [];
    const dark = [];
    best.forEach((house, i) => {
      if (i) {
        // Roads bend, so a third is added to the straight line. City miles are slow miles.
        const far = miles(best[i - 1].coords, house.coords) * 1.33;
        const city = best[i - 1].region === "London" && house.region === "London";
        const slow = house.office === "west" && /-(11|12|01|02|03)-/.test(date) ? 1.25 : 1;
        const drive = Math.ceil(((city ? 12 + far * 4.5 : 8 + far * 1.45) * slow) / 5) * 5;
        stops.push({ kind: "drive", from: time(clock), minutes: drive, miles: Math.round(far) });
        clock += drive;
      }
      const snow = overSnow(house, date);
      if (snow) {
        stops.push({ kind: "snow", from: time(clock), ...snow, way: "in" });
        clock += snow.minutes;
      }
      const stay = house.office === "west" ? 120 : 60;
      if (clock > sunset(house.coords, date, ZONES[house.office])) {
        dark.push({ house, at: clock });
      }
      stops.push({ kind: "house", from: time(clock), to: time(clock + stay), id: house.id, name: house.name, label: DEMO_LABEL, place: house.place, bring: this.bring(house, date) });
      clock += stay;
      if (clock > sunset(house.coords, date, ZONES[house.office]) + 15) {
        late.push(house);
      }
      if (snow) {
        stops.push({ kind: "snow", from: time(clock), ...snow, way: "out" });
        clock += snow.minutes;
      }
    });
    if (dark.length) {
      const { house, at } = dark.at(-1);
      const down = sunset(house.coords, date, ZONES[house.office]);
      // The latest start that reaches the last house in daylight, if anybody would get up for it.
      const soonest = Math.floor((hour * 60 + minute - (at - down)) / 15) * 15;
      const early = soonest >= 7 * 60 && `start by ${time(soonest)}`;
      const leave = houses.length > 1 && `leave ${dark.map(item => item.house.name).join(" and ")} for another day`;
      const advice = [leave, early].filter(Boolean).join(", or ") || "choose a longer day";
      return refuse(`The sun sets at about ${time(down)} that day, and you would not reach ${house.name} until ${time(at)}. ${advice[0].toUpperCase()}${advice.slice(1)}.`, "houseIds");
    }
    const warnings = [
      snowy.length > 1 && `${snowy.map(house => house.name).join(" and ")} both need a snowmobile on that day. See them on separate days.`,
      late.length && `The sun sets at about ${time(sunset(late[0].coords, date, ZONES[late[0].office]))}, so part of ${late[0].name} would be seen in the dark. Start earlier, or leave a house out.`,
      !late.length && clock > 18 * 60 && "This runs past six in the evening. Consider a second day.",
    ].filter(Boolean);
    return {
      ok: true, date, day: dayInWords(date), stops, ends: time(clock),
      warning: warnings.join(" ") || null,
      note: "Driving times are estimates worked out from straight-line distances, not from a live map.",
    };
  }

  /** One practical thing to know before a visit, from the house's own record. */
  bring(house, date) {
    const month = Number(date.slice(5, 7));
    if (overSnow(house, date)) {
      return this.travel(house, date);
    }
    if (house.traits.winterRoad && (month >= 11 || month <= 4)) {
      return `Winter road: ${house.facts.find(fact => fact.key === "winter").value}`;
    }
    if (house.office === "west") {
      return "Bring boots. Most of the visit is outdoors.";
    }
    return house.traits.attached ? "Wear flat shoes for the stairs." : "Allow time for the garden.";
  }

  /** What a visitor must know about the road on the day they choose. */
  travel(house, date) {
    const snow = overSnow(house, date);
    return snow ? `The road is closed to cars on that day. The last ${snow.miles} miles are by snowmobile, about ${snow.minutes} minutes each way. Dress for it.` : null;
  }

  checkDay(date) {
    const { firstDay, lastDay } = this.viewingDays();
    if (!realDay(date)) {
      return refuse("Please choose a day.", "date");
    }
    if (CLOSED.includes(date.slice(5)) && date <= lastDay && date >= this.viewingDays().today) {
      return refuse(`${dayInWords(date)} is a public holiday and no viewings are held. Please choose another day.`, "date");
    }
    if (date < firstDay || date > lastDay) {
      return refuse(`Viewings can be requested from ${dayInWords(firstDay)} to ${dayInWords(lastDay)}.`, "date");
    }
    return { ok: true };
  }

  /** Check a viewing request in full without storing it. */
  checkViewing({ houseId, date, slot, name, email, question } = {}) {
    const house = this.find(houseId);
    if (!house) {
      return refuse("Please choose a house.", "houseId");
    }
    const day = this.checkDay(date);
    if (!day.ok) {
      return day;
    }
    if (!SLOTS.includes(slot)) {
      return refuse("Please choose morning or afternoon.", "slot");
    }
    const who = String(name ?? "").trim();
    if (!who || who.length > 80) {
      return refuse(who ? "That name is too long. Please use 80 characters or fewer." : "Please give your name.", "name");
    }
    const address = String(email ?? "").trim();
    if (address.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) {
      return refuse("Please give an email address, such as name@example.com.", "email");
    }
    const ask = String(question ?? "").trim();
    if (ask.length > 400) {
      return refuse("Please keep the question under 400 characters.", "question");
    }
    if (this.requests.some(item => item.houseId === houseId && item.date === date && item.slot === slot && item.email.toLowerCase() === address.toLowerCase())) {
      return refuse("You have already requested this viewing.");
    }
    return { ok: true, viewing: { houseId, house: house.name, label: DEMO_LABEL, date, day: dayInWords(date), slot, name: who, email: address, ...(ask && { question: ask }), ...(overSnow(house, date) && { travel: this.travel(house, date) }) } };
  }

  requestViewing(input) {
    const check = this.checkViewing(input);
    if (!check.ok) {
      return check;
    }
    const request = { reference: `DEMO-${String(this.requests.length + 1).padStart(3, "0")}`, ...check.viewing, note: VIEWING_NOTE };
    this.requests.push(request);
    return { ok: true, request };
  }
}
