// The record of what has left this page. It must load before the runtime, because it
// watches the browser's own fetch. It reads requests and never changes them.
import { leaks } from "./brief.js";

export class Ledger extends EventTarget {
  constructor(brief) {
    super();
    this.brief = brief;
    const before = Ledger.stored();
    this.entries = before.entries.map(entry => ({ ...entry, at: new Date(entry.at) }));
    this.images = new Map(before.images);
    this.addEventListener("change", () => this.store());
  }

  /** The record lasts as long as the tab, through reloads. It never leaves the browser. */
  static stored() {
    try {
      const { entries, images } = JSON.parse(sessionStorage.getItem("left-record"));
      const whole = entry => typeof entry?.host === "string" && Array.isArray(entry.found) && Array.isArray(entry.sent) && !Number.isNaN(Date.parse(entry.at));
      return { entries: entries.filter(whole), images: images.filter(image => Array.isArray(image) && image.length === 2) };
    } catch {
      return { entries: [], images: [] };
    }
  }

  store() {
    try {
      sessionStorage.setItem("left-record", JSON.stringify({ entries: this.entries.slice(-60), images: [...this.images] }));
    } catch {
      // A full or blocked store: the record then lasts until the page is reloaded.
    }
  }

  watch() {
    const send = window.fetch.bind(window);
    window.fetch = (input, options) => {
      this.note(input, options);
      return send(input, options);
    };
    // Pictures come from the photo library's own servers, so its host sees each request.
    new PerformanceObserver(list => {
      for (const { name } of list.getEntries()) {
        const url = new URL(name, location.href);
        if (/^https?:$/.test(url.protocol) && url.origin !== location.origin && !this.entries.some(entry => entry.url === url.origin + url.pathname)) {
          this.images.set(url.host, (this.images.get(url.host) ?? 0) + 1);
          this.dispatchEvent(new Event("change"));
        }
      }
    }).observe({ type: "resource", buffered: true });
  }

  note(input, options = {}) {
    const url = new URL(input?.url ?? input, location.href);
    if (url.origin === location.origin) {
      return;
    }
    const body = typeof options.body === "string" ? options.body : "";
    this.entries.push({ at: new Date(), host: url.host, url: url.origin + url.pathname, own: Ledger.own(body).slice(0, 20000), sent: Ledger.sent(body), found: Ledger.found(body, this.brief()) });
    this.dispatchEvent(new Event("change"));
  }

  /**
   * Parts of the private brief that are in a request. A house in the public records can
   * cost exactly what the visitor could spend, so a figure counts only outside the records.
   */
  static found(body, brief) {
    const rest = Ledger.own(body);
    return [...new Set([...leaks(rest, brief), ...leaks(body, { ...brief, ceiling: null })])];
  }

  /** A request without the lines read from the houses' records. */
  static own(body) {
    try {
      return JSON.parse(body).messages.filter(message => message.role !== "tool").map(message => message.content ?? "").join("\n");
    } catch {
      return body;
    }
  }

  /** The newest things in a model request, in order, without the standing instructions. */
  static sent(body) {
    try {
      const { messages } = JSON.parse(body);
      const last = messages.findLastIndex(message => message.role === "user");
      return messages.slice(last).map(message => ({
        who: message.role === "tool" ? "Read from the houses' records" : message.role === "user" ? "Your words" : "The assistant's own request",
        text: String(message.content ?? message.tool_calls?.map(call => call.function.name.replace("website_", "").replaceAll("_", " ")).join(", ") ?? "").slice(0, 4000),
      }));
    } catch {
      return body ? [{ who: "Sent", text: body.slice(0, 4000) }] : [];
    }
  }
}
