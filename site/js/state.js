// What this page knows. The page, the assistant's actions and the confirmation dialog all
// use this one copy. The private brief lives here and in the browser's own store only.
import { Agency } from "./agency.js";
import { readBrief, STORE } from "./brief.js";

// A store is named, not passed: where the browser blocks it, even to mention it is an error.
const read = (store, key) => {
  try {
    return JSON.parse(globalThis[store].getItem(key));
  } catch {
    return null;
  }
};
const write = (store, key, value) => {
  try {
    if (value === null) globalThis[store].removeItem(key);
    else globalThis[store].setItem(key, JSON.stringify(value));
  } catch {
    // A full or blocked store means the page forgets when it closes. Nothing else breaks.
  }
};

class State extends EventTarget {
  constructor() {
    super();
    this.brief = readBrief(read("localStorage", STORE) ?? read("sessionStorage", STORE) ?? {});
    this.remember = Boolean(read("localStorage", STORE));
    const kept = read("localStorage", "kept-houses");
    this.kept = (Array.isArray(kept) ? kept : []).filter(id => typeof id === "string");
    // Two tabs hold a copy each, so a wipe in one is told to the others. Only the word is sent.
    this.tabs = globalThis.window && globalThis.BroadcastChannel ? new BroadcastChannel("private-brief") : null;
    this.tabs?.addEventListener("message", ({ data }) => {
      if (data === "wiped") {
        this.forget();
        this.dispatchEvent(new Event("wiped"));
      }
    });
    /** Set by the page: opens the timber model at a room. */
    this.openRoom = null;
  }

  /** The houses' records, fetched once. */
  load() {
    this.loading ??= fetch("/houses.json").then(response => {
      if (!response.ok) {
        throw new Error(`The records could not be read (${response.status}).`);
      }
      return response.json();
    }).then(({ houses }) => {
      this.houses = houses;
      this.agency = new Agency(houses);
      return houses;
    }).catch(error => {
      this.loading = undefined;
      throw error;
    });
    return this.loading;
  }

  /** The house this page is about, if it is about one. */
  current() {
    return document.querySelector("[data-house-page]")?.dataset.housePage ?? null;
  }

  setBrief(raw, remember) {
    this.brief = readBrief(raw);
    this.remember = remember;
    write("sessionStorage", STORE, this.brief);
    write("localStorage", STORE, remember ? this.brief : null);
    this.dispatchEvent(new Event("brief"));
  }

  /** Wipe the brief from this browser, in every tab. */
  clearBrief() {
    this.forget();
    this.tabs?.postMessage("wiped");
  }

  forget() {
    this.brief = readBrief({});
    this.remember = false;
    write("sessionStorage", STORE, null);
    write("localStorage", STORE, null);
    this.dispatchEvent(new Event("brief"));
  }

  keep(id) {
    this.kept = this.kept.includes(id) ? this.kept.filter(item => item !== id) : [...this.kept, id];
    write("localStorage", "kept-houses", this.kept);
    this.dispatchEvent(new Event("kept"));
  }
}

export const state = new State();
