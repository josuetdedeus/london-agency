// Puts questions to other agencies' records, through the official bridge each one publishes.
// Every call is written down, and the page prints the list.
import { ActionBridgeClient } from "./runtime/action-transport.js";

export const log = [];
const heard = new Set();
export const onCall = tell => heard.add(tell);

export class Agency {
  constructor({ id, name, site, page, note }) {
    Object.assign(this, { id, name, site, page, note });
  }

  /** Ask the bridge which questions it takes. The names differ from site to site. */
  open() {
    this.ready ??= (async () => {
      const client = new ActionBridgeClient(new URL("bridge/action-bridge.html", this.site).href, this.name);
      await client.connect();
      const shared = await client.request("catalog");
      const one = start => shared.find(action => action.effect === "read" && action.name.startsWith(start));
      return { client, shared, search: one("search_"), read: one("read_") };
    })().catch(error => { this.ready = null; throw new Error(`${this.name} did not answer. ${error.message}`); });
    return this.ready;
  }

  async call(name, args = {}) {
    const { client } = await this.open();
    const entry = { at: new Date(), agency: this.name, name, args, answer: "waiting" };
    log.push(entry);
    try {
      // The bridge answers one question at a time.
      const value = await (this.queue = (this.queue ?? Promise.resolve()).catch(() => {}).then(() => client.request("execute", { name, args, requestId: crypto.randomUUID(), slyData: {} })));
      entry.answer = "answered";
      entry.size = JSON.stringify(value).length;
      return value;
    } catch (error) {
      entry.answer = "refused";
      entry.reason = error.message;
      throw error;
    } finally {
      heard.forEach(tell => tell());
    }
  }

  async houses() {
    const { search } = await this.open();
    if (!search) return [];
    this.list ??= this.call(search.name).then(found => (found.houses ?? found.properties ?? []).map(({ id, name, place, price, label, status }) => ({ id, name, place, price, label: label ?? status })));
    return this.list;
  }

  async record(id) {
    const { read } = await this.open();
    const record = await this.call(read.name, { [read.inputSchema.required[0]]: id });
    if (record.ok === false) throw new Error(record.reason);
    return record;
  }

  link(id) {
    return new URL(this.page.replace("{id}", encodeURIComponent(id)), this.site).href;
  }
}

export const agencies = (await (await fetch(new URL("agencies.json", import.meta.url))).json()).map(item => new Agency(item));
export const agency = id => agencies.find(item => item.id === id);
