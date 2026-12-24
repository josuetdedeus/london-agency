// The reading clerk: answers without any AI provider. It stands in for the model inside
// the official runtime, so the network's own instructions, tools, limits and confirmation
// step all still apply. It looks things up in the houses' records and never composes facts.
import { DOLLARS_PER_POUND, SILENT } from "./agency.js";

const STOP = new Set("a an and are as at be been but by can could did do does for from had has have how i if in is it its me my of on or our please should so tell that the their them there they this to us was we were what when where which who why will with would you your about any some house home place much many get got like am im it's what's there's really just know want need also here live lives living ever every never come comes take takes bad good wrong serious often problem year years happen happens happened mean could keep reach yours long close make made let lets one two".split(" "));
const ALIKE = [
  ["roof", "lantern", "leak", "leaks", "lead", "tiles", "slips"], ["damp", "wet"], ["heating", "heated", "warm", "cold", "winter", "boiler", "stove", "insulation"],
  ["road", "drive", "plow", "plowed", "plough", "snow", "access", "january", "winter"], ["hospital", "doctor", "clinic", "emergency"],
  ["airport", "airstrip", "airfield", "fly", "jet", "jets", "plane", "air", "loud", "noise"], ["wolf", "wolves", "bear", "bears", "grizzly", "predators", "calves"],
  ["water", "irrigation", "rights", "ditch", "creek", "river", "stream"], ["lease", "leased", "allotment", "leases", "blm"], ["deeded", "acres", "acreage", "land"],
  ["parking", "garage", "car", "cars"], ["listed", "listing", "consent", "windows", "permission", "planning", "change"], ["garden", "plot", "yard", "orchard", "outside", "outdoor", "terrace"], ["head", "headroom", "ceiling", "beams", "beam", "low", "duck", "upstairs"], ["fish", "fishing", "trout", "river", "bank", "water"], ["power", "electricity", "grid", "solar", "generator"], ["story", "history", "sisters"],
  ["level", "steps", "stairs", "wheelchair", "lift", "step", "parents", "elderly", "accessible"], ["flood", "flooded", "floods", "flooding", "sump", "cellar", "flooded"], ["fire", "wildfire", "smoke", "burn", "evacuated"],
  ["cattle", "cows", "livestock", "herd", "horses", "stock", "grazing"], ["fence", "fencing", "fences"], ["wildlife", "elk", "moose", "bison", "animals", "seen"],
  ["town", "shops", "village", "nearest", "neighbourhood", "area"], ["staff", "manager", "caretaker", "runs", "away", "hand", "wages"], ["neighbours", "neighbors", "shared", "walls", "piano", "noise", "quiet"],
  ["bedroom", "bedrooms", "bed", "sleep"], ["kitchen", "cook"], ["history", "built", "old", "age", "owner", "owners"], ["price", "cost", "costs", "asking"],
  ["easement", "build", "building", "restrict", "stop", "rules"], ["school", "schools"], ["wifi", "internet", "broadband", "signal", "mobile"], ["tapestry", "tapestries"], ["gilded", "library", "panelling"],
];
const words = text => (String(text).toLowerCase().match(/[\p{L}\p{N}']+/gu) ?? []).map(word => word.replace(/'(s)?$/, "")).filter(word => !STOP.has(word));
const spread = list => new Set(list.flatMap(word => [word, word.replace(/s$/, ""), ...ALIKE.filter(group => group.includes(word)).flat()]));
const OUT_OF_BOUNDS = /\b(mortgage|loan|lend|lending|valuation|value it|worth it|worth the money|fair price|offer|undervalued|overpriced|invest|investment|legal advice|sue|tax|yield)\b/i;

/** A word's plain stem, enough to bring "flooded" and "flood" together. */
const stem = word => word.length < 5 ? word.replace(/s$/, "") : word.replace(/'s$/, "").replace(/(?:ing|ed|es|s|ly)$/, "").replace(/([^aeiouls])\1$/, "$1").replace(/(?:e|y|i)$/, "");

/** The best lines of a record for a question, or none. */
export function lookUp(record, question) {
  const own = words(record.name);
  const all = words(question.replace(/\bwho (runs|looks after|manages)\b/i, "manager"));
  // A house's own name is no clue, unless it is all there is to go on.
  const asked = all.some(word => !own.includes(word)) ? all.filter(word => !own.includes(word)) : all;
  const roots = new Set(asked.map(stem));
  const wide = new Set([...spread(asked)].map(stem).filter(word => !roots.has(word)));
  const items = [
    ...record.worthKnowing.map(item => ({ text: item.text, from: `${item.source}, ${item.date}`, lean: 0.8 })),
    ...record.facts.map(item => ({ text: `${item.label}: ${item.value}`, title: item.label, from: `${item.source}, ${item.date}`, lean: 0.3 })),
    ...record.rooms.map(item => ({ text: `${item.name}, ${item.floor.toLowerCase()}, ${item.size}. ${item.note}`, title: item.name, from: "the plan", lean: 0 })),
    { text: record.history, title: "History", from: "the house history", lean: -0.1 },
    ...record.neighbourhood.split(/(?<=\.)\s+/).map(text => ({ text, from: "the neighbourhood note", lean: -0.2 })),
  ];
  const found = items.map(item => {
    const has = new Set(words(item.text).map(stem));
    const title = new Set(words(item.title ?? "").map(stem));
    const direct = [...roots].reduce((sum, word) => sum + (has.has(word) ? 2 : 0) + (title.has(word) ? 0.6 : 0), 0);
    const near = [...wide].reduce((sum, word) => sum + (has.has(word) ? 1 : 0) + (title.has(word) ? 0.9 : 0), 0);
    return { ...item, score: direct + near + (direct + near ? item.lean : 0) };
  }).filter(item => item.score >= 0.95).sort((a, b) => b.score - a.score);
  return found.filter(item => item.score >= found[0].score * 0.4).slice(0, 3);
}

const MONTHS = "january february march april may june july august september october november december".split(" ");
/** A day written the usual ways, as YYYY-MM-DD, or null. */
export function findDay(text, today) {
  const iso = text.match(/\b\d{4}-\d{2}-\d{2}\b/);
  if (iso) {
    return iso[0];
  }
  const named = text.toLowerCase().match(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?(?: of)? (${MONTHS.join("|")})(?:,? (\\d{4}))?|\\b(${MONTHS.join("|")}) (\\d{1,2})(?:st|nd|rd|th)?(?:,? (\\d{4}))?`));
  if (!named) {
    return null;
  }
  const day = Number(named[1] ?? named[5]);
  const month = MONTHS.indexOf(named[2] ?? named[4]) + 1;
  const write = year => `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  const given = named[3] ?? named[6];
  const year = Number(today.slice(0, 4));
  return given ? write(given) : write(year) > today ? write(year) : write(year + 1);
}

/** Questions that put the houses in an order: how to spot one, what to sort by, what to say. */
const amount = text => Number(String(text ?? 0).replace(/[^\d.]/g, ""));
const price = house => amount(house.price) / (house.price.startsWith("$") ? DOLLARS_PER_POUND : 1);
const RANKS = [
  [/\b(cheapest|least expensive|lowest price)\b/, price, 1, "By asking price, lowest first."],
  [/\b(most expensive|dearest|highest price)\b/, price, -1, "By asking price, highest first."],
  [/\b(most land|most acres|largest ranch|biggest ranch)\b/, house => house.acres ?? 0, -1, "By acres, most first."],
  [/\bmost bedrooms\b/, house => house.bedrooms, -1, "By bedrooms, most first."],
  [/\b(largest|biggest)\b/, house => amount(house.floorArea) / (house.floorArea.includes("sq ft") ? 10.764 : 1), -1, "By floor area, largest first."],
  [/\bsmallest\b/, house => amount(house.floorArea) / (house.floorArea.includes("sq ft") ? 10.764 : 1), 1, "By floor area, smallest first."],
];
const TROUBLE = /\b(worst|problems?|drawbacks?|wrong|downsides?|faults?|catch)\b/;
const SHOWN = 5;
const LOST = "I could not match that to anything the records hold, so I will not guess. I can look by place, price, bedrooms, level access, garden, land, water, a room to work in, livestock, quiet, or a road that stays open in winter. You can also name a house and ask about it.";

/** How each word in the terms desk's list may be asked for. */
const TERMS = {
  Freehold: /\bfreehold/, Leasehold: /\bleasehold/, "Fee simple": /\bfee simple/, "Listed building": /\b(listed|grade (i|1|2|ii)\b)/, "Deeded land": /\bdeeded/,
  "Leased land": /\bleased\b/, Allotment: /\ballotment/, "Water right": /\bwater rights?\b/, "Conservation easement": /\beasement/, "Party wall": /\bparty wall/,
  "Public footpath": /\bfootpath/, Elevation: /\belevation/,
};
const MEANS = /\b(what (is|are|does)|mean|means|meaning|explain|define|difference between)\b/;

/** Takes the place of the runtime's model client when the visitor has given no key. */
export class ReadingClerk {
  constructor({ houses, today, current, trace }) {
    Object.assign(this, { houses, today, current, trace });
    this.baseUrl = "browser://mock";
    this.mock = true;
    this.publisherFunded = false;
    this.apiKey = "";
  }

  async chat({ messages, tools, origin, parentSpan, onContentDelta, signal }) {
    signal?.throwIfAborted?.();
    const span = this.trace?.start("model_call", { parent: parentSpan, origin, model: "reading-clerk", mock: true, routerHost: "this page", toolNames: (tools ?? []).map(tool => tool.function.name) });
    const offered = new Set((tools ?? []).map(tool => tool.function.name));
    const last = messages.findLastIndex(message => message.role === "user");
    const asked = String(messages[last]?.content ?? "");
    const results = messages.slice(last + 1).filter(message => message.role === "tool");
    const earlier = messages.slice(0, last).filter(message => message.role === "user" || message.role === "assistant").map(message => String(message.content ?? ""));
    // Asked as the terms desk, which has no website tools: read the network's own list.
    if (![...offered].some(name => name.startsWith("website_"))) {
      return this.reply(ReadingClerk.define(asked, String(messages[0]?.content ?? "")), null, messages, onContentDelta, span);
    }
    const step = results.length ? { say: this.answer(asked, results.at(-1), messages.slice(last + 1)) } : this.next(asked, earlier);
    const name = step.tool && [`website_${step.tool}`, step.tool].find(item => offered.has(item));
    return this.reply(name ? "" : step.say ?? "I can't do that here.", name && { name, args: step.args }, messages, onContentDelta, span);
  }

  /** The meaning of a word, from the list in the terms desk's own instructions. */
  static define(asked, instructions) {
    const low = asked.toLowerCase();
    const found = [...instructions.matchAll(/^- ([A-Z][^:\n]{2,40}): (.+)$/gm)].filter(([, term]) => TERMS[term]?.test(low));
    return found.length ? found.slice(0, 2).map(([, term, meaning]) => `**${term}.** ${meaning}`).join("\n\n") : "That word is not in the office's list. A solicitor or an attorney can explain it.";
  }

  /** Another agent's answer arrives as plain text or wrapped in JSON. */
  static words(content) {
    try {
      const value = JSON.parse(content);
      return String(value.text ?? value.result ?? value.answer ?? value);
    } catch {
      return String(content);
    }
  }

  reply(content, call, messages, onContentDelta, span) {
    if (content) {
      onContentDelta?.(content);
    }
    const result = {
      content, model: "reading-clerk", usage: null, finishReason: call ? "tool_calls" : "stop",
      toolCalls: call ? [{ id: `clerk_${messages.length}`, type: "function", function: { name: call.name, arguments: JSON.stringify(call.args) } }] : [],
    };
    this.trace?.end(span, { finishReason: result.finishReason, contentChars: content.length, toolCalls: result.toolCalls.map(item => item.function.name), usage: null, mock: true, verifiedReal: false, respModel: "reading-clerk", routeKind: "reading-clerk" });
    return result;
  }

  named(text) {
    const plain = ` ${words(text).concat(String(text).toLowerCase().match(/[\p{L}']+/gu) ?? []).join(" ")} `.toLowerCase();
    const low = String(text).toLowerCase().replace(/[’]/g, "'");
    return this.houses.filter(house => {
      const name = house.name.toLowerCase();
      const short = name.replace(/^the /, "").replace(/ (ranch|house|farm|camp|lodge|court|hall)$/, "");
      return low.includes(name) || low.includes(house.id) || (short.length > 5 && low.includes(short)) || plain.includes(` ${house.id} `);
    }).sort((a, b) => low.indexOf(a.name.toLowerCase().split(" ").at(-1)) - low.indexOf(b.name.toLowerCase().split(" ").at(-1)));
  }

  /** Choose the one tool that fits the message, or something to say. */
  next(asked, earlier) {
    const low = asked.toLowerCase();
    let houses = this.named(asked);
    const recent = () => {
      for (const text of [...earlier].reverse()) {
        const found = this.named(text);
        if (found.length) {
          return found;
        }
      }
      return [];
    };
    if (OUT_OF_BOUNDS.test(low) && !/drawback|worth knowing/.test(low)) {
      return { say: "I can't value a house, advise on an offer, or help with lending, tax or law. I can read you its record, including the drawbacks, or compare it with another house." };
    }
    if (/\b(brief|suit me|suits me|for me|match(es)? me|fit me|recommend)\b/.test(low)) {
      return { tool: "match_brief", args: {} };
    }
    if (MEANS.test(low) && !houses.length && Object.values(TERMS).some(test => test.test(low)) && (/\b(mean|means|meaning|explain|define|difference)\b/.test(low) || /\bwhat (is|are) (an? |the )?[\w* ]{3,24}\??$/.test(low))) {
      return { tool: "terms_desk", args: { request: asked } };
    }
    const all = `${earlier.slice(-6).join("\n")}\n${asked}`;
    if (/\b(request|book|arrange|make)\b.*\b(viewing|visit|appointment)\b/.test(low) || (/@/.test(asked) && /viewing/i.test(all))) {
      const house = houses[0] ?? recent()[0] ?? this.houses.find(one => one.id === this.current());
      const email = all.match(/[^\s@,;<>()]+@[^\s@,;<>()]+\.[a-z]{2,}/i)?.[0].replace(/\.$/, "");
      const name = all.match(/\b(?:[Mm]y name is|[Ii] am|[Ii]['’]m|[Nn]ame:?)\s+([\p{Lu}][\p{L}'-]+(?:\s+[\p{Lu}][\p{L}'-]+){0,3})/u)?.[1];
      const date = findDay(all, this.today());
      const slot = all.toLowerCase().match(/\b(morning|afternoon)\b/)?.[1];
      const missing = [[house, "which house"], [date, "a day"], [slot, "morning or afternoon"], [name, "your name"], [email, "an email address"]].filter(([value]) => !value).map(([, label]) => label);
      if (missing.length) {
        return { say: `To request a viewing${house ? ` of ${house.name} (Demo, not for sale)` : ""} I still need ${missing.join(", ")}. You can write it here, for example "12 February, morning, my name is Sam Lee, sam@example.com", or use the form at the foot of the house's page. You will be asked to confirm before anything is recorded.` };
      }
      return { tool: "request_viewing", args: { houseId: house.id, date, slot, name, email } };
    }
    if (/\b(plan|day|route|itinerary|tour)\b/.test(low) && /\b(viewing|visit|see|day)\b/.test(low) && (houses.length || /plan/.test(low))) {
      const list = houses.length ? houses : recent();
      const date = findDay(asked, this.today());
      if (!list.length || !date) {
        return { say: "Tell me the houses, up to three from one office, and a day. For example: plan a day at Hard Winter Ranch and The Old Place on 20 March." };
      }
      return { tool: "plan_viewing_day", args: { houseIds: list.slice(0, 3).map(house => house.id), date } };
    }
    if (!houses.length && /\b(see|visit|view|tour)\b/.test(low) && /\b(two|three|2|3|some|few|several)\b[\w ]{0,20}\b(houses|ranches|places|lodges|homes)\b/.test(low)) {
      return { say: "A day holds up to three houses from one office. Name them and a day, and I will put them in order with the drives and the state of each road. For example: plan a day at Sage Flat and Cottonwood Fork on 12 February." };
    }
    if (/\b(compare|versus|vs|difference|between|or)\b/.test(low) && houses.length >= 2) {
      return { tool: "compare_houses", args: { firstId: houses[0].id, secondId: houses[1].id } };
    }
    if (/\bcompare\b/.test(low)) {
      const pair = [...houses, ...recent()].filter((house, i, list) => list.indexOf(house) === i);
      return pair.length >= 2 ? { tool: "compare_houses", args: { firstId: pair[0].id, secondId: pair[1].id } } : { say: "Which two houses should I compare? Give me both names." };
    }
    const here = this.houses.find(house => house.id === this.current());
    const about = houses[0] ?? (/\b(it|its|this|here|there|house|that|we|the)\b/.test(low) ? recent()[0] ?? here : here);
    if (/\b(show|open|see|look at|turn)\b/.test(low) && about) {
      const room = about.plan.levels.flatMap(level => level.rooms).find(one => one.kind !== "stair" && low.includes(one.name.toLowerCase()));
      if (room) {
        return { tool: "open_room", args: { houseId: about.id, roomId: room.id } };
      }
    }
    const filters = {};
    if (/\b(london|england|english|britain|uk)\b/.test(low)) filters.office = "london";
    if (/\b(west|western|ranch|ranches|montana|wyoming|yellowstone)\b/.test(low)) filters.office = "west";
    if (/\bmontana\b/.test(low)) filters.region = "Montana";
    if (/\bwyoming\b/.test(low)) filters.region = "Wyoming";
    if (/\b(countryside|country house|rural england)\b/.test(low)) filters.region = "English countryside";
    else if (/\b(in|around|near|central|inner) london\b/.test(low)) filters.region = "London";
    const count = low.match(/\b(\d|one|two|three|four|five|six|seven)\b(?: or more)? bed/)?.[1];
    if (count) filters.minBedrooms = Number(count) || ["", "one", "two", "three", "four", "five", "six", "seven"].indexOf(count);
    for (const [key, test] of Object.entries({ garden: /\bgarden\b/, stepFree: /\b(step-?free|level access|wheelchair|no stairs|without stairs|one floor|(can't|cannot|can not|unable to|struggles? to|hard to|not able to) (climb|manage|use|do)( the| any)? ?(stairs|steps)?|bad knees?|walking (frame|stick))\b/, water: /\b(river|creek|water|lake|stream|fishing|swim)\b/, study: /\b(study|library|books|work from home|write|writer|office)\b/, land: /\b(land|acres|space|fields?)\b/, parking: /\b(parking|garage|park (a|the|my|our|two) cars?)\b/, modern: /\b(modern|contemporary|new)\b/, stock: /\b(cattle|horses?|livestock|cows|ride|riding)\b/, quiet: /\b(quiet|peace|silence|alone)\b/ })) {
      if (test.test(low)) filters[key] = true;
    }
    const winter = /\b(winter|january|february|december|snow|ploughed|plowed|all year|year[- ]round)\b/.test(low);
    if (winter && !houses.length && /\b(reach|open|easy|easiest|road|roads|drive|cars?|access|get (in|to)|plough|plow)/.test(low)) {
      Object.assign(filters, { office: "west", winterRoad: false });
    }
    const most = low.match(/\b(under|below|up to|less than|no more than|max(?:imum)?(?: of)?|budget (?:of|is)|afford|have|spend|over|above|more than|at least)\s+(?:about\s+)?([£$])?\s*([\d.,]+)\s*(m|million|k|thousand)?\b/);
    if (most && (most[2] || most[4])) {
      filters[/over|above|more|least/.test(most[1]) && !/no more/.test(most[1]) ? "minPrice" : "maxPrice"] = Number(most[3].replace(/,/g, "")) * ({ m: 1e6, million: 1e6, k: 1e3, thousand: 1e3 }[most[4]] ?? 1);
      filters.currency = most[2] === "$" || (!most[2] && filters.office === "west") ? "USD" : "GBP";
    }
    if (!houses.length && (RANKS.some(([test]) => test.test(low)) || TROUBLE.test(low) && /\b(which|all|every|each|houses|ranches)\b/.test(low))) {
      return { tool: "search_houses", args: filters };
    }
    const narrowed = Object.keys(filters).length > 0;
    const everything = /\b(all|every|list|twenty|what have you|for sale)\b/.test(low);
    if (!houses.length && /\b(which|what houses|houses|show me|list|find|any|something|somewhere|anything|house for|home for|looking for|want|need)\b/.test(low) && (narrowed || everything)) {
      return { tool: "search_houses", args: filters };
    }
    if (about) {
      return { tool: "read_house", args: { houseId: about.id } };
    }
    if (/\b(which|house|houses|home|homes|ranch|ranches|somewhere|something|looking for|want|need|love|like)\b/.test(low) && !Object.keys(filters).length) {
      return { say: LOST };
    }
    return Object.keys(filters).length ? { tool: "search_houses", args: filters } : { say: "I read the houses' records aloud. Ask about one by name, ask which houses have a garden or a creek, compare two, or ask for a day of viewings." };
  }

  /** Put a tool's result into plain sentences. */
  answer(asked, message, turn) {
    let receipt;
    if (turn.findLast(item => item.tool_calls)?.tool_calls.at(-1).function.name === "terms_desk") {
      return `${ReadingClerk.words(message.content)}\n\nThat is the general meaning, not advice.`;
    }
    try {
      receipt = JSON.parse(message.content);
    } catch {
      return String(message.content).replace(/^Error from [^:]*:\s*/, "") || "That could not be read.";
    }
    const result = receipt.result ?? receipt;
    if (receipt.status === "cancelled") {
      return "Nothing was requested. The offer to ask stands.";
    }
    if (receipt.status && receipt.status !== "succeeded") {
      return "I could not read that just now. Please look at the page itself.";
    }
    if (result.ok === false) {
      return result.reason;
    }
    const tool = turn.findLast(item => item.tool_calls)?.tool_calls.at(-1).function.name.replace("website_", "");
    if (tool === "search_houses") {
      if (!result.houses.length) {
        return "No house here fits that. There are twenty in all, ten in England and ten in Montana and Wyoming.";
      }
      const low = asked.toLowerCase();
      const rank = RANKS.find(([test]) => test.test(low));
      const list = rank ? [...result.houses].sort((a, b) => (rank[1](a) - rank[1](b)) * rank[2]) : result.houses;
      const trouble = TROUBLE.test(low);
      const roads = JSON.parse(turn.findLast(item => item.tool_calls).tool_calls.at(-1).function.arguments).winterRoad === false;
      const head = rank?.[3] ?? (trouble ? "I do not rank them. This is the first thing against each." : roads ? `${["None", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "All"][result.count]} of the ten western houses stay open to cars in a normal winter.` : result.count === 1 ? "One house fits." : `${result.count} houses fit.`);
      const steps = turn.some(item => item.tool_calls?.some(call => /"stepFree":true/.test(call.function.arguments)));
      const line = house => `**${house.name}**, ${house.place}. ${house.price}. ${roads ? `${house.winterRoad.replace(/\.$/, "")}. ` : trouble ? "" : steps ? `${house.levelAccess.replace(/\.$/, "")}. ` : `${house.inOneLine} `}${roads ? "" : `Against it: ${house.drawback}`}`;
      const rest = list.slice(SHOWN).map(house => house.name);
      return `${head} All are demos, not for sale.\n\n${list.slice(0, SHOWN).map(line).join("\n\n")}${rest.length ? `\n\nAlso: ${rest.join(", ")}. Ask about any of them by name.` : ""}`;
    }
    if (tool === "read_house") {
      const question = asked.replace(/^about [^:]{2,40}:\s*/i, "");
      const lines = lookUp(result, question);
      const label = `**${result.name}** (${result.label})`;
      if (!lines.length && words(question).filter(word => !words(result.name).includes(word)).length > 0 && !/\b(tell|describe|about)\b/i.test(question)) {
        return `${SILENT}. That is all I can say about ${label} on that point. I can put the question to a viewing request, so it is asked on the day.`;
      }
      if (!lines.length) {
        return `${label}. ${result.description}\n\nWorth knowing: ${result.worthKnowing[0].text}`;
      }
      return `From the record of ${label}:\n\n${lines.map(line => `${line.text} (${line.from})`).join("\n\n")}`;
    }
    if (tool === "compare_houses") {
      const [a, b] = result.houses;
      const rows = result.rows.filter(row => !row.same).map(row => `| ${row.label} | ${row.first} | ${row.second} |`).join("\n");
      const has = (house, list) => list.length ? `${house.name} has or is: ${list.join(", ")}.` : "";
      return `Both are demos, not for sale.\n\n| | ${a.name} | ${b.name} |\n|---|---|---|\n${rows}\n\n${[has(a, result.onlyFirst), has(b, result.onlySecond)].filter(Boolean).join("\n\n")}\n\nThe drawback of each: ${a.name}: ${result.firstDrawbacks[0]} ${b.name}: ${result.secondDrawbacks[0]}`;
    }
    if (tool === "match_brief") {
      return result.matches.length
        ? `From your private brief, matched on this device, these are worth your time. All are demos, not for sale.\n\n${result.matches.map(item => `**${item.name}**, ${item.place}. ${item.because.join(" ")} Against it: ${item.drawback}`).join("\n\n")}`
        : "No house fits the whole brief. The brief page shows you what ruled each one out. I am not told.";
    }
    if (tool === "plan_viewing_day") {
      return `${result.day}. All are demos, not for sale.\n\n${result.stops.map(stop => stop.kind === "drive" ? `Drive about ${stop.miles} miles, roughly ${stop.minutes} minutes.` : `**${stop.from} to ${stop.to}** ${stop.name}, ${stop.place}. ${stop.bring}`).join("\n\n")}\n\n${result.warning ? `${result.warning} ` : ""}${result.note}`;
    }
    if (tool === "open_room") {
      return `The model is open at the ${result.room.name.toLowerCase()}, ${result.room.floor.toLowerCase()}. ${result.room.size}. ${result.room.note}`;
    }
    if (tool === "request_viewing") {
      return `Recorded as ${result.request.reference}: ${result.request.house} (${result.request.label}), ${result.request.day}, ${result.request.slot}. ${result.request.note}`;
    }
    return "Done.";
  }
}
