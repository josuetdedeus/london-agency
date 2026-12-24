// What a careful buyer asks, and what an agency's record says to each question.
// No AI here. A question is answered, half answered ("touched"), or missing, and the rule is below.
//
// Each line is: id, question, why it matters, the label of the line that would answer it, and
// where else to look when no line has that label. FULL says what a whole answer must hold:
// a question with two parts is only half answered by a line that covers one of them.
const UK = [
  ["tenure", "Is it freehold or leasehold, and if leasehold, how many years are left?", "A short lease costs a great deal to extend.", /^tenure/i],
  ["council", "What is the council tax band and this year's bill?", "It is owed every year, whoever lives there.", /council tax/i],
  ["energy", "What is the energy rating, and when was it given?", "A certificate lasts ten years. Old ones describe a different house.", /energy|epc/i],
  ["heating", "What heats it, and how old is the boiler?", "Boilers last about fifteen years.", /^heating/i],
  ["bills", "What did heating and power cost last year?", "The bills are a better guide than the rating.", /running cost|yearly cost|bills|heating cost/i, /(heat|gas|oil|electric|pellets)[^.]{0,60}£/i],
  ["drains", "Is it on mains drainage?", "A private tank must meet rules that changed in 2020.", /drain|sewer|septic/i],
  ["flood", "Has it ever flooded, and what is the official flood risk?", "It decides whether you can insure it, and for how much.", /flood/i, /flood|tide/i],
  ["roof", "When was the roof last repaired, and who has the invoice?", "It is usually the largest repair a house needs.", /roof/i, /\bre-?roofed\b|\broof\b[^.]*\b(repair|relaid|replaced|leak|slates?|tiles?|new)\b|\b(repair|relaid|replaced|leak|new)[^.]*\broof\b/i],
  ["wiring", "When was the wiring last tested?", "Ask for the certificate. An old house may need rewiring.", /wiring|electrical/i, /\b(re)?wir(ed|ing)\b/i],
  ["movement", "Has it moved, cracked or been underpinned?", "Insurers ask, and so will your lender.", /subsidence|movement|structur/i, /\b(crack|underpin|subsidence|settle(d|ment)|lean)/i],
  ["damp", "Is there damp, and what has been done about it?", "Ask for the report as well as the answer.", /damp/i, /\bdamp\b/i],
  ["listing", "Is it listed, or in a conservation area?", "You may need consent to change even the windows.", /listing|conservation/i],
  ["rights", "Who else has rights over it?", "A path, a shared wall or an old promise passes to you with the house.", /rights|covenant/i],
  ["planning", "What has been given planning permission nearby?", "The view can change before you have unpacked.", /planning/i, /\bneighbour[^.]*\bconsent\b|planning (permission|application)|permission (has|was) (been )?(given|granted)/i],
  ["parking", "Where do you park?", "A permit is no promise of a space.", /parking/i, /\bpark(ing)?\b/i],
  ["broadband", "How fast is the broadband, measured?", "Ask for a test from the study, not the advertised speed.", /broadband|internet/i],
  ["sold", "When did it last sell, and for how much?", "It is a fair question about any price.", /last sold/i],
  ["why", "Why is it for sale, and how long has it been offered?", "A long wait is worth asking about.", /for sale/i],
];
const US = [
  ["deeded", "How much of the land is deeded?", "Leased land can be taken back.", /deeded/i],
  ["leases", "Do the grazing leases pass to a buyer?", "Many permits end at the sale, and the herd depends on them.", /grazing|leased/i],
  ["water", "What water rights come with it, and from what year?", "In a dry summer the oldest right is served first.", /water right/i],
  ["minerals", "Who owns the minerals underneath?", "If someone else does, they may be allowed to dig.", /mineral/i],
  ["access", "Is there a recorded right to use the road in?", "Without one, a neighbour's gate can close.", /(road|access) easement|legal access|right of way/i, /(road|access) easement|right of way/i],
  ["conservation", "Is any of it under a conservation easement?", "It can limit where you build, permanently.", /conservation/i, /conservation/i],
  ["road", "Who ploughs the road, and how many days was it closed last winter?", "You may be the answer.", /winter road/i],
  ["well", "How deep is the well, and what does it yield?", "Ask for the driller's log and a water test.", /\bwell\b/i, /\bwell\b(?= (is|was|gives|yields|water|runs|froze|pump))/i],
  ["septic", "How old is the septic system, and is there a permit?", "A new one is costly, and a frozen one is worse.", /septic|drain/i],
  ["fire", "Will an insurer cover it against wildfire, and at what price?", "Get the quotation before you make an offer.", /fire|insurance/i, /\b(wildfire|insurer|insurance)\b/i],
  ["tax", "What is the property tax, and would it change if the grazing stopped?", "Agricultural land is taxed at a lower rate.", /property tax/i],
  ["heating", "What heats it, and what did the fuel cost last winter?", "Propane comes by truck, when the truck can get in.", /^heating/i],
  ["power", "Is there a generator, and how long are the power cuts?", "The well pump stops when the power does.", /generator|power/i, /generator|power (goes|went|is|was) (out|off|cut)/i],
  ["fences", "What state are the fences in?", "They are priced by the mile.", /fenc/i],
  ["wildlife", "Which large animals come through?", "It decides how you keep feed, dogs and calves.", /seen here|wildlife/i],
  ["hospital", "How far is a hospital with an emergency room?", "Ask for the winter time as well as the miles.", /hospital/i],
  ["internet", "Is there internet good enough for a working call?", "Ask to make one while you are there.", /internet|broadband/i],
  ["why", "Why is it for sale, and how long has it been offered?", "A long wait is worth asking about.", /for sale/i],
];

const FULL = {
  council: /£/, flood: /\bnever\b|\bwater in \d{4}/i, energy: /^[A-G]\b.*\d{4}/, heating: /\b(19|20)\d\d\b|[$]\d/, broadband: /\d\s*(mb|megabit)/i, sold: /£|no price is recorded/i, why: /\bsince\b/i,
  leases: /pass|assign|agreement|^none/i, road: /\d+ (days|mornings)/i, septic: /\b(19|20)\d\d\b/, tax: /taxed as/i, internet: /fib(re|er)|cable/i, minerals: /./,
};
/** A line that only says nobody knows is no answer, whatever its label. */
const UNKNOWN = /\b(not known|unknown|none on file|not on file|has been ordered|we have asked|nobody has searched|no (record|permit) has been found)\b/i;
/** A second line of the record that can finish an answer: [question, the line's label, the part wanted]. */
const ALSO = { why: [/on the market/i, /.+/], flood: [/^against$/i, /[^.]*\bcentimetres of water in \d{4}[^.]*/i], heating: [/yearly cost/i, /[^.;]*\b(propane|firewood|fuel|power)\b[^;]*?[$][\d,]+/i], road: [/^against$/i, /[^.]*\b\d+ (days|mornings)\b[^.]*/i], fire: [/yearly cost/i, /\binsurance[^;]*?[$][\d,]+/i], bills: [] };

const monthsOld = (date, today) => {
  const [year, month] = String(date ?? "").split("-").map(Number);
  return year ? (today.getFullYear() - year) * 12 + today.getMonth() + 1 - (month || 1) : null;
};
/** "None" answers a table. A person needs the rest of the sentence. */
const NONE = { leases: "There are no grazing leases.", fences: "There are no fences.", minerals: "None come with the land." };
const spoken = (id, value) => NONE[id] ? value.replace(/^None(?=\.|$)\.?/, NONE[id]) : value;
/** The one sentence in a longer text that matches. */
const sentence = (text, pattern) => (String(text ?? "").match(/[^.!?;]+[.!?;]?/g) ?? []).find(part => pattern.test(part))?.trim().replace(/;$/, ".");

/** Go through a record with the questions that suit its country. */
export function secondReading(record, today = new Date()) {
  const west = /\$/.test(record.price);
  const facts = [...(record.facts ?? [])];
  if (record.tenure && !facts.some(fact => /^tenure/i.test(fact.label))) facts.unshift({ label: "Tenure", value: record.tenure, source: "The record" });
  const against = Array.isArray(record.worthKnowing) ? record.worthKnowing : [];
  const lines = (west ? US : UK).map(([id, ask, why, label, passing]) => {
    // The plainest label wins: "Grazing terms" before "Leased land".
    const fact = facts.find(item => label.test(item.label) && (id !== "leases" || /terms/i.test(item.label))) ?? facts.find(item => label.test(item.label));
    const [other, part] = ALSO[id] ?? [];
    const pool = id === "flood" || id === "road" ? against.map(item => ({ label: "Against", value: item.text })) : facts;
    const found = other && pool.filter(item => other.test(item.label)).map(item => item.value.match(part)?.[0].trim()).find(Boolean);
    const more = found && (id === "why" ? `On the market ${found[0].toLowerCase()}${found.slice(1)}` : found[0].toUpperCase() + found.slice(1));
    if (fact && id === "bills") {
      const said = fact.value.match(/[^.;]*\b(gas|oil|electricity|pellets|heating|power)\b[^.;]*£[\d,]+/gi);
      if (said) return { id, ask, why, state: "answered", says: `${said.map(text => text.trim()).map(text => text[0].toUpperCase() + text.slice(1)).join(". ")}.`, source: fact.source, date: fact.date, old: monthsOld(fact.date, today) > 12 };
    } else if (fact) {
      const says = [spoken(id, fact.value), more].filter(Boolean).map(text => text.replace(/[.;]?$/, ".")).join(" ");
      const whole = !UNKNOWN.test(says) && (FULL[id] ?? /./).test(says);
      return { id, ask, why, state: whole ? "answered" : "touched", says, source: fact.source, date: fact.date, old: monthsOld(fact.date, today) > 12 };
    }
    if (passing) {
      const near = [...against, ...facts.filter(item => !/yearly cost/i.test(item.label))].find(item => passing.test(item.text ?? item.value));
      if (near) return { id, ask, why, state: "touched", says: [sentence(near.text ?? near.value, passing), more && `${more}.`].filter(Boolean).join(" "), source: near.source, date: near.date, old: monthsOld(near.date, today) > 12 };
      const said = [record.description, record.history, record.summary].map(text => sentence(text, passing)).find(Boolean);
      if (said) return { id, ask, why, state: "touched", says: said, source: "The description" };
    }
    if (more) {
      const from = pool.find(item => other.test(item.label) && part.test(item.value));
      return { id, ask, why, state: "touched", says: `${more}.`, source: from.source, date: from.date, old: monthsOld(from.date, today) > 12 };
    }
    return { id, ask, why, state: "missing" };
  });
  return {
    name: record.name, place: record.place, price: record.price, label: record.label ?? record.status, against,
    missing: lines.filter(line => line.state === "missing"), touched: lines.filter(line => line.state === "touched"), answered: lines.filter(line => line.state === "answered"),
    asked: lines.length,
  };
}
