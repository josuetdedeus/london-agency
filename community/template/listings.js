// The rules of the generated site. The page, its assistant and other sites' assistants all
// run these same functions.
export const SILENT = "The record does not say";
export const money = ({ amount, currency }) => new Intl.NumberFormat("en-GB", { style: "currency", currency, maximumFractionDigits: 0 }).format(amount);
const refuse = reason => ({ ok: false, reason });

export class Listings {
  constructor(records) {
    this.records = records;
    this.tags = [...new Set(records.flatMap(record => record.has))].sort();
  }

  find(id) {
    return this.records.find(record => record.id === id);
  }

  entry({ id, name, status, place, price, bedrooms, summary, has }) {
    return { id, name, status, place, price: money(price), ...(bedrooms !== undefined && { bedrooms }), summary, has };
  }

  search({ maxPrice, minBedrooms, currency, words = "", has = [] } = {}) {
    if (maxPrice !== undefined && !currency) {
      return refuse("Say which currency the price is in.");
    }
    const asked = words.toLowerCase().split(/\s+/).filter(Boolean);
    const found = this.records.filter(record =>
      (maxPrice === undefined || (record.price.currency === currency && record.price.amount <= maxPrice))
      && (minBedrooms === undefined || (record.bedrooms ?? 0) >= minBedrooms)
      && has.every(tag => record.has.includes(tag))
      && asked.every(word => `${record.name} ${record.place} ${record.summary} ${record.has.join(" ")}`.toLowerCase().includes(word)));
    return { ok: true, count: found.length, properties: found.slice(0, 20).map(record => this.entry(record)), ...(found.length > 20 && { note: "Only the first 20 are listed. Narrow the search." }) };
  }

  read(id) {
    const record = this.find(id);
    if (!record) {
      return refuse("There is no property with that id.");
    }
    return {
      ok: true, ...this.entry(record), facts: record.facts,
      worthKnowing: record.worth.length ? record.worth : "Nothing is recorded. That does not mean there is nothing.",
      ...(record.link && { link: record.link }), ifNotHere: `${SILENT}. Suggest asking the agency.`,
    };
  }

  compare(first, second) {
    const [a, b] = [this.find(first), this.find(second)];
    if (!a || !b || a === b) {
      return refuse("Choose two different properties.");
    }
    const labels = [...new Set([...a.facts, ...b.facts].map(fact => fact.label))];
    const value = (record, label) => record.facts.find(fact => fact.label === label)?.value ?? SILENT;
    return {
      ok: true, properties: [this.entry(a), this.entry(b)],
      facts: labels.map(label => ({ label, first: value(a, label), second: value(b, label) })),
      onlyFirst: a.has.filter(tag => !b.has.includes(tag)), onlySecond: b.has.filter(tag => !a.has.includes(tag)),
      firstWorthKnowing: a.worth, secondWorthKnowing: b.worth,
    };
  }

  /** Match a private brief. Runs in the visitor's browser; the assistant sees only this. */
  match({ ceiling, currency, bedrooms, wants = [], avoid = [] } = {}) {
    if (!ceiling && !bedrooms && !wants.length && !avoid.length) {
      return refuse("There is no private brief yet. The visitor can write one on the page. Do not ask for private figures in the chat.");
    }
    const fits = this.records.filter(record =>
      (!ceiling || (record.price.currency === currency && record.price.amount <= ceiling))
      && (!bedrooms || (record.bedrooms ?? 0) >= bedrooms)
      && !avoid.some(tag => record.has.includes(tag)))
      .map(record => ({ record, met: wants.filter(tag => record.has.includes(tag)) }))
      .sort((a, b) => b.met.length - a.met.length);
    return {
      ok: true,
      matches: fits.slice(0, 5).map(({ record }) => ({ id: record.id, name: record.name, status: record.status, has: record.has, drawback: record.worth[0]?.text ?? "None is recorded." })),
      note: "Matched on the visitor's own device. Their figures and reasons were not shared with you. Do not guess or ask about them.",
    };
  }
}
