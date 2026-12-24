// The page: the list of homes, the compare form and the viewing form. The assistant
// (site-actions.js) calls the same Page.current.agency, so both share rules and state.
import { Agency, SLOTS } from "./agency.js";
import { DEMO_LABEL, HOMES } from "./homes.js";
import { askToConfirm, VIEWING_WORDS, viewingDetails } from "./confirm-dialog.js";

const byId = id => document.getElementById(id);

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) {
    node.textContent = text;
  }
  if (className) {
    node.className = className;
  }
  return node;
}

export class Page {
  /** The one page object, shared with site-actions.js and site.js. */
  static current = null;

  constructor(agency = new Agency()) {
    this.agency = agency;
  }

  start() {
    for (const area of Agency.areas()) {
      byId("search-area").append(new Option(area, area));
    }
    for (const home of HOMES) {
      for (const id of ["compare-first", "compare-second", "viewing-home"]) {
        byId(id).append(new Option(`${home.name} (${DEMO_LABEL})`, home.id));
      }
    }
    for (const slot of SLOTS) {
      byId("viewing-slot").append(new Option(slot === "morning" ? "Morning" : "Afternoon", slot));
    }
    const days = this.agency.viewingDays();
    byId("viewing-date").min = days.firstDay;
    byId("viewing-date").max = days.lastDay;
    byId("search-form").addEventListener("submit", event => this.onSearch(event));
    byId("compare-form").addEventListener("submit", event => this.onCompare(event));
    byId("viewing-form").addEventListener("submit", event => this.onViewing(event));
    this.showHomes(this.agency.search());
  }

  showHomes(result) {
    if (!result.ok) {
      byId("search-status").textContent = result.reason;
      return;
    }
    byId("search-status").textContent = `${result.count} of ${result.totalHomes} demo homes shown.`;
    byId("home-list").replaceChildren(...result.homes.map(home => {
      const card = element("article", undefined, "home");
      const photo = element("div", "Photo placeholder", "photo-placeholder");
      card.append(
        photo,
        element("p", home.label, "demo-label"),
        element("h3", home.name),
        element("p", `${home.price}. Bedrooms: ${home.bedrooms}. Bathrooms: ${home.bathrooms}. Floor area: ${home.floorArea}.`),
        element("p", `Outdoor space: ${home.outdoorSpace}. Step-free access: ${home.stepFreeAccess}.`),
        element("p", home.summary),
      );
      return card;
    }));
  }

  onSearch(event) {
    event.preventDefault();
    const number = id => (byId(id).value === "" ? undefined : Number(byId(id).value));
    this.showHomes(this.agency.search({
      area: byId("search-area").value,
      maxPrice: number("search-max-price"),
      minBedrooms: number("search-bedrooms"),
    }));
  }

  onCompare(event) {
    event.preventDefault();
    const result = this.agency.compare(byId("compare-first").value, byId("compare-second").value);
    byId("compare-status").textContent = result.ok ? result.priceDifference : result.reason;
    if (!result.ok) {
      byId("compare-result").replaceChildren();
      return;
    }
    const row = (tag, label, values) => {
      const line = element("tr");
      const head = element("th", label);
      head.setAttribute("scope", "row");
      line.append(head, ...values.map(value => element(tag, value)));
      return line;
    };
    const table = element("table");
    table.append(
      row("th", "Home", result.homes.map(home => `${home.name} (${home.label})`)),
      ...result.rows.map(item => row("td", item.label, [item.first, item.second])),
    );
    byId("compare-result").replaceChildren(table);
  }

  /** The page's own form asks for the same confirmation as the assistant. */
  async onViewing(event) {
    event.preventDefault();
    const details = {
      homeId: byId("viewing-home").value,
      date: byId("viewing-date").value,
      slot: byId("viewing-slot").value,
      name: byId("viewing-name").value,
      email: byId("viewing-email").value,
    };
    const check = this.agency.checkViewing(details);
    if (!check.ok) {
      byId("viewing-status").textContent = check.reason;
      return;
    }
    if (!await askToConfirm({ ...VIEWING_WORDS, details: viewingDetails(check.viewing) })) {
      byId("viewing-status").textContent = "No viewing was requested.";
      return;
    }
    const result = this.requestViewing(details);
    if (!result.ok) {
      byId("viewing-status").textContent = result.reason;
    }
  }

  /** Store a confirmed request and show it on the page. The assistant calls this too. */
  requestViewing(details) {
    const result = this.agency.requestViewing(details);
    if (result.ok) {
      const { reference, home, label, day, slot, note } = result.request;
      byId("viewing-status").textContent =
        `Viewing requested. Reference ${reference}: ${home} (${label}), ${day}, ${slot}. ${note}`;
    }
    return result;
  }
}

if (typeof document !== "undefined") {
  Page.current = new Page();
  Page.current.start();
}
