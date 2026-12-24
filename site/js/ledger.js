// The record of what has left this page. It must load before the runtime, because it
// watches the browser's own fetch. It reads requests and never changes them.
import { leaks } from "./brief.js";

export class Ledger extends EventTarget {
  constructor(brief) {
    super();
    this.brief = brief;
    this.entries = [];
    this.images = new Map();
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
    this.entries.push({ at: new Date(), host: url.host, url: url.origin + url.pathname, body, sent: Ledger.sent(body), found: Ledger.found(body, this.brief()) });
    this.dispatchEvent(new Event("change"));
  }

  /**
   * Parts of the private brief that are in a request. A house in the public records can
   * cost exactly what the visitor could spend, so a figure counts only outside the records.
   */
  static found(body, brief) {
    let rest = body;
    try {
      rest = JSON.parse(body).messages.filter(message => message.role !== "tool").map(message => message.content ?? "").join("\n");
    } catch {
      // Something other than a model request. Search all of it.
    }
    return [...new Set([...leaks(rest, brief), ...leaks(body, { ...brief, ceiling: null })])];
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
