// The reading clerk: answers without any AI provider. It stands in for the model inside
// the official runtime, so the network's own instructions, tools, limits and confirmation
// step all still apply. It looks things up in the houses' records and never composes facts.
import { dayInWords, DOLLARS_PER_POUND, monthInWords, SILENT, timeInWords, yearly } from "./agency.js";
import { measure } from "./plan.js";
import { asksAboutBrief, bareName, findEmail, findSlot, findStart, notTold, parts, saidName, smallTalk, wanted, wishes } from "./plain-talk.js";

const STOP = new Set("a an and are as at be been but by can could did do does for from had has have how i if in is it its me my of on or our please should so tell that the their them there they this to us was we were what when where which who why will with would you your about any some house home place much many get got like am im it's what's there's really just know want need also here live lives living ever every never come comes take takes bad good wrong serious often problem year years happen happens happened mean could keep reach yours long close make made let lets one two whats thats hows okay ok thanks please hello hi still yet now already actually also else other same first second third last former latter".split(" "));
const ALIKE = [
  ["roof", "lantern", "leak", "leaks", "lead", "tiles", "slips"], ["damp", "wet"], ["heating", "heated", "heat", "oil", "propane", "warm", "cold", "winter", "boiler", "stove", "insulation"],
  ["road", "drive", "plow", "plowed", "plough", "snow", "access", "january", "winter"], ["hospital", "doctor", "clinic", "emergency"],
  ["airport", "airstrip", "airfield", "fly", "jet", "jets", "plane", "air", "loud", "noise"], ["wolf", "wolves", "bear", "bears", "grizzly", "predators", "calves"],
  ["water", "irrigation", "ditch", "creek", "river", "stream"], ["lease", "leased", "allotment", "leases", "blm"], ["deeded", "acres", "acreage", "land"],
  ["parking", "garage", "car", "cars"], ["listed", "listing", "consent", "windows", "permission", "planning", "change", "extend", "extension", "alter", "convert"], ["garden", "plot", "yard", "orchard", "outside", "outdoor", "terrace"], ["head", "headroom", "ceiling", "beams", "beam", "low", "duck", "upstairs"], ["fish", "fishing", "trout", "river", "bank", "water"], ["power", "electricity", "grid", "solar", "generator"], ["story", "history", "sisters"],
  ["level", "steps", "stairs", "wheelchair", "lift", "step", "parents", "elderly", "accessible"], ["flood", "flooded", "floods", "flooding", "sump", "cellar", "flooded"], ["fire", "wildfire", "smoke", "burn", "evacuated"],
  ["cattle", "cows", "livestock", "herd", "horses", "stock", "grazing"], ["fence", "fencing", "fences"], ["wildlife", "elk", "moose", "bison", "animals", "seen"],
  ["town", "shops", "village", "nearest", "neighbourhood", "area"], ["staff", "manager", "caretaker", "runs", "away", "hand", "wages"], ["neighbours", "neighbors", "neighbour", "shared", "piano", "noise", "noisy", "quiet"],
  ["bedroom", "bedrooms", "bed", "sleep"], ["kitchen", "cook"], ["history", "built", "old", "age", "owner", "owners"], ["price", "cost", "costs", "asking", "expensive"],
  ["easement", "build", "building", "restrict", "stop", "rules"], ["insurance", "insurer", "insurers", "insure"], ["school", "schools"], ["tube", "station", "stations", "train", "trains", "overground", "underground", "railway"], ["wifi", "internet", "broadband", "signal", "mobile", "phone"], ["tapestry", "tapestries", "hangings"], ["gilded", "library", "panelling"],
];
const words = text => (String(text).toLowerCase().match(/[\p{L}\p{N}']+/gu) ?? []).map(word => word.replace(/'(s)?$/, "")).filter(word => !STOP.has(word));
const spread = list => new Set(list.flatMap(word => [word, word.replace(/s$/, ""), ...ALIKE.filter(group => group.includes(word)).flat()]));
const OUT_OF_BOUNDS = /\b(price (right|fair|high|low|reasonable)|(right|fair|reasonable|sensible|good) price|too (expensive|dear|much money)|would (they|the (owners?|sellers?|vendors?)) (take|accept)|negotiab\w*|discount|knock .{1,20} off|mortgage|loan|lend|lending|valuation|value it|worth it|worth the money|fair price|offer|undervalued|overpriced|invest|investment|legal advice|sue|tax|yield)\b/i;

/** A word's plain stem, enough to bring "flooded" and "flood" together. */
const stem = word => word === "parking" ? word : word.length < 5 ? word.replace(/s$/, "") : word.replace(/'s$/, "").replace(/(?:ing|ed|es|s|ly)$/, "").replace(/([^aeiouls])\1$/, "$1").replace(/(?:e|y|i)$/, "");

/** Words that say nothing about the subject while another word does: "surveillance area", "replace the roof". */
const WEAK = new Set("access area right rights public cost costs price new replace replaced replacing repair repaired repairs fix fixed fast deep wide high tall thick nearest near far across along around big small enough full part pay paid spend charge charged amount number figure figures worth land safe safely family people person man woman couple condition state modern kind sort type included include includes needed holds hold held owns own owned run runs allowed allow permitted permit use used using work works working day days week month months night time times hours quick quickly run stay stays left leave leaves put turn turned another extra more less most least direction face faces facing side front back inside outside good safe".split(" "));

const source = item => [item.source, monthInWords(item.date)].filter(Boolean).join(", ");
/** Every line of a record that can answer something. `text` is what is searched, and `show` is what is said. */
function linesOf(record) {
  return [
    ...record.worthKnowing.map(item => ({ text: item.text, from: source(item), lean: 0.8 })),
    ...record.facts.map(item => ({ text: `${item.label}: ${item.value}`, title: item.label, from: source(item), lean: item.label === "Yearly cost" ? -1.5 : 0.3 })),
    ...record.rooms.filter(item => item.note).map(item => ({ text: `${item.name}, ${item.floor.toLowerCase()}, ${item.size}. ${item.note}`, title: item.name, from: "the plan", lean: 0 })),
    { text: record.history, title: "History", from: "the house history", lean: -0.1 },
    // A line of the diary that names its own season needs no label.
    ...record.throughTheYear.map(item => ({ text: `In ${item.season}. ${item.text}`, title: item.season, show: new RegExp(item.season, "i").test(item.text) ? item.text : `${item.season[0].toUpperCase()}${item.season.slice(1)}: ${item.text}`, from: source(item), lean: 0.4 })),
    ...record.neighbourhood.split(/(?<=\.)\s+/).map(text => ({ text, title: /overground|underground|train|station/i.test(text) ? "Station" : undefined, from: "the neighbourhood note", lean: -0.2 })),
  ];
}

/** The best lines of a record for a question, or none. */
export function lookUp(record, question) {
  const own = words(record.name);
  const all = words(question.replace(/\b(who|someone|anyone|somebody|anybody)( \w+)? (runs?|looks? after|manages?|takes? care of|looking after|running|managing)\b/i, "manager caretaker").replace(/\bgrizzl(y|ies)( bears?)?\b/gi, "bears").replace(/\b(quiet|quieter|noise|noisy|noisier|loud|louder|peaceful|silent)\b/gi, "$1 noise loud boats song piano jets trucks crowds tours")
    .replace(/\bnext[- ]door\b/gi, "neighbour").replace(/\bget(ting)? (in|there|out|up|to it)\b/gi, "road").replace(/\b(foggy|misty)\b/gi, "fog").replace(/\b(snowy|when it snows)\b/gi, "winter").replace(/\bfall\b/gi, "autumn"));
  // A house's own name is no clue, unless it is all there is to go on.
  const asked = all.some(word => !own.includes(word)) ? all.filter(word => !own.includes(word)) : all;
  const roots = new Set(asked.map(stem));
  const wide = new Set([...spread(asked)].map(stem).filter(word => !roots.has(word)));
  // The subject: a thing buyers name, or else any word with some weight. A line without it is no answer.
  const heavy = asked.filter(word => !WEAK.has(word));
  const named = heavy.filter(word => word !== "noise" && ASKED_FOR.includes(word));
  const subjects = (named.length ? named : heavy.length ? heavy : asked).map(word => new Set([...spread([word])].map(stem)));
  const found = linesOf(record).map(item => {
    const has = new Set(words(item.text).map(stem));
    const title = new Set(words(item.title ?? "").map(stem));
    const direct = [...roots].reduce((sum, word) => sum + (has.has(word) ? 2 : 0) + (title.has(word) ? 1 : 0), 0);
    const near = [...wide].reduce((sum, word) => sum + (has.has(word) ? 1 : 0) + (title.has(word) ? 0.9 : 0), 0);
    return { ...item, score: direct + near + (direct + near ? item.lean : 0), sure: subjects.some(subject => [...subject].some(word => has.has(word) || title.has(word))) && (direct > 0 || near >= 1.9 || [...wide].some(word => title.has(word))) };
  }).filter(item => item.score >= 0.95 && item.sure).sort((a, b) => b.score - a.score);
  return found.filter(item => item.score >= found[0].score * 0.4).slice(0, 3);
}

const MONTHS = "january february march april may june july august september october november december".split(" ");
const DAYS = "sunday monday tuesday wednesday thursday friday saturday".split(" ");
const COUNTS = { a: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
/** "Tomorrow", "in two weeks", "a week on Friday", "next Tuesday", counted from today. */
function relative(low, today) {
  const start = new Date(`${today}T12:00:00Z`);
  const on = add => {
    const day = new Date(start);
    day.setUTCDate(day.getUTCDate() + add);
    return day.toISOString().slice(0, 10);
  };
  const feast = [[/\bchristmas eve\b/, "12-24"], [/\b(christmas|xmas)( day)?\b/, "12-25"], [/\bboxing day\b/, "12-26"], [/\bnew year'?s eve\b/, "12-31"], [/\bnew year'?s?( day)?\b/, "01-01"], [/\bvalentine'?s( day)?\b/, "02-14"]].find(([test]) => test.test(low))?.[1];
  if (feast) return `${Number(today.slice(0, 4)) + (feast > today.slice(5) ? 0 : 1)}-${feast}`;
  if (/\bday after tomorrow\b/.test(low)) return on(2);
  if (/\btomorrow\b/.test(low)) return on(1);
  const span = low.replace(/\b(a|one) day\b/g, "").match(/\b(a|one|two|three|four|five|six|seven|eight|nine|ten|\d{1,2}) (days?|weeks?|fortnights?|months?)\b(?: (?:from|on) (sunday|monday|tuesday|wednesday|thursday|friday|saturday))?/);
  const ahead = name => (DAYS.indexOf(name) - start.getUTCDay() + 7) % 7 || 7;
  if (span && /\b(from|in|on|time|after)\b/.test(low)) {
    const each = { d: 1, w: 7, f: 14, m: 28 }[span[2][0]];
    return on((COUNTS[span[1]] ?? Number(span[1])) * each + (span[3] ? ahead(span[3]) : 0));
  }
  if (/\bnext week\b/.test(low) && !DAYS.some(day => low.includes(day))) return on(7);
  const named = low.match(/\b(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/);
  // "Next Friday", said on a Wednesday, is the Friday of the week after.
  const soon = named && ahead(named[1]) < 4 && new RegExp(`\\bnext ${named[1]}`).test(low);
  return named ? on(ahead(named[1]) + (soon ? 7 : 0)) : null;
}

/** A day written the usual ways, as YYYY-MM-DD, or null. */
export function findDay(text, today) {
  const iso = text.match(/\b\d{4}-\d{2}-\d{2}\b/);
  if (iso) {
    return iso[0];
  }
  const named = text.toLowerCase().match(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?(?: of)? (${MONTHS.join("|")})(?:,? (\\d{4}))?|\\b(${MONTHS.join("|")}) (\\d{1,2})(?:st|nd|rd|th)?(?:,? (\\d{4}))?`));
  if (!named) {
    return relative(text.toLowerCase(), today);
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
const RUNNING = "(?:run|runs|keep|own|maintain|heat|running costs?|upkeep|yearly costs?|bills)\\b";
const yearlyPounds = house => amount(house.yearlyCost.split(" ")[0]) / (house.price.startsWith("$") ? DOLLARS_PER_POUND : 1);
const paperOf = (house, label) => [...house.facts, ...(house.papers ?? [])].find(item => label.test(item.label));
const taxOf = house => amount(paperOf(house, /^(council|property) tax/i).value.match(/[£$][\d,]+/)?.[0]);
const taxLine = (entry, house) => `${paperOf(house, /^(council|property) tax/i).label}: ${paperOf(house, /^(council|property) tax/i).value.replace(/\.$/, "")}. `;
const RANKS = [
  [/\b(?:cheapest|least|lowest|smallest)\b.*\btax(es)?\b/, (entry, house) => taxOf(house), 1, "By the last tax bill, lowest first.", taxLine],
  [/\b(?:dearest|most|highest|biggest)\b.*\btax(es)?\b/, (entry, house) => taxOf(house), -1, "By the last tax bill, highest first.", taxLine],
  [new RegExp(`\\b(?:cheapest|least|lowest|smallest)\\b.*\\b${RUNNING}`), yearlyPounds, 1, "By the yearly bills on file, lowest first.", house => `Yearly cost: ${house.yearlyCost}. `],
  [new RegExp(`\\b(?:dearest|most|highest|biggest)\\b.*\\b${RUNNING}`), yearlyPounds, -1, "By the yearly bills on file, highest first.", house => `Yearly cost: ${house.yearlyCost}. `],
  [/\b(cheapest|least expensive|lowest price)\b/, price, 1, "By asking price, lowest first."],
  [/\b(most expensive|dearest|highest price)\b/, price, -1, "By asking price, highest first."],
  [/\b(most land|most acres|largest ranch|biggest ranch)\b/, house => house.acres ?? 0, -1, "By acres, most first."],
  [/\bmost bedrooms\b/, house => house.bedrooms, -1, "By bedrooms, most first."],
  [/\b(largest|biggest)\b/, house => amount(house.floorArea) / (house.floorArea.includes("sq ft") ? 10.764 : 1), -1, "By floor area, largest first."],
  [/\boldest\b/, house => Number(house.period.match(/\d{4}/)?.[0] ?? 9999), 1, "By the year built, oldest first."],
  [/\bnewest\b|\bmost modern\b/, house => Number(house.period.match(/\d{4}/)?.[0] ?? 0), -1, "By the year built, newest first."],
  [/\bsmallest\b/, house => amount(house.floorArea) / (house.floorArea.includes("sq ft") ? 10.764 : 1), 1, "By floor area, smallest first."],
];
const TROUBLE = /\b(worst|problems?|drawbacks?|wrong|downsides?|down sides?|faults?|flaws?|catch|snags?|cons|negatives?|issues|against (it|them)|worth knowing|not like|hate|bad (about|things?|news)|warn(ing)?s?)\b/;
const SPELL = "which houses house garden library bedroom bedrooms kitchen compare viewing access winter river cattle horses quiet drawback drawbacks problems parking heating ranch ranches cheapest private brief flooded flooding montana wyoming london livestock wheelchair stairs morning afternoon".split(" ");
/** One letter missing, extra, wrong, or two swapped. */
function slip(a, b) {
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const [x, y] = [a.slice(i), b.slice(i)];
  return x.slice(1) === y || x === y.slice(1) || x.slice(1) === y.slice(1) || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
}
const COMPARED = [
  [new RegExp(`\\b(?:lower|higher|less|more|cheaper|dearer|cost)\\b.*\\b${RUNNING}`), "Yearly cost"],
  [/\b(cheaper|less expensive|dearer|more expensive|costs? (more|less))\b/, "Price"], [/\b(bigger|larger|smaller)\b/, "Floor area"],
  [/\b(older|newer)\b/, "Built"], [/\bmore (land|acres)\b/, "Acres"], [/\bmore bedrooms\b/, "Bedrooms"],
];
/** Plain facts at the head of every record, and the ways people ask for them. */
const PLAIN = [
  [/\bhow much (is|does|are|would)\b|\b(asking|guide)? ?price\b|\bwhat does it cost\??$|^\W*how much\W*$/, record => `The ${record.price.startsWith("$") ? "asking" : "guide"} price is ${record.price}.`],
  [/\bhow many bed(room)?s\b|\bfamily of (four|five|six|seven|eight|\d)\b|\benough (bed)?rooms\b|\bhow many (people|guests)\b.*\bsleep/, record => `It has ${record.bedrooms} ${record.bedrooms === 1 ? "bedroom" : "bedrooms"} and ${record.bathrooms} ${record.bathrooms === 1 ? "bathroom" : "bathrooms"}.`],
  [/\bhow many bath(room)?s\b/, record => `It has ${record.bathrooms} ${record.bathrooms === 1 ? "bathroom" : "bathrooms"}.`],
  [/\bhow (much land|many acres)\b/, record => record.acres ? `It has ${record.acres.toLocaleString("en-GB")} acres.${record.facts.filter(fact => /leased/i.test(fact.label)).map(fact => ` Leased: ${fact.value}.`).join("")}` : `It has less than an acre. ${record.facts.filter(fact => /garden|land|outdoor/i.test(fact.label)).map(fact => `${fact.label}: ${fact.value}.`).join(" ")}`],
  [/\bhow (big|large)\b|\bfloor area\b|\bsquare (feet|foot|metres|meters)\b/, record => `The floor area is ${record.floorArea}, measured from the plan.${record.acres ? ` The land is ${record.acres.toLocaleString("en-GB")} acres.` : ""}`],
  [/\b(when was (it|this|the house) built|how old is (it|this|the house))\b/, record => `${record.period}. ${record.history}`],
  [/\btenure\b|\bis it (freehold|leasehold)\b/, record => `The tenure is ${record.tenure.toLowerCase()}.`],
];
/** Questions with one right line in the record. If the line is missing, the record is silent. */
const TOPICS = [
  [/\bminerals?\b|\b(oil|gas) rights\b|\bsubsurface\b/, /mineral/i], [/\b(council|property|annual) tax(es)?\b|\btax(es)? (band|bill)\b/, /council tax|property tax/i],
  [/\b(running|yearly|annual|upkeep) (costs?|bills?|expenses|outgoings)\b|\bupkeep\b|\boutgoings\b|\bcosts? (?:\w+ ){0,3}(run|keep|own|maintain)\b|\bhow much (a|per|each) year\b|\b(a|per|each|every) year\b.*\bcosts?\b|\bcosts?\b.*\b(a|per|each|every) year\b/, /yearly cost|repairs due/i],
  [/\b(costs?|bills?|expensive)\b.*\bheat|\bheat(ing)? (costs?|bills?)\b|\bfuel (costs?|bills?)\b/, /yearly cost|^heating$/i],
  [/\bepc\b|\benergy (rating|certificate|performance)\b/, /energy rating/i], [/\b(septic|sewage|sewer|sewerage|drainage|drains?|cesspit|mains water)\b/, /drainage|septic/i],
  [/\b(broadband|internet|wi-?fi|fibre|fiber)\b/, /broadband|internet/i], [/\b(sell|sold|sale price|paid|pay|bought|buy it)\b.*\b(last|before|for it|previous(ly)?|it for)\b|\blast (sold|sale|time)\b|\bwhen (did|was) .*\b(sold|sell|buy|bought)\b/, /last sold/i],
  [/\b(how long|since when|when)\b.*\b(on the market|for sale|offered|listed for)\b|\b(price|been) (cut|cuts|reduced|reductions?|dropped|changed)\b/, /on the market/i],
  [/\bwhy\b.*\b(sell|selling|sale|leaving|moving|market)\b|\breason for (sale|selling)\b/, /why it is/i], [/\b(covenants?|rights? of way|chancel|encumbrances?|wayleaves?)\b/, /rights and covenants/i],
  [/\b(aums?|animal unit|permits?|grazing (terms|lease|rights|permit)|allotment)\b/, /grazing terms|leased/i], [/\b(service|estate|shared|association) (charge|charges|costs?|fees?)\b|\bground rent\b/, /shared costs|garden square/i],
];
/** Subjects with their own words in a record. If no line has them, the record is silent, whatever else sounds close. */
const SUBJECTS = [
  [/\bpublic (access|footpath|path|right)|\baccess (for|to) the public\b|\btrespass|\b(walkers|ramblers|strangers|anglers)\b|\bstream access\b/, /\bfootpath|\bpublic\b(?! register)|\banglers?\b|\bright of way|\bbridleway|\bwalkers?\b/i],
  [/\b(hunt|hunts|hunting|hunters?|shoot|shooting|outfitters?)\b/, /\bhunt(?!ed by)|\bshoot|\boutfitter/i],
  [/\bflood(s|ed|ing)?\b|\bunder ?water\b/, /\bflood|centimetres of water|\bsea water\b|\bhigh water\b/i],
  [/\bbrucellosis\b/, /brucellosis/i],
  [/\bneighbou?rs\b|\bnext[- ]door\b/, /\bneighbours?\b|\bnext[- ]door\b|\bside walls?\b|\bparty wall|\bshared wall/i],
  [/\b(build|building|put up|add) (another|a|an|new|more)\b|\b(planning|extension|extend|convert)\b/, /\beasement|\blisted\b|\bplanning\b|\bconsent\b|\bpermission\b|\bconservation\b|\bobject to changes\b|\bcannot be built/i],
  [/\b(which|what) (way|direction)\b|\b(south|north|east|west)[- ]?facing\b|\bface (south|north|east|west)\b/, /\bfac(?:es|ing) (?:due )?(?:north|south|east|west)|\b(?:north|south|east|west)[- ]facing/i],
  [/\b(vets?|veterinary)\b/, /\bvets?\b/i],
  [/\bfish(?:ing|ed)?\b/, /\banglers?\b|\bfish|^(creek|river|shore|stream):/i],
  [/\bgraz(?:e|es|ing)\b/, /\bgraz|cow-calf|yearlings/i],
  [/\binsur\w*/, /\binsur/i],
  [/\b(?:power|electricity)\b.*\b(?:come|comes|from|source|supply)\b|\bsolar\b|\bgenerator\b|\b(?:on|off)[- ](?:the )?grid\b/, /\bsolar|\bgenerator|\bgrid\b|\bbatter(?:y|ies)\b/i],
  [/\bsofa\b|\bfurniture\b|\bwardrobes?\b|\bpiano\b.*\b(?:in|fit|up)\b/, /\bsofa\b(?=.*(?:apart|floor))|\bfurniture\b/i],
  [/\b(?:sit|eat|lunch|dine) out(?:side|doors)?\b|\b(?:outside|outdoor) space\b|\bbalcony\b|\bterrace\b/, /^(?:garden|outdoor space|land):|\bno garden\b|\bterrace\b|\bporch\b/i],
];
/** What a yearly bill may be called by someone asking what it costs. */
const BILLS = [
  [/\binsur\w*|\bpremium\b/, /insurance/i], [/\b(?:gardeners?|housekeepers?|staff|caretakers?|managers?|hands?|wages|salar(?:y|ies))\b/, /gardener|housekeeper|caretaker|manager|\bhand\b/i],
  [/\b(?:plough|plow|clear)(?:ing|ed)?\b/, /plough|clearing the drive|road association/i], [/\bheat(?:ing|ed)?\b|\bwarm\b|\bfuel\b/, /\boil\b|\bgas\b|propane|pellets|firewood|\bpower\b/i],
  [/\b(?:electric(?:ity)?|power|gas|oil|propane|firewood|energy|utilit(?:y|ies))\b/, /electricity|power|\bgas\b|\boil\b|propane|firewood/i],
  [/\b(?:hay|feed)\b/, /hay/i], [/\bfenc\w+/, /fence/i], [/\blift\b/, /lift/i], [/\bsnowmobiles?\b/, /snowmobile/i], [/\b(?:grazing|lease)\b/, /grazing|lease/i],
];
/** Things a record may pass over while it holds something close by. The answer says so first. */
const UNSAID = [[/\bfish(?:ing|ed)?\b/, /\banglers?\b|\bfish/i, "fishing"], [/\bbalcon/, /\bbalcon/i, "a balcony"], [/\bpiano\b/, /\bpiano\b/i, "a piano"], [/\bwardrobe/, /\bwardrobe|\bfurniture/i, "a wardrobe"], [/\bgenerator\b/, /\bgenerator/i, "a generator"]];
const ASKS_COST = /\bhow much\b(?! (?:land|snow|water|space|room|light|noise|of))|\bcosts?\b|\bbills?\b|\bpremium\b|\bexpensive\b|\bwages\b|\bsalary\b/;
/** What a question wants besides the subject. If no line has it, the answer says so first. */
const WANTS_A = [
  [/\bhow much\b(?! (land|snow|water|space|room|light|noise))|\b(cost|costs|price of|bills?|paid|wages)\b/, /[£$]\s?\d/, "gives no figure for that"],
  [/\bhow fast\b|\bspeed\b/, /\d+\s?(mb|megabit|mbps)/i, "gives no speed"],
  [/\bhow (deep|wide|tall|high|thick)\b/, /\d[\d.,]*\s?(m\b|metres|centimetres|feet|foot|ft|yards|inches)/i, "gives no measurement for that"],
  [/\bhow many tons\b|\btonnage\b/, /\d+ tons/i, "gives no tonnage"],
  [/\bstocking rate\b|\bcarrying capacity\b/, /\bacres (?:to|for) (?:a|each) (?:cow|pair)/i, "gives no stocking rate"],
  [/^\W*(when|what year)\b|\bhow old\b|\bhow long ago\b/, /\b(1[5-9]|20)\d\d\b|\bcentury\b/i, "gives no date for that"],
];
const NUMBERS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12, fifteen: 15, twenty: 20 };
const COST_WORDS = /^(price|cost|costs|asking|guide|pounds|dollars|million)$/;
const PERSON = /\b((phone|telephone|mobile) number|contact details|(home|street|full|exact|email) address|owner'?s? (name|number|email)|who owns (it|this|that|the house)|who is the owner)\b/;
const PLACE_IN_LIST = { first: 0, "1st": 0, former: 0, second: 1, "2nd": 1, third: 2, "3rd": 2, fourth: 3, "4th": 3, fifth: 4, "5th": 4 };
const SHOWN = 3;
/** Things buyers ask about that no record here may mention. Asking for one is still a house question. */
const ASKED_FOR = "helicopter helipad pool swimming gym tennis court sauna cinema cellar ghost ghosts haunted mould asbestos radon subsidence crime pub church restaurant shop shops school nursery vet dog dogs cat cats pets electric charger insurance survey surveyor rent rented tenant tenants furniture carpets curtains smell damp mice rats woodworm bats bees gas meter bills alarm security gate gates fence hunting shooting golf skiing ski weather sun light view views direction facing south north east west noise neighbours".split(" ");
const HAS = [["garden", /\bgardens?\b/, "a garden"], ["parking", /\b(?:parking|park (?:a|my|the) car|garage)\b/, "room for cars"], ["water", /\b(?:river|creek|lake|stream)\b/, "water on or beside it"], ["stock", /\b(?:livestock|cattle|cows)\b/, "working livestock"], ["stepFree", /\b(?:level access|step-?free|wheelchair)\b/, "level access"], ["listed", /\blisted\b/, "listed building protection"], ["study", /\b(?:study|work from home)\b/, "a room to work in"]];
const PUZZLED = "I did not follow that. Ask about a house by name, ask me to compare two, or tell me a need such as “a garden and no shared walls”.";
const LOST = "I did not follow that. I can look by place, price, size, bedrooms, level access, garden, land, water, a room to work in, livestock, quiet, or a road that stays open in winter. You can also name a house and ask about it.";
const PLANNED = /^\w+, \d+ \w+ \d{4}\.\n/;
const silence = label => `${SILENT}. I can add the question to a viewing request for ${label}.`;
const together = list => list.length > 1 ? `${list.slice(0, -1).join(", ")} and ${list.at(-1)}` : list[0] ?? "";
/** Small and large, in square metres. The answer says where the line was drawn. */
const SMALL = 250;
const LARGE = 500;

/** How each word in the terms desk's list may be asked for. */
const TERMS = {
  Freehold: /\bfreehold/, Leasehold: /\bleasehold/, "Fee simple": /\bfee simple/, "Listed building": /\b(listed|grade (i|1|2|ii)\b)/, "Deeded land": /\bdeeded/,
  "Leased land": /\bleased\b/, Allotment: /\ballotment/, "Water right": /\bwater rights?\b/, "Conservation easement": /\beasement/, "Party wall": /\bparty wall/,
  "Public footpath": /\bfootpath/, "Chancel repair": /\bchancel/, Covenant: /\bcovenant/, "Mineral rights": /\bmineral/, Elevation: /\belevation/,
};
const MEANS = /\b(what (is|are|does)|mean|means|meaning|explain|define|difference between)\b/;

/** Takes the place of the runtime's model client when the visitor has given no key. */
export class ReadingClerk {
  constructor({ houses, today, current, trace, base = "", checkDay = () => ({ ok: true }) }) {
    Object.assign(this, { houses, today, current, trace, base, checkDay });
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
    const talk = messages.slice(0, last).filter(message => message.role === "user" || message.role === "assistant").map(message => ({ me: message.role === "user", text: String(message.content ?? "") })).filter(({ text }) => text);
    // Asked as the terms desk, which has no website tools: read the network's own list.
    if (![...offered].some(name => name.startsWith("website_"))) {
      return this.reply(ReadingClerk.define(asked, String(messages[0]?.content ?? "")), null, messages, onContentDelta, span);
    }
    if (!results.length) {
      // "Which of those": keep to the houses named in the last list.
      this.among = /\b(of|between) (those|these|them)\b/i.test(asked) ? [...talk].reverse().map(turn => this.mentioned(turn)).find(found => found.length > 1)?.map(house => house.name) : null;
      this.rule = [];
      this.lead = "";
      this.tell = null;
      this.queue = [];
      this.question = asked;
    }
    const step = results.length && this.queue.length ? this.queue.shift() : results.length > 1 ? { say: results.map(item => this.answer(this.question, item, messages.slice(last + 1))).join("\n\n") } : results.length ? { say: this.answer(this.question, results.at(-1), messages.slice(last + 1)) } : this.next(asked, talk);
    const name = step.tool && [`website_${step.tool}`, step.tool].find(item => offered.has(item));
    return this.reply(name ? "" : step.say ?? "I can't do that here.", name && { name, args: step.args }, messages, onContentDelta, span);
  }

  /** The meaning of a word, from the list in the terms desk's own instructions. */
  static define(asked, instructions) {
    const low = asked.toLowerCase();
    const found = [...instructions.matchAll(/^- ([A-Z][^:\n]{2,40}): (.+)$/gm)].filter(([, term]) => TERMS[term]?.test(low));
    return found.length ? found.slice(0, 2).map(([, term, meaning]) => `**${term}.** ${meaning}`).join("\n\n") : "That word is not in my list. A solicitor or an attorney can explain it.";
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

  /** Put right a word that is one slip away from one the records use, and no other. */
  mend(text) {
    this.known ??= new Set(JSON.stringify(this.houses).toLowerCase().match(/[a-z]{3,}/g));
    return String(text).replace(/[A-Za-z]{4,}/g, word => {
      const low = word.toLowerCase();
      if (this.known.has(low) || STOP.has(low) || SPELL.includes(low) || /^[A-Z]/.test(word)) return word;
      const near = SPELL.filter(right => Math.abs(right.length - low.length) < 2 && slip(low, right));
      return near.length === 1 ? near[0] : word;
    });
  }

  named(text) {
    const plain = ` ${words(text).concat(String(text).toLowerCase().match(/[\p{L}']+/gu) ?? []).join(" ")} `.toLowerCase();
    // "Weavers house" is The Weaver's House.
    const low = String(text).toLowerCase().replace(/['’]s\b/g, "s");
    // "An old place" and "in the small hours" are plain English, not houses.
    const plainly = short => new RegExp(`\\b(?:an?|in the|such an?|really|very) ${short}\\b`).test(low);
    const called = house => house.name.toLowerCase().replace(/'s\b/g, "s");
    const where = house => [called(house), house.id, called(house).replace(/^the /, "").replace(/ (ranch|house|farm|camp|lodge|court|hall)$/, ""), called(house).replace(/^the /, "")].map(form => low.indexOf(form)).find(at => at >= 0) ?? low.length;
    return this.houses.filter(house => {
      const name = called(house);
      const short = name.replace(/^the /, "").replace(/ (ranch|house|farm|camp|lodge|court|hall)$/, "");
      return low.includes(name) || low.includes(house.id) || (short.length > 5 && low.includes(short) && !plainly(short)) || (name.startsWith("the ") && low.includes(name.slice(4)) && !plainly(name.slice(4))) || plain.includes(` ${house.id} `);
    }).sort((a, b) => where(a) - where(b));
  }

  /** Houses in one turn of the talk. The office writes full names, so "dark timber" in a record is not one. */
  mentioned({ me, text }) {
    return me ? this.named(text) : this.houses.filter(house => text.includes(house.name)).sort((a, b) => text.indexOf(a.name) - text.indexOf(b.name));
  }

  /** Whether a message is about a house at all, in words that any record or buyer would use. */
  understood(low, named) {
    if (named || /\b(it|its|it's|there|here|this|that|house|home|place|ranch|property|they|them)\b/.test(low) || TOPICS.concat(PLAIN).some(([test]) => test.test(low))) return true;
    this.roots ??= new Set([...(JSON.stringify(this.houses.map(house => [house.facts, house.papers, house.worth, house.plan.levels.map(level => level.rooms), house.neighbourhood, house.history])).toLowerCase().match(/[a-z]{4,}/g) ?? []), ...ALIKE.flat(), ...ASKED_FOR].map(stem));
    const asked = words(low);
    const known = asked.filter(word => this.roots.has(stem(word))).length;
    return known > 0 && (this.current() || known >= asked.length / 2);
  }

  /** A house's facts and papers, with what it costs to keep. */
  papers(house) {
    return [...house.facts, ...(house.papers ?? []), { label: "Yearly cost", value: `${yearly(house).total}, from bills on file` }, { label: "Repairs due", value: house.keeping.due.join(" ") }];
  }

  /** The house a message is about when it names none: the open page, unless "it" points back to the one house just discussed. */
  subject(low, recent) {
    const here = this.houses.find(house => house.id === this.current());
    return recent.length === 1 && /\b(it|its|it's|there|that|they|them)\b/.test(low) ? recent[0] : here ?? recent[0];
  }

  /** Choose the one tool that fits the message, or something to say. */
  next(raw, talk) {
    const asked = this.mend(raw).replace(/\b(one|two|three|four|five|six|seven|eight|nine|ten|twelve|fifteen|twenty)(?: and a half)? million\b/gi, (all, word) => `${NUMBERS[word.toLowerCase()] + (/half/i.test(all) ? 0.5 : 0)} million`);
    this.question = asked;
    const low = asked.toLowerCase().replace(/[’]/g, "'");
    let houses = this.named(asked);
    const back = [...talk].reverse();
    const recent = () => back.map(turn => this.mentioned(turn)).find(found => found.length) ?? [];
    const here = this.houses.find(house => house.id === this.current());
    const office = back.find(turn => !turn.me)?.text ?? "";
    // "The second one" means the second house in the last answer that named several.
    const lists = () => back.filter(turn => !turn.me).map(turn => this.mentioned(turn)).find(found => found.length > 1) ?? [];
    /** The same question put to two houses, one after the other. */
    const ask = pair => {
      const [first, second] = pair.map(house => ({ tool: "read_house", args: { houseId: house.id } }));
      this.queue = [second];
      return first;
    };
    const nth = low.match(/\b(?:the )(first|1st|former|second|2nd|third|3rd|fourth|4th|fifth|5th|last|latter)(?: (?:one|house|ranch|place))?\b/)?.[1];
    if (nth && !houses.length && /\b(one|house|ranch|place|former|latter)\b/.test(low)) {
      const list = lists().length ? lists() : recent();
      const picked = /last|latter/.test(nth) ? list.at(-1) : list[PLACE_IN_LIST[nth]];
      if (picked) houses = [picked];
    }
    // "And the other one?" means the house of a pair that was not just discussed.
    if (!houses.length && /\bthe other(?: one| house| ranch| place)?\b/.test(low)) {
      const pair = lists().slice(0, 2);
      const just = back.map(turn => this.mentioned(turn)).find(found => found.length === 1)?.[0] ?? here;
      const other = pair.find(house => house !== just);
      if (other) houses = [other];
    }
    // "And Snowline?" asks the last question again, about another house.
    const before = back.find(turn => turn.me)?.text.replace(/^about [^:]{2,40}:\s*/i, "");
    const bare = words(this.houses.reduce((text, house) => text.replaceAll(house.name.toLowerCase(), " "), low)).filter(word => !houses.some(house => words(house.name).includes(word)));
    if (houses.length === 1 && before && !bare.length && /^\W*(?:and|so|what about|how about|ok(?:ay)? and|same)\b/.test(low) && !/\b(?:which|houses|ranches|compare|plan|viewing)\b/i.test(before)) {
      const again = this.houses.reduce((text, house) => text.replace(new RegExp(house.name, "gi"), "it"), before);
      this.question = again;
      return { tool: "read_house", args: { houseId: houses[0].id } };
    }
    // "Under $10 million", said after a list, narrows that list. The newest words come first, so they win.
    const fragment = text => !this.named(text).length && !/^\W*(?:who|what|when|where|why|how|which|is|are|does|do|can|has)\b/i.test(text) && (text.match(/[\p{L}\d']+/gu) ?? []).length < 9 && /^\W*(?:and|but|or|only|just|under|below|over|above|with|without|no|not|ones?|those|in|near|less|more|at least|up to|max|cheaper|also)\b/i.test(text);
    if (before && fragment(asked) && /\bfits?\.|^No house here fits|^By |^None of those/.test(office) && !/\bof (?:those|these|them)\b/.test(low)) {
      const chain = [asked];
      for (const turn of back.filter(one => one.me)) {
        chain.push(turn.text);
        if (!fragment(turn.text)) break;
      }
      return this.next(chain.map(text => text.replace(/[.?!]+\s*$/, "")).join(", "), []);
    }
    // A figure typed beside "can I afford it" is set against the price, and against nothing else.
    const typed = low.match(/([£$])?\s?(\d[\d.,]*)\s*(m|million|k|thousand)?\b/);
    if (typed && (typed[1] || typed[3]) && /\b(?:afford|enough)\b/.test(low)) {
      const house = houses[0] ?? this.subject(low, recent());
      if (house) {
        const sign = house.price.currency === "USD" ? "$" : "£";
        const has = Number(typed[2].replace(/,/g, "")) * ({ m: 1e6, million: 1e6, k: 1e3, thousand: 1e3 }[typed[3]] ?? 1);
        const says = `The ${sign === "$" ? "asking" : "guide"} price of **${house.name}** is ${sign}${house.price.amount.toLocaleString("en-GB")}.`;
        if (typed[1] && typed[1] !== sign) return { say: `${says} You typed ${typed[1] === "£" ? "pounds" : "dollars"}, and I have no exchange rate to go by.` };
        return { say: `${says} That is ${has >= house.price.amount ? "within" : "above"} the figure you typed. It leaves out taxes, fees and what the house costs to keep, which is ${yearly(house).total} a year from the bills on file.` };
      }
    }
    if (asksAboutBrief(low)) {
      return { say: notTold(this.base, low) };
    }
    // A request stays open while other questions are asked, until it is recorded, declined or dropped.
    const said = back.filter(turn => !turn.me).map(turn => turn.text);
    const open = said.findIndex(text => /^To request a viewing/.test(text));
    const closed = said.findIndex(text => /^(?:Recorded as|Nothing was requested|Dropped)/.test(text));
    const drafting = open >= 0 && open < 6 && (closed < 0 || open < closed) && (open === 0 || !/\?|^\W*(?:is|are|does|do|has|have|how|what|when|where|who|why|which)\b/.test(low));
    if (drafting && /\b(?:cancel|never ?mind|forget (?:it|that)|stop|leave it|no thanks|drop it|changed my mind)\b/.test(low)) {
      return { say: "Dropped. Nothing was requested." };
    }
    if (!TOPICS.some(([test]) => test.test(low))) {
      const say = !(drafting && (findSlot(asked) || findEmail(asked) || findDay(asked, this.today()))) && smallTalk(low, { base: this.base, here: houses[0] ?? here, named: houses.length > 0 });
      if (say) return { say };
    }
    if (PERSON.test(low)) {
      return { say: "The owners are made up, like the houses, so there is no name, number or address to give. A question can go on a viewing request instead, and it is asked on the day." };
    }
    // "What is chancel repair?" asks for a meaning, whatever house is open.
    if (!houses.length && Object.values(TERMS).some(test => test.test(low)) && (/\b(?:mean|means|meaning|define)\b/.test(low) || /\bwhat (?:is|are) (?:an? )?(?!the\b|this\b|its\b|your\b|my\b)[\w* ]{3,28}\??$/.test(low))) {
      return { tool: "terms_desk", args: { request: asked } };
    }
    const eachOfTwo = !houses.length && lists().length === 2 && /\b(?:each|both|either)\b/.test(low);
    if (eachOfTwo && TOPICS.some(([test]) => test.test(low))) {
      return ask(lists());
    }
    // "Which houses have fibre?" reads one line out of every record.
    const acrossAll = !houses.length && /\b(?:which|what|any|do any|list)\b.{0,24}\b(?:houses?|ranch(?:es)?|ones?|places?|homes?)\b/.test(low);
    if (houses.length < 2 && !acrossAll && !RANKS.slice(0, 4).some(([test]) => test.test(low)) && TOPICS.some(([test]) => test.test(low))) {
      const house = houses[0] ?? this.subject(low, recent());
      if (house) return { tool: "read_house", args: { houseId: house.id } };
    }
    if (OUT_OF_BOUNDS.test(low) && !/drawback|(?:worth|good to) know/.test(low) && !RANKS.slice(0, 4).some(([test]) => test.test(low)) && !(acrossAll && TOPICS.some(([test]) => test.test(low)))) {
      return { say: "I can't value a house, say what an owner would accept, or advise on lending, tax or law. I can read you its record, including the drawbacks and why it is for sale, or compare it with another house." };
    }
    if (/\b(?:within|in|under|for|on) my (?:budget|price|price range|limit)\b/.test(low) || /\b(brief|(?:fit|fits|match|matches|suit|suits|with|from) my answers|suit me|suits me|for me|match(es)? me|fit me)\b/.test(low)) {
      return { tool: "match_brief", args: {} };
    }
    if (MEANS.test(low) && !houses.length && Object.values(TERMS).some(test => test.test(low)) && (/\b(mean|means|meaning|explain|define|difference)\b/.test(low) || /\bwhat (is|are) (an? |the )?[\w* ]{3,24}\??$/.test(low))) {
      return { tool: "terms_desk", args: { request: asked } };
    }
    // "Which ranch would suit a man of 62?" No record can say. It gets a plain no, and the first thing worth asking.
    if (!houses.length && /\b(?:suit|suits|suitable|right|best|good|ideal|perfect)\b(?: for)? (?:a|an|someone|somebody|people|two|my|our|the)\b/.test(low) && /\b(?:which|what|any|house|ranch|place|one)\b/.test(low)) {
      const about = "I can't judge whom a house would suit. Find your house can weigh your own terms.";
      if (!/\b(?:ranch|ranches|west|western|montana|wyoming)\b/.test(low)) return { say: `${about} You can also tell me one need at a time, such as level access or no shared walls.` };
      this.lead = `${about} For a ranch, the first question is whether you can drive there in winter. `;
      return { tool: "search_houses", args: { office: "west", winterRoad: false } };
    }
    const visit = this.viewing(asked, low, houses, back, { drafting, office: drafting ? said[open] : office, recent, here }) ?? this.day(asked, low, houses, { office: said.slice(0, 4).find(text => PLANNED.test(text)) ?? "", recent, last: office });
    if (visit) return visit;
    if (!houses.length && /\b(see|visit|view|tour)\b/.test(low) && /\b(two|three|2|3|some|few|several)\b[\w ]{0,20}\b(houses|ranches|places|lodges|homes)\b/.test(low)) {
      return { say: "A day holds up to three houses from one office. Name them and a day, and I will put them in order with the drives and the state of each road. For example: plan a day at Sage Flat and Cottonwood Fork on 12 February." };
    }
    if (/\b(compare|versus|vs|difference|between|or)\b/.test(low) && houses.length >= 2) {
      return { tool: "compare_houses", args: { firstId: houses[0].id, secondId: houses[1].id } };
    }
    if (/\bcompare\b/.test(low)) {
      const pair = [...(houses.length === 1 && here ? [here] : []), ...houses, ...recent()].filter((house, i, list) => list.indexOf(house) === i);
      return pair.length >= 2 ? { tool: "compare_houses", args: { firstId: pair[0].id, secondId: pair[1].id } } : { say: "Which two houses should I compare? Give me both names." };
    }
    const measured = COMPARED.find(([test]) => test.test(low));
    const pair = lists().length === 2 ? lists() : [];
    const both = houses.length === 2 ? houses : recent().length === 2 ? recent() : pair;
    if (measured && both.length === 2) {
      return { tool: "compare_houses", args: { firstId: both[0].id, secondId: both[1].id } };
    }
    if (bare.length && (houses.length === 2 || (!houses.length && pair.length && /\b(?:which (?:one|is|has|of (?:them|those|the two))|both|either|each|they|them)\b/.test(low) && !/\b(?:houses|ranches)\b/.test(low)))) {
      return ask(houses.length === 2 ? houses : pair);
    }
    const about = houses[0] ?? this.subject(low, recent());
    if (/\b(show|open|see|look at|turn)\b/.test(low) && about) {
      const room = about.plan.levels.flatMap(level => level.rooms).find(one => one.kind !== "stair" && low.includes(one.name.toLowerCase()));
      if (room) {
        return { tool: "open_room", args: { houseId: about.id, roomId: room.id } };
      }
    }
    // Somebody shopping, by what they can spend or by asking what we suggest, means all twenty too.
    const spending = low.match(/(?:([£$])\s?([\d.,]*\d)\s?(m|million|k|thousand)?|\b([\d.,]*\d)\s?(m|million|k|thousand)?\s?(dollars|usd|pounds|gbp|quid))\b/);
    const shopping = !houses.length && (/\b(?:suggest|recommend|looking (?:for|to buy)|what (?:can|could) (?:i|we) (?:get|buy|have)|what (?:do|have) you (?:got|have))\b/.test(low) || Boolean(spending) && /\b(?:i|we)(?:'ve)? (?:have|got|can|could|want|need)\b|^\W*(?:for|with|around|about)\b/.test(low));
    // "Anything by the sea?" is about all twenty, whatever page is open.
    const general = shopping || !houses.length && /\b(houses|ranches|homes|anything|something|somewhere|anywhere|any others?|others|(?:is there|have you|got) (?:one|any)|which (?:house|ranch|place|ones?)|(?:do )?you (?:have|got)|oldest|newest)\b/.test(low) && !(here && /\b(?:it|its)\b/.test(low));
    // On a house's own page a question is about that house, unless it asks for others.
    const known = /\b(of|between) (those|these|them)\b/.test(low) ? null : here ?? (/\b(want|somewhere|something|anything|looking)\b|\b(?:i|we|you)(?:'d| \w+)? need\b|^\W*need\b/.test(low) ? null : recent().length === 1 ? recent()[0] : null);
    if (known && !general && !houses.length && !/\b(which(?! (?:floor|room|rooms|side|way|part|months?|season|wall|windows?)\b)|houses|ranches|homes|others?|elsewhere|list|all|every|similar|under|below|up to|at least|or more bed(room)?s|cheapest|largest|biggest|smallest)\b/.test(low) && (here || /\b(it|its|there|this|that)\b/.test(low) || /^\W*(?:(?:and|so|but|ok|okay|also)\W+)?(?:is|are|what|what's|whats|how|hows|does|do|has|can|who|when|where|why)\b/.test(low)) && this.understood(low, false)) {
      return { tool: "read_house", args: { houseId: (about ?? known).id } };
    }
    const filters = {};
    const need = wishes(low);
    // What the search action cannot be asked, such as "no garden", is kept as a rule for the list it returns.
    const rule = test => { this.rule.push(test); };
    const west = wanted(need, "\\b(?:west|western|ranch|ranches|montana|wyoming|yellowstone)\\b");
    if (wanted(need, "\\b(?:london|england|english|britain|uk)\\b")) filters.office = "london";
    if (west) filters.office = "west";
    for (const [place, source] of [["Montana", "\\bmontana\\b"], ["Wyoming", "\\bwyoming\\b"], ["London", "\\blondon\\b"]]) {
      const said = wanted(need, source);
      if (said && place !== "London") filters.region = place;
      if (said === false) rule(house => house.region !== place);
    }
    if (/\b(countryside|country house|rural england|english country|in the country|rural)\b/.test(need)) filters.region = "English countryside";
    else if (filters.office === "london" && /\b((in|around|near|central|inner) london|london (house|home|town ?house|flat|place)s?)\b/.test(need)) filters.region = "London";
    const count = low.match(/\b(\d|one|two|three|four|five|six|seven)\b(?: or more)? bed/)?.[1];
    if (count) filters.minBedrooms = Number(count) || ["", "one", "two", "three", "four", "five", "six", "seven"].indexOf(count);
    if (/\b(step-?free|level access|wheelchair|one floor|(can't|cannot|can not|unable to|struggles? to|hard to|not able to) (climb|manage|use|do)( the| any)? ?(stairs|steps)?|bad knees?|walking (frame|stick))\b/.test(need) || wanted(need, "\\b(?:stairs|steps|staircase)\\b") === false) filters.stepFree = true;
    for (const [key, source] of Object.entries({ garden: "\\bgardens?\\b", water: "\\b(?:river|creek|water|lake|stream|fishing|swim)\\b", study: "\\b(?:study|books|work from home|write|writes|writer|writing|office)\\b", modern: "\\b(?:modern|contemporary|new)\\b", stock: "\\b(?:cattle|horses?|stables?|livestock|cows|ride|riding)\\b", parking: "\\b(?:parking|garage)\\b", quiet: "\\b(?:quiet|peace|peaceful|silence|silent)\\b" })) {
      const said = wanted(need, source);
      if (said) filters[key] = true;
      else if (said === false) rule(house => !house.traits[key]);
    }
    if (wanted(need, "\\b(?:noise|noisy|loud)\\b") === false) filters.quiet = true;
    // Drawbacks a visitor may want to be without. The search takes some of them, and the list is cut by the rest.
    for (const [key, source] of Object.entries({ predators: "\\b(?:wolf|wolves|bears?|grizzl(?:y|ies)|predators?)\\b", listed: "\\b(?:un)?listed\\b", attached: "\\b(?:attached|shar(?:e|es|ed|ing) (?:a |any )?walls?|party walls?|terraced)\\b", needsWork: "\\b(?:needs? (?:any |some |a lot of )?work|work to (?:do|be done)|renovat\\w*|fixer|doing up|repairs?)\\b", remote: "\\b(?:remote|isolated|alone|middle of nowhere)\\b" })) {
      const said = wanted(need, source);
      if (said === null) continue;
      if (key === "predators" || key === "listed") filters[key] = said;
      else rule(house => Boolean(house.traits[key]) === said);
    }
    if (/\bdetached\b/.test(need)) rule(house => !house.traits.attached);
    if (/\b(?:move.?in ready|ready to move in(?:to)?|nothing to do|turn-?key)\b/.test(need)) rule(house => !house.traits.needsWork);
    const room = "library|studio|wine|cellar|nursery|tack room|bunk|dairy|boot room|darkroom|pantry|loft|workshop|gallery|sauna|barn|dressing room|larder|scullery".split("|").find(one => wanted(need, `\\b${one}`) !== null);
    if (room) {
      if (wanted(need, `\\b${room}`)) filters.room = room;
      else rule(house => !house.plan.levels.some(level => level.rooms.some(item => item.name.toLowerCase().includes(room))));
    }
    if (wanted(need, "\\b(?:land|acres|fields?|pasture)\\b")) filters.minAcres = 1;
    if (wanted(need, "\\bneighbou?rs?\\b") === false) rule(house => house.traits.remote);
    // Size is a matter of taste, so the answer says where the line was drawn.
    const size = !here && (wanted(need, "\\b(?:small|smaller|little|compact|cosy)\\b") ? "small" : wanted(need, "\\b(?:large|big|spacious|roomy|grand)\\b(?! piano)") ? "large" : null);
    if (size) {
      rule(house => size === "small" ? measure(house).squareMetres < SMALL : measure(house).squareMetres > LARGE);
      this.lead += size === "small" ? `I took small to mean under ${SMALL} square metres, or 2,700 square feet. ` : `I took large to mean over ${LARGE} square metres, or 5,400 square feet. `;
    }
    if (/\b(?:good|nice|great|with|a) views?\b/.test(need) && !here) this.lead += "The records do not judge views. ";
    if (/\bcouncil tax/.test(low)) filters.office = "london";
    if (/\bproperty tax/.test(low)) filters.office = "west";
    const topic = acrossAll && !RANKS.slice(0, 4).some(([test]) => test.test(low)) && TOPICS.find(([test]) => test.test(low));
    if (topic) {
      const lines = house => this.papers(house).filter(item => topic[1].test(item.label));
      const cut = /\b(?:cut|cuts|reduced|reductions?|dropped)\b/.test(low);
      rule(house => lines(house).length > 0 && (!cut || /\bcut\b/.test(lines(house)[0].value)));
      this.tell = house => lines(house).slice(0, 1).map(item => `${item.label}: ${item.value.replace(/\.$/, "")}.`).join(" ");
      return { tool: "search_houses", args: filters };
    }
    const winter = /\b(winter|january|february|december|snow|ploughed|plowed|all year|year[- ]round)\b/.test(low);
    if (winter && !houses.length && /\b(reach|open|easy|easiest|road|roads|drive|cars?|access|get (in|to)|plough|plow)/.test(low)) {
      Object.assign(filters, { office: "west", winterRoad: false });
    }
    const most = low.match(/\b(under|below|up to|less than|no more than|max(?:imum)?(?: of)?|budget(?: of| is)?|afford|have|spend|over|above|more than|at least)\s+(?:(?:about|around|roughly)\s+)?([£$])?\s*([\d.,]+)\s*(m|million|k|thousand)?\b(?:\s*(dollars|usd|pounds|gbp))?/);
    if (most && (most[2] || most[4])) {
      filters[/over|above|more|least/.test(most[1]) && !/no more/.test(most[1]) ? "minPrice" : "maxPrice"] = Number(most[3].replace(/,/g, "")) * ({ m: 1e6, million: 1e6, k: 1e3, thousand: 1e3 }[most[4]] ?? 1);
      filters.currency = most[2] === "$" || /dollar|usd/.test(most[5] ?? "") || (!most[2] && !most[5] && filters.office === "west") ? "USD" : "GBP";
    }
    if (shopping && spending && !filters.maxPrice && !filters.minPrice) {
      const dollars = spending[1] === "$" || /dollar|usd/.test(spending[6] ?? "");
      filters.maxPrice = Number((spending[2] ?? spending[4]).replace(/,/g, "")) * ({ m: 1e6, million: 1e6, k: 1e3, thousand: 1e3 }[spending[3] ?? spending[5]] ?? 1);
      filters.currency = dollars ? "USD" : "GBP";
    }
    if (!houses.length && (RANKS.some(([test]) => test.test(low)) || TROUBLE.test(low) && /\b(which|all|every|each|houses|ranches)\b/.test(low))) {
      return { tool: "search_houses", args: filters };
    }
    const narrowed = Object.keys(filters).length > 0 || this.rule.length > 0;
    const everything = /\b(all|every|list|twenty|what have you|for sale)\b/.test(low);
    if (!houses.length && (filters.minBedrooms || filters.maxPrice || filters.minPrice) && !/\b(it|this house|here)\b/.test(low)) {
      return { tool: "search_houses", args: filters };
    }
    if (!houses.length && /\b(which|what houses|houses|show me|list|find|any|something|somewhere|anything|house for|home for|looking for|want|need)\b/.test(low) && (narrowed || everything)) {
      return { tool: "search_houses", args: filters };
    }
    // Away from a house's own page, a need with no "it" in it is a search.
    const askingOn = recent().length === 1 && /^\W*(?:is|are|what|what's|whats|how|hows|does|do|has|can|who|when|where|why)\b/.test(low);
    if (narrowed && !houses.length && !here && !askingOn && !/\b(it|its|there|this|that)\b/.test(low)) {
      return { tool: "search_houses", args: filters };
    }
    if (narrowed && general) {
      return { tool: "search_houses", args: filters };
    }
    if (shopping) {
      return { tool: "match_brief", args: {} };
    }
    if (general) {
      return { say: LOST };
    }
    if (about && (houses.length || here || recent().length === 1 || /\b(it|its|there|this|that)\b/.test(low)) && this.understood(low, houses.length > 0)) {
      return { tool: "read_house", args: { houseId: about.id } };
    }
    if (/\b(which|house|houses|home|homes|ranch|ranches|somewhere|something|looking for|want|need|love|like)\b/.test(low) && !narrowed) {
      return { say: LOST };
    }
    return narrowed ? { tool: "search_houses", args: filters } : { say: PUZZLED };
  }

  /** A viewing, asked for in one message or over several. The newest detail wins, and a change is a detail. */
  viewing(asked, low, houses, back, { drafting, office, recent, here }) {
    const today = this.today();
    const changing = /\b(?:actually|instead|rather|change|make it|move it|switch|sorry)\b/.test(low);
    const reopened = changing && /^(?:Recorded as|Nothing was requested|Dropped)/.test(office);
    const wants = (/\bbook\b/.test(low) && (houses.length > 0 || /\b(?:it|this|there|me in)\b/.test(low))) || /\b(request|book|arrange|make)\b.*\b(viewing|visit|appointment)\b/.test(low) || (/\b(can|could|may) (i|we) (see|visit|view|come)\b|\b(like|want|love|hope) to (see|visit|view|come)\b/.test(low) && !/\b(two|three|some|houses|ranches|picture|photo|plan|record)s?\b/.test(low) && (findDay(asked, today) || /\b(viewing|visit|it|come|this)\b/.test(low) || houses.length));
    const detail = findDay(asked, today) || findSlot(asked) || findEmail(asked) || saidName(asked);
    const added = (drafting || reopened) && (detail || (houses.length && changing) || (drafting && !houses.length && !asked.includes("?") && / your name/.test(office) && bareName(asked)));
    if ((!wants && !added) || (wants && houses.length > 1)) return null;
    // Go back through the messages that belong to this request, and no further.
    const naming = turn => !turn?.me && /^To request a viewing.* your name/s.test(turn?.text ?? "");
    const theirs = [{ text: asked, free: drafting && / your name/.test(office) }];
    const first = back.findLastIndex((turn, i) => !turn.me && /^To request a viewing/.test(turn.text) && !back.slice(reopened ? 1 : 0, i).some(later => !later.me && /^(?:Recorded as|Nothing was requested|Dropped)/.test(later.text)));
    if (!wants) back.slice(0, first + 2).forEach((turn, i) => { if (turn.me) theirs.push({ text: turn.text, free: naming(back[i + 1]) && !turn.text.includes("?") }); });
    const pick = find => theirs.reduce((found, item) => found ?? find(item.text, item.free) ?? null, null);
    const own = back.filter(turn => turn.me).map(turn => turn.text);
    const house = houses[0] ?? (wants ? null : pick(text => this.named(text)[0]) ?? this.mentioned({ me: false, text: office })[0]) ?? (/\b(it|there)\b/.test(low) || !here ? recent()[0] : null) ?? here;
    const name = pick(saidName) ?? pick((text, free) => free && !this.named(text).length ? bareName(text) : null) ?? own.map(saidName).find(Boolean);
    const email = pick(findEmail) ?? own.map(findEmail).find(Boolean);
    const slot = pick(findSlot);
    let date = pick(text => findDay(text, today));
    const day = date ? this.checkDay(date) : { ok: true };
    if (!day.ok) date = null;
    const missing = [[house, "which house"], [date, day.ok ? "a day" : "another day"], [slot, "a time (morning or afternoon)"], [name, "your name"], [email, "an email address"]].filter(([value]) => !value).map(([, label]) => label);
    if (!missing.length) return { tool: "request_viewing", args: { houseId: house.id, date, slot, name, email } };
    const got = [date && dayInWords(date), slot, name, email].filter(Boolean);
    return { say: `To request a viewing${house ? ` of ${house.name}` : ""} I still need ${together(missing)}.${day.ok ? "" : ` ${day.reason}`}${got.length ? ` So far I have: ${got.join(", ")}.` : ""} You can write it here, change your mind, or use the form at the foot of the house's page. You will be asked to confirm before anything is recorded.` };
  }

  /** A day of viewings: a new one, or a change to the one just planned. */
  day(asked, low, houses, { office, recent, last }) {
    const today = this.today();
    if (office && !(houses.length && /\bplan\b[\w ]{0,20}\bday\b/.test(low))) {
      const stops = [...office.matchAll(/\*\*(\d\d:\d\d) to [\d:]+\*\* ([^\n]+)/g)].map(([, at, text]) => ({ at, house: this.houses.find(house => text.startsWith(house.name)) }));
      let ids = stops.map(stop => stop.house.id);
      const start = findStart(low);
      const date = findDay(asked, today);
      // "Swap Lantern House for The Tide House" says the same as "The Tide House instead of Lantern House".
      const traded = low.match(/\b(?:swap|replace|exchange|change|trade)\s+(.+?)\s+(?:for|with|to)\s+(.+)$/);
      const swap = traded && this.named(traded[1]).length && this.named(traded[2]).length ? [low, traded[2], traded[1]] : low.match(/^(.*)\b(?:instead of|rather than|and not)\b(.*)$/);
      if (swap && houses.length) {
        const [into, out] = [this.named(swap[1]), this.named(swap[2])];
        ids = [...new Set([...ids.filter(id => !out.some(house => house.id === id)), ...into.map(house => house.id)])];
      }
      const less = !swap && houses.length && /\b(?:drop|remove|skip|leave out|without|take out|not)\b/.test(low);
      const more = !swap && houses.length && !less && /\b(?:add|include|also|too|and|as well|plus|fit in)\b/.test(low) && !/\b(?:is|does|has|what|how|compare)\b/.test(low);
      if (!swap && /\b(?:swap|reverse|other way round|different order|the other order|first instead)\b/.test(low)) {
        return { say: "The order is the one with the shortest drive, so I keep it. You can change the day, the starting time or the houses." };
      }
      if (start || less || more || (swap && houses.length) || (date && /\b(?:instead|make it|change|move|actually|what about|how about|try|rather|on)\b/.test(low) && !houses.length)) {
        if (less) ids = ids.filter(id => !houses.some(house => house.id === id));
        if (more) ids = [...new Set([...ids, ...houses.map(house => house.id)])];
        if (ids.length > 3) return { say: "A day holds up to three houses. Tell me which one to leave out." };
        if (!ids.length) return { say: "That leaves no houses in the day. Name one to see instead." };
        const early = start ?? (stops[0].at !== "09:30" && !office.includes("snowmobile") ? stops[0].at : null);
        return { tool: "plan_viewing_day", args: { houseIds: ids, date: date ?? findDay(office.split(".")[0], today), ...(early && { start: early }) } };
      }
    }
    const naming = (houses.length > 0 && /^Tell me the houses/.test(last)) || (/^Which day\b/.test(last) && findDay(asked, today));
    const several = houses.length > 1 && findDay(asked, today) && /\b(see|visit|view|viewings?)\b/.test(low);
    if (naming || several || (/\b(plan|day|route|itinerary|tour)\b/.test(low) && /\b(viewing|visit|see|day)\b/.test(low) && (houses.length || /plan/.test(low)))) {
      const list = houses.length ? houses : recent();
      const date = findDay(asked, today);
      if (list.length && !date) {
        return { say: `Which day would you like for ${together(list.slice(0, 3).map(house => house.name))}?` };
      }
      if (!list.length) {
        return { say: "Tell me the houses, up to three from one office, and a day." };
      }
      const start = findStart(low);
      return { tool: "plan_viewing_day", args: { houseIds: list.slice(0, 3).map(house => house.id), date, ...(start && { start }) } };
    }
    return null;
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
      return "Nothing was requested. You can ask again at any time.";
    }
    if (receipt.status && receipt.status !== "succeeded") {
      return "I could not read that just now. Please look at the page itself.";
    }
    if (result.ok === false) {
      return result.reason;
    }
    const tool = turn.findLast(item => item.tool_calls)?.tool_calls.at(-1).function.name.replace("website_", "");
    if (tool === "search_houses") {
      if (this.rule.length) {
        const pass = this.houses.filter(house => this.rule.every(test => test(house))).map(house => house.name);
        result.houses = result.houses.filter(house => pass.includes(house.name));
        result.count = result.houses.length;
      }
      if (this.among) {
        result.houses = result.houses.filter(house => this.among.includes(house.name));
        result.count = result.houses.length;
        if (!result.count) return "None of those, by their records.";
      }
      if (!result.houses.length) {
        return "No house here fits all of that. Ask again with one thing fewer, or use Find your house, which shows the nearest.";
      }
      const low = asked.toLowerCase();
      const rank = this.tell ? null : RANKS.find(([test]) => test.test(low));
      const whole = entry => this.houses.find(house => house.id === entry.id);
      const list = rank ? [...result.houses].sort((a, b) => (rank[1](a, whole(a)) - rank[1](b, whole(b))) * rank[2]) : result.houses;
      const trouble = TROUBLE.test(low);
      const roads = JSON.parse(turn.findLast(item => item.tool_calls).tool_calls.at(-1).function.arguments).winterRoad === false;
      const head = this.tell ? "From each record." : rank?.[3] ?? (trouble ? "I do not rank them. This is the first thing against each." : roads ? `${["None", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "All"][result.count]} of the ten western houses ${result.count === 1 ? "stays" : "stay"} open to cars in a normal winter.` : result.count === 1 ? "One house fits." : `${["", "", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"][result.count] ?? result.count} houses fit.`);
      const steps = turn.some(item => item.tool_calls?.some(call => /"stepFree":true/.test(call.function.arguments)));
      if (this.tell) return `${this.lead}${head}\n\n${list.map(house => `**${house.name}**, ${house.place}. ${this.tell(whole(house))}`).join("\n\n")}`;
      const line = house => `**${house.name}**, ${house.place}. ${house.price}. ${roads ? `${house.winterRoad.replace(/\.$/, "")}. ` : trouble ? "" : steps ? `${house.levelAccess.replace(/\.$/, "")}. ` : rank?.[4] ? rank[4](house, whole(house)) : `${house.inOneLine} `}${roads ? "" : `Against it: ${house.drawback.split(/(?<=\.)\s/)[0]}`}`;
      const rest = list.slice(SHOWN).map(house => house.name);
      return `${this.lead}${head}\n\n${list.slice(0, SHOWN).map(line).join("\n\n")}${rest.length ? `\n\nAlso: ${rest.join(", ")}. Ask about any of them by name.` : ""}`;
    }
    if (tool === "read_house") {
      const said = parts(asked.replace(/^about [^:]{2,40}:\s*/i, "")).slice(0, 3);
      const replies = said.length > 1 ? [...new Set(said.map(part => this.read(result, part)))] : [this.read(result, asked.replace(/^about [^:]{2,40}:\s*/i, ""))];
      // The house is named once. A second answer says what it answers.
      return replies.map((text, i) => i ? `“${said[i].replace(/[?.!]+$/, "")}?” ${text.replace(/^From the record of \*\*.*?\*\*:\s*/, "").replace(/^\*\*.*?\*\*\. /, "").replace(/ I can add the question to a viewing request.*$/s, "")}` : text).join("\n\n");
    }
    if (tool === "compare_houses") {
      const [a, b] = result.houses;
      const measured = COMPARED.find(([test]) => test.test(asked.toLowerCase()));
      const row = measured && result.rows.find(item => item.label === measured[1]);
      if (row) {
        return `${row.label}. **${a.name}**: ${row.first}. **${b.name}**: ${row.second}.`;
      }
      const rows = result.rows.filter(row => !row.same && (!row.paper || row.label === "Yearly cost")).map(row => `| ${row.label} | ${row.first} | ${row.second} |`).join("\n");
      const has = (house, list) => list.length ? `Only at ${house.name}: ${list.join(", ")}.` : "";
      return `| | ${a.name} | ${b.name} |\n|---|---|---|\n${rows}\n\n${[has(a, result.onlyFirst), has(b, result.onlySecond)].filter(Boolean).join("\n\n")}\n\nAgainst ${a.name}: ${result.firstDrawbacks[0]}\n\nAgainst ${b.name}: ${result.secondDrawbacks[0]}`;
    }
    if (tool === "match_brief") {
      return result.matches.length
        ? `From your answers, matched on this device, ${result.matches.length === 1 ? "this one fits" : "these fit"}.\n\n${result.matches.map(item => `**${item.name}**, ${item.place}. ${item.about} Against it: ${item.drawback}`).join("\n\n")}`
        : "No house fits all of your answers. Find your house shows the nearest. I am not told what you wrote.";
    }
    if (tool === "plan_viewing_day") {
      return `${result.day}.\n\n${result.stops.map(stop => stop.kind === "snow" ? (stop.way === "in" ? `Leave the car. ${stop.miles} miles in by snowmobile, about ${timeInWords(stop.minutes)}.` : `Back out by snowmobile, about ${timeInWords(stop.minutes)}.`) : stop.kind === "drive" ? `Drive ${stop.miles} ${stop.miles === 1 ? "mile" : "miles"}, about ${timeInWords(stop.minutes)}.` : `**${stop.from} to ${stop.to}** ${stop.name}, ${stop.place}. ${stop.bring}`).join("\n\n")}\n\n${result.warning ? `${result.warning} ` : ""}${result.note}`;
    }
    if (tool === "open_room") {
      return `The model is open at the ${result.room.name.toLowerCase()}, ${result.room.floor.toLowerCase()}. ${result.room.size}. ${result.room.note}`;
    }
    if (tool === "request_viewing") {
      return `Recorded as ${result.request.reference}: ${result.request.house} (${result.request.label}), ${result.request.day}, ${result.request.slot}. ${result.request.note}`;
    }
    return "Done.";
  }

  /** One question put to one house's record. */
  read(result, asked) {
    const house = this.houses.find(one => one.id === result.id) ?? this.houses.find(one => one.name === result.name);
    const label = `**${result.name}**`;
    const plainly = text => text.toLowerCase().replace(/[^\p{L}\d ]/gu, "").replace(/\s+/g, " ").trim();
    // The three questions printed on the house's page have their lines chosen by hand, and the build checks them.
    const set = house?.answers?.[house.questions.findIndex(question => plainly(question) === plainly(asked))];
    if (set) {
      const all = linesOf(result);
      const lines = set.map(start => all.find(line => line.text.startsWith(start))).filter(Boolean);
      return `From the record of ${label}:\n\n${lines.map(line => `${line.show ?? line.text} (${line.from})`).join("\n\n")}`;
    }
    if (TROUBLE.test(asked.toLowerCase())) {
      const rest = asked.toLowerCase().replace(new RegExp(TROUBLE.source, "g"), " ").replace(/^about [^:]{2,40}:\s*/, "");
      const mine = words(result.name);
      const exact = (words(rest).every(word => mine.includes(word)) ? [] : lookUp(result, rest)).filter(line => line.score >= 2.5 && result.worthKnowing.some(item => item.text === line.text));
      const lines = exact.length ? exact.slice(0, 1).map(line => ({ text: line.text, from: line.from })) : result.worthKnowing.map(item => ({ text: item.text, from: source(item) }));
      return `Against **${result.name}**, from its record:\n\n${lines.map(line => `${line.text} (${line.from})`).join("\n\n")}`;
    }
    const question = asked;
    const bill = house && this.bill(house, question.toLowerCase(), label);
    if (bill) return bill;
    const topics = TOPICS.filter(([test]) => test.test(question.toLowerCase()));
    if (topics.length) {
      const facts = result.facts.filter(fact => topics.some(([, name]) => name.test(fact.label)));
      return facts.length ? `${this.lacks(question, facts.map(fact => fact.value)) ?? "From the record of"} ${label}:\n\n${facts.map(fact => `${fact.label}: ${fact.value.replace(/\.$/, "")}. (${source(fact)})`).join("\n\n")}` : silence(label);
    }
    if (/\b(?:best|right|good|nicest|worst) (?:time|season|month)\b|\bwhen should (?:i|we) (?:come|visit|see|go)\b|\b(?:through|round) the year\b|\bseasons\b/i.test(question) && result.throughTheYear.length) {
      return `From the diary of **${result.name}**:\n\n${result.throughTheYear.map(item => `${item.season[0].toUpperCase()}${item.season.slice(1)}: ${item.text} (${source(item)})`).join("\n\n")}`;
    }
    const subject = SUBJECTS.find(([test]) => test.test(question.toLowerCase()));
    if (subject) {
      const every = [...result.worthKnowing, ...result.facts.filter(fact => fact.label !== "Yearly cost").map(fact => ({ ...fact, text: `${fact.label}: ${fact.value}` })), ...result.neighbourhood.split(/(?<=\.)\s+/).map(text => ({ text, source: "the neighbourhood note" })), ...(house ? yearly(house).lines.map(line => ({ ...line, text: `${line.label}: ${line.amount} a year` })) : []), ...(house?.keeping.notCounted ? [{ text: house.keeping.notCounted, source: "Agency file" }] : [])];
      const said = every.filter(item => subject[1].test(item.text)).slice(0, 3);
      const unsaid = UNSAID.find(([test, name]) => test.test(question.toLowerCase()) && !said.some(item => name.test(item.text)));
      return said.length ? `${unsaid ? `The record does not mention ${unsaid[2]}. This is the nearest it has on` : "From the record of"} ${label}:\n\n${said.map(item => `${item.text} (${source(item)})`).join("\n\n")}` : silence(label);
    }
    const lines = lookUp(result, question);
    if (words(question).every(word => words(result.name).includes(word)) && /\b(?:who|when|where|why)\b/i.test(question)) {
      return silence(label);
    }
    if (words(question).every(word => words(result.name).includes(word)) && !PLAIN.some(([test]) => test.test(question.toLowerCase()))) {
      return `${label}. ${result.description}\n\nGood to know: ${result.worthKnowing[0].text}`;
    }
    const plain = PLAIN.find(([test]) => test.test(question.toLowerCase()));
    // "How much does it cost to heat?" is about heating, so the asking price is no answer.
    const more = plain === PLAIN[0] && words(question).some(word => !COST_WORDS.test(word) && !words(result.name).includes(word));
    if (plain && !(more && lines.length)) {
      return `${label}. ${plain[1](result)}`;
    }
    // The page's own list of what a house has is better than silence.
    const trait = lines.length ? null : HAS.find(([, test]) => test.test(question.toLowerCase()));
    if (trait) {
      return `We list ${label} as ${house.traits[trait[0]] ? "having" : "not having"} ${trait[2]}. The record says no more than that.`;
    }
    if (!lines.length && words(question).filter(word => !words(result.name).includes(word)).length > 0 && !/\b(tell|describe|about)\b/i.test(question)) {
      if (!words(question).some(word => this.understood(word, false))) {
        return `I did not follow that as a question about ${label}. Try other words.`;
      }
      return silence(label);
    }
    if (!lines.length) {
      return `${label}. ${result.description}\n\nGood to know: ${result.worthKnowing[0].text}`;
    }
    const lacks = this.lacks(question, lines.map(line => line.text));
    return `${lacks ?? "From the record of"} ${label}:\n\n${(lacks ? lines.slice(0, 2) : lines).map(line => `${line.show ?? line.text} (${line.from})`).join("\n\n")}`;
  }

  /** What one yearly bill came to, when a question names it and asks about money. */
  bill(house, low, label) {
    if (!ASKS_COST.test(low) || /\b(?:all|total|yearly|annual|running|repair|replace|new|fix)\w*\b/.test(low)) return null;
    const wants = BILLS.find(([test]) => test.test(low));
    if (!wants) return null;
    const lines = yearly(house).lines.filter(line => wants[1].test(line.label));
    if (lines.length) return `From the yearly bills of ${label}:\n\n${lines.map(line => `${line.label}: ${line.amount} a year. (${source(line)})`).join("\n\n")}`;
    return house.keeping.notCounted && wants[1].test(house.keeping.notCounted) ? `The record of ${label} gives no figure for insurance. ${house.keeping.notCounted.replace(/^Insurance\. /, "")}` : null;
  }

  /** Lines on the subject that leave out the very thing asked for: a price, a speed, a date. */
  lacks(question, texts) {
    const want = WANTS_A.find(([test]) => test.test(question.toLowerCase()));
    return want && !texts.some(text => want[1].test(text)) ? `The record ${want[2]}. This is the nearest it has on` : null;
  }
}
