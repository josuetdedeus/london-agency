// Everything the page does. Each page is complete HTML on its own; this file adds the
// forms, the model, the assistant and page turns that keep the assistant's chat alive.
import { Ledger } from "./ledger.js";
import { addDays, DEMO_LABEL, money, timeInWords } from "./agency.js";
import { isEmpty, leaks, readAmount, weigh, WANTS } from "./brief.js";
import { EXAMPLES, toldSide } from "./sides.js";
import { askToConfirm, VIEWING_WORDS, viewingDetails } from "./confirm-dialog.js";
import { calm, el, parse, picture } from "./dom.js";
import { ModelView } from "./model-view.js";
import { Office } from "./office.js";
import { measure, roomSize } from "./plan.js";
import { refreshSound, setUpSound } from "./sound.js";
import { state } from "./state.js";

const ledger = new Ledger(() => state.brief);
ledger.watch();
const root = document.documentElement;
const west = root.dataset.take === "west";
const { base } = root.dataset;
const $ = (selector, from = document) => from.querySelector(selector);
const $$ = (selector, from = document) => [...from.querySelectorAll(selector)];
const main = () => $("#main");
const link = house => el("a", { href: `${base}houses/${house.id}/` }, house.name);
const listed = items => items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;

const office = new Office($("#office"));
let models = [];

// --- Rooms: one record, three views of it -------------------------------------------
function setUpRooms(holder) {
  const house = state.houses.find(item => item.id === holder.dataset.rooms);
  const imperial = house.office === "west";
  const card = $("[data-room-card]", holder);
  const hint = $("[data-model-hint]", holder);
  const levels = house.plan.levels;
  const levelOf = id => levels.findIndex(level => level.rooms.some(room => room.id === id));
  const view = new ModelView($("[data-model]", holder), house, ({ room, level }) => room ? choose(room) : open(level));
  models.push(view);

  function open(level) {
    view.open(level);
    const shown = String(level ?? holder.dataset.first);
    $$("[data-floor]", holder).forEach(item => item.classList.toggle("shut", item.dataset.floor !== shown));
    // On a phone a small floor can stand past the edge of its own plan. Slide to its first room.
    const plan = $$(".plan-figure", holder).find(item => item.dataset.floor === shown);
    if (plan && plan.scrollWidth > plan.clientWidth + 1) {
      const lefts = $$(".plan-room", plan).map(room => room.getBoundingClientRect().left);
      plan.scrollLeft += Math.min(...lefts) - plan.getBoundingClientRect().left - 24;
    }
    $$("[data-level]", holder).forEach(button => button.setAttribute("aria-pressed",String(button.dataset.level === String(level ?? ""))));
    if (hint) hint.textContent = level === null ? "Drag to turn it. Open a floor, then choose a room." : `${levels[level].name}. Choose a room.`;
    if (level === null) choose(null);
  }
  function choose(id) {
    const level = id ? levelOf(id) : -1;
    if (id && level < 0) {
      return false;
    }
    if (id && view.level !== level) {
      open(level);
    }
    view.choose(id);
    $$("[data-room]", holder).forEach(item => {
      item.classList.toggle("on", item.dataset.room === id);
      if (item.tagName === "BUTTON") item.setAttribute("aria-pressed", String(item.dataset.room === id));
    });
    card.hidden = !id;
    if (!id) {
      card.replaceChildren();
      return true;
    }
    const room = levels[level].rooms.find(item => item.id === id);
    const photo = house.photos.find(item => item.room === id);
    card.replaceChildren(...[
      photo && el("figure", {}, picture(photo, matchMedia("(max-width: 800px)").matches ? 1.5 : 1, "(max-width: 800px) 100vw, 200px", [240, 420, 640, 960])),
      el("div", {}, el("h3", {}, room.name), el("p", { class: "room-facts" }, `${levels[level].name}. ${room.kind === "outside" ? "" : `${roomSize(room, imperial)}.`}`), room.note && el("p", {}, room.note), el("p", { class: "source" }, ...(photo ? ["Photograph by ", el("a", { class: "credit", href: photo.credit, rel: "noopener" }, photo.by)] : ["There is no photograph of this room."]))),
    ].filter(Boolean));
    return true;
  }
  holder.addEventListener("click", event => {
    const button = event.target.closest("[data-level], [data-turn], [data-zoom], [data-room]");
    if (!button) return;
    if (button.dataset.level !== undefined) open(button.dataset.level === "" ? null : Number(button.dataset.level));
    else if (button.dataset.turn) view.turn(Number(button.dataset.turn));
    else if (button.dataset.zoom) view.zoom(Number(button.dataset.zoom));
    else if (button.dataset.room) {
      choose(button.dataset.room);
      if (button.closest(".room-list") && matchMedia("(max-width: 800px)").matches) {
        $(".stage", holder).scrollIntoView({ block: "start", behavior: calm() ? "auto" : "smooth" });
      }
    }
  });
  const hour = $("[data-hour]", holder);
  hour?.addEventListener("input", () => {
    const at = Number(hour.value);
    hour.setAttribute("aria-valuetext", at < 0.5 ? "Day" : at < 1.5 ? "Dusk" : "Night");
    view.light(at);
  });
  return { house, choose, levels };
}

/** A phone gets the totals and this season. The lines behind them open with a tap. */
function shorten() {
  $$("[data-fold]", main()).forEach(item => { item.open = false; });
  $$(".year", main()).forEach(list => {
    $(`[data-when="${root.dataset.season}"]`, list)?.classList.add("now");
    list.classList.add("one-season");
    const more = el("button", { type: "button", class: "plain year-more", onclick: () => { list.classList.remove("one-season"); more.hidden = true; } }, "The other three seasons");
    list.after(more);
  });
}

/** For the assistant: turn to the house, open the floor and light the room. */
state.openRoom = async (houseId, roomId) => {
  const house = state.houses.find(item => item.id === houseId);
  const level = house?.plan.levels.find(item => item.rooms.some(room => room.id === roomId));
  if (!level) {
    return { ok: false, reason: "There is no such room in that house's record." };
  }
  if (state.current() !== houseId) {
    await go(`${base}houses/${houseId}/`);
  }
  await ready;
  // On a phone the talk covers the page, so it steps aside and lets the room be seen.
  if (innerWidth <= 800 && $("#office").classList.contains("on")) setTimeout(() => office.close(), 1400);
  const holder = $("[data-rooms]");
  holder.scrollIntoView({ block: "start", behavior: calm() ? "auto" : "smooth" });
  rooms?.choose(roomId);
  const room = level.rooms.find(item => item.id === roomId);
  return { ok: true, house: house.name, label: DEMO_LABEL, room: { name: room.name, floor: level.name, size: roomSize(room, house.office === "west"), note: room.note ?? "" } };
};
let rooms = null;

/** Print with every photograph loaded, or after five seconds without the slow ones. */
async function printPage() {
  const images = $$("main img").filter(image => !image.closest(".next, .model"));
  images.forEach(image => { image.loading = "eager"; });
  await Promise.race([
    Promise.all(images.map(image => image.decode().catch(() => {}))),
    new Promise(done => setTimeout(done, 5000)),
  ]);
  print();
}

// --- Forms ---------------------------------------------------------------------------
const say = (form, text, bad = false) => {
  const status = $(".form-status", form);
  status.textContent = text;
  status.classList.toggle("bad", bad);
};
function setUpViewing(form) {
  const { firstDay, lastDay } = state.agency.viewingDays();
  form.date.min = firstDay;
  form.date.max = lastDay;
  form.date.addEventListener("change", () => {
    const house = state.agency.find(form.elements.houseId.value);
    say(form, (form.date.value && state.agency.travel(house, form.date.value)) ?? "");
  });
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const input = Object.fromEntries(new FormData(form));
    $$("[aria-invalid]", form).forEach(field => field.removeAttribute("aria-invalid"));
    const check = state.agency.checkViewing(input);
    if (!check.ok) {
      say(form, check.reason, true);
      const field = check.field && form.elements[check.field];
      field?.setAttribute?.("aria-invalid", "true");
      field?.focus?.();
      return;
    }
    if (!await askToConfirm({ ...VIEWING_WORDS, details: viewingDetails(check.viewing) })) {
      say(form, "Nothing was requested.");
      return;
    }
    const { request } = state.agency.requestViewing(input);
    form.replaceChildren(el("div", { class: "done", tabindex: "-1" }, el("h3", {}, `Recorded as ${request.reference}`), el("p", {}, `${request.house}, ${request.day}, in the ${request.slot}. ${request.note}`)));
    $(".done", form).focus();
  });
}

function setUpSift(form) {
  const items = $$("[data-house]");
  const run = () => {
    const data = new FormData(form);
    const number = key => {
      const value = Number(String(data.get(key) ?? "").replace(/[^\d.]/g, ""));
      return value > 0 ? value : undefined;
    };
    const filters = { minBedrooms: number("minBedrooms"), minAcres: number("minAcres"), maxPrice: number("maxPrice"), currency: data.get("currency") ?? "GBP" };
    for (const key of ["garden", "stepFree", "water", "quiet", "stock"]) if (data.get(key)) filters[key] = true;
    if (data.get("openRoad")) filters.winterRoad = false;
    const found = new Set(state.agency.search(filters).houses.map(house => house.id));
    items.forEach(item => { item.hidden = !found.has(item.dataset.house); });
    $$("section", main()).forEach(section => section.classList.toggle("bare", !$("[data-house]:not([hidden])", section)));
    $("[data-sift-status]").textContent = found.size === items.length ? "All twenty houses." : found.size === 0 ? "No house fits all of that. Remove one choice and try again." : found.size === 1 ? "One house fits." : `${found.size} houses fit.`;
  };
  form.addEventListener("input", run);
  form.addEventListener("reset", () => setTimeout(run));
  form.addEventListener("submit", event => event.preventDefault());
}

// A plan too wide for a phone fades at its edge, until it has been slid.
document.addEventListener("scroll", event => {
  if (event.target.classList?.contains("plan-figure")) event.target.classList.add("slid");
}, { capture: true, passive: true });

const table = (head, rows, caption) => el("table", { class: "facts versus" }, el("caption", { class: "sr" }, caption), el("thead", {}, el("tr", {}, head.map(text => el("th", { scope: "col" }, text || el("span", { class: "sr" }, "Fact"))))), el("tbody", {}, rows.map(([label, ...cells]) => el("tr", {}, el("th", { scope: "row" }, label), cells.map(text => el("td", {}, text))))));

async function setUpCompare(form) {
  const query = new URLSearchParams(location.search);
  for (const key of ["a", "b"]) if (state.agency.find(query.get(key))) form[key].value = query.get(key);
  if (form.a.value === form.b.value) form.b.selectedIndex = (form.b.selectedIndex + 1) % form.b.length;
  const { bounds, planSvg, roomsOf } = await import("./plan.js");
  const out = $("[data-compared]");
  const run = () => {
    const result = state.agency.compare(form.a.value, form.b.value);
    if (!result.ok) {
      out.replaceChildren(el("p", { class: "empty" }, result.reason));
      return;
    }
    history.replaceState(history.state, "", `?a=${form.a.value}&b=${form.b.value}`);
    const pair = [form.a.value, form.b.value].map(id => state.agency.find(id));
    // Both plans share one frame size, so a metre is the same length in each.
    const boxes = pair.map(house => bounds(roomsOf(house)));
    const w = Math.max(...boxes.map(([x0, , x1]) => x1 - x0));
    const d = Math.max(...boxes.map(([, y0, , y1]) => y1 - y0));
    const plan = (house, [x0, y0, x1, y1]) => {
      const level = house.plan.levels.find(item => item.name.startsWith("Ground")) ?? house.plan.levels[0];
      const [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2];
      const svg = parse(planSvg(house, level, { imperial: house.office === "west", frame: [cx - w / 2, cy - d / 2, cx + w / 2, cy + d / 2] })).body.firstChild;
      return el("figure", { class: "plan-figure" }, svg, el("figcaption", {}, `${house.name}, ${level.name.toLowerCase()}`));
    };
    const list = items => el("ul", {}, items.map(text => el("li", {}, text[0].toUpperCase() + text.slice(1))));
    const only = [result.onlyFirst, result.onlySecond];
    out.replaceChildren(
      el("div", { class: "versus-photos" }, pair.map(house => el("figure", {}, picture(house.photos[0], 1.5, "50vw", [480, 800, 1200]), el("figcaption", {}, link(house), `, ${house.place}`)))),
      table(["", ...result.houses.map(house => house.name)], result.rows.map(row => [row.label, row.first, row.second]), "The two houses, fact by fact"),
      only.some(items => items.length) ? el("div", { class: "versus-pair" }, pair.map((house, i) => only[i].length ? el("section", {}, el("h2", {}, `Only at ${house.name}`), list(only[i])) : null)) : "",
      el("div", { class: "versus-pair" }, pair.map((house, i) => el("section", {}, el("h2", {}, `Against ${house.name}`), el("ul", {}, (i ? result.secondDrawbacks : result.firstDrawbacks).map(text => el("li", {}, text)))))),
      el("h2", {}, "At the same scale"),
      el("div", { class: "versus-plans" }, pair.map((house, i) => plan(house, boxes[i]))),
      el("p", {}, el("button", { type: "button", class: "act", "data-ask": `Compare ${pair[0].name} and ${pair[1].name}` }, "Talk it through with the office")),
    );
    slides();
  };
  form.addEventListener("change", run);
  form.addEventListener("submit", event => event.preventDefault());
  run();
}

/** The live example on the home pages. It touches the visitor's own brief only when they carry it on. */
function setUpSides(section) {
  const form = $("form", section);
  const example = EXAMPLES[section.dataset.sides];
  const theirs = $("[data-sides-told]", section);
  const read = () => {
    const data = new FormData(form);
    return { ...example, ceiling: data.get("ceiling"), reasons: data.get("reasons"), wants: data.getAll("wants"), avoid: data.getAll("avoid") };
  };
  let wrote = false;
  let wait;
  form.addEventListener("input", () => {
    wrote = true;
    clearTimeout(wait);
    wait = setTimeout(() => {
      const side = toldSide(read(), state.houses);
      theirs.replaceChildren(...parse(side.html).body.childNodes);
      $("[data-sides-note]", section).textContent = form.ceiling.value.trim() && !readAmount(form.ceiling.value) ? "I could not read that amount yet. Write it in figures, such as 6,000,000." : "Your words now. They have not left this page.";
    }, 180);
  });
  form.addEventListener("submit", event => event.preventDefault());
  $("[data-sides-on]", section).addEventListener("click", () => {
    if (wrote) state.setBrief({ ...state.brief, ...read() }, state.remember);
  });
}

const BEST = 6;
function setUpBrief(form) {
  // The West counts in dollars until the visitor says otherwise.
  const { brief } = state;
  if (isEmpty(brief) && root.dataset.take === "west") brief.currency = "USD";
  const group = (figure = 0) => figure ? figure.toLocaleString("en-GB") : "";
  form.ceiling.value = group(brief.ceiling);
  form.currency.value = brief.currency;
  form.bedrooms.value = brief.bedrooms ?? "";
  form.reasons.value = brief.reasons;
  form.other.value = brief.other;
  form.remember.checked = state.remember;
  for (const key of ["places", "wants", "avoid"]) $$(`[name="${key}"]`, form).forEach(box => { box.checked = brief[key].includes(box.value); });
  const fits = $("[data-brief-fits]");
  const show = () => {
    const now = state.brief;
    const side = toldSide(now, state.houses, true);
    const box = $("[data-brief-told]");
    const wasOpen = $("details", box)?.open;
    box.replaceChildren(...parse(side.heard + side.exact).body.childNodes);
    if (wasOpen) $("details", box).open = true;
    $("[data-brief-check]").textContent = side.check;
    // On a phone the answer is a long way below the questions, so a bar carries the count.
    const bar = $("[data-fit-bar]");
    const count = weigh(now, state.houses).filter(item => !item.out).length;
    bar.hidden = isEmpty(now);
    bar.textContent = count ? `${count === 1 ? "1 house fits" : `${count} houses fit`}. See ${count === 1 ? "it" : "them"}` : "No house fits. See why";
    if (isEmpty(now)) {
      fits.replaceChildren(el("p", { class: "empty" }, "Nothing yet. Fill in as little as you like and the houses will sort themselves here."));
      return;
    }
    const all = weigh(now, state.houses);
    const restOpen = $("[data-rest]", fits)?.open;
    const open = all.filter(item => !item.out);
    const shut = all.filter(item => item.out);
    const by = id => state.agency.find(id);
    fits.replaceChildren(...[
      el("p", { class: "count" }, open.length ? `${open.length === 1 ? "One house is" : `${open.length} houses are`} within your limits.${open.length > BEST ? ` The six with most of what you like come first.` : ""}` : "No house is within all of your limits. Each is listed below with the reason."),
      open.length && el("ol", { class: "fits" }, open.slice(0, BEST).map(item => el("li", {}, picture(by(item.id).photos[0], 1.5, "220px", [220, 440, 660]), el("div", {}, el("h3", {}, link(by(item.id))), el("p", {}, `${by(item.id).place}. ${money(by(item.id).price)}.`), item.met.length || now.wants.includes("stepFree") ? el("p", {}, `Has: ${listed([...(now.wants.includes("stepFree") ? ["stepFree"] : []), ...item.met].map(want => WANTS[want].toLowerCase()))}.`) : null, item.missed.length ? el("p", {}, `Lacks: ${listed(item.missed.map(want => WANTS[want].toLowerCase()))}.`) : null, el("p", { class: "against" }, by(item.id).worth[0].text))))),
      open.length > BEST && el("details", { "data-rest": true, open: restOpen }, el("summary", {}, `The other ${open.length - BEST} that fit`), el("ul", { class: "shut" }, open.slice(BEST).map(item => el("li", {}, link(by(item.id)), `, ${by(item.id).place}. ${money(by(item.id).price)}.`)))),
      shut.length > 0 && el("details", { open: !open.length }, el("summary", {}, `${shut.length} ruled out, and why`), el("ul", { class: "shut" }, shut.map(item => el("li", {}, link(by(item.id)), `: ${listed(item.against)}.`)))),
      open.length && el("p", {}, el("button", { type: "button", class: "act", "data-ask": "Match my private brief" }, "Ask the office to match it")),
    ].filter(Boolean));
  };
  const there = new IntersectionObserver(([entry]) => $("[data-fit-bar]").classList.toggle("there", entry.isIntersecting || entry.boundingClientRect.top < 0));
  there.observe(fits.closest("section"));
  page.signal.addEventListener("abort", () => there.disconnect());
  const save = () => {
    const data = new FormData(form);
    state.setBrief({ ...Object.fromEntries(data), places: data.getAll("places"), wants: data.getAll("wants"), avoid: data.getAll("avoid") }, form.remember.checked);
    show();
  };
  form.addEventListener("input", save);
  form.addEventListener("submit", event => event.preventDefault());
  form.ceiling.addEventListener("blur", () => {
    const unread = form.ceiling.value.trim() && !state.brief.ceiling;
    if (unread) form.ceiling.setAttribute("aria-invalid", "true");
    else form.ceiling.removeAttribute("aria-invalid");
    if (unread) say(form, "I could not read that amount, so no price is set. Write it in figures, such as 6,000,000.", true);
    else {
      form.ceiling.value = group(state.brief.ceiling ?? 0);
      if ($(".form-status", form).classList.contains("bad")) say(form, "");
    }
  });
  const wiped = text => {
    for (const field of form.elements) {
      if (field.type === "checkbox") field.checked = false;
      else if (field.matches("input, textarea")) field.value = "";
    }
    form.currency.value = root.dataset.take === "west" ? "USD" : "GBP";
    show();
    say(form, text);
  };
  $("[data-brief-clear]", form).addEventListener("click", () => {
    state.clearBrief();
    wiped("Wiped from this browser.");
  });
  state.addEventListener("wiped", () => wiped("Wiped from another tab."), { signal: page.signal });
  show();
}

function setUpDay(form) {
  const { firstDay, lastDay } = state.agency.viewingDays();
  Object.assign(form.date, { min: firstDay, max: lastDay, value: form.date.value || addDays(firstDay, 20) });
  const out = $("[data-day-plan]");
  const run = () => {
    const ids = [form.one.value, form.two.value, form.three.value].filter(Boolean);
    const twice = ids.find((id, i) => ids.indexOf(id) !== i);
    const plan = state.agency.planDay(ids, form.date.value, form.start.value);
    if (!plan.ok) {
      out.replaceChildren(el("p", { class: "empty" }, plan.reason));
      return;
    }
    const by = id => state.agency.find(id);
    out.replaceChildren(
      el("div", { class: "day-map" }, dayMap(plan.stops.filter(stop => stop.kind === "house").map(stop => by(stop.id)))),
      el("div", { class: "day-list" }, el("h2", {}, plan.day), el("ol", {}, plan.stops.map(stop => stop.kind === "snow"
        ? el("li", { class: "drive" }, stop.way === "in" ? `Leave the car. ${stop.miles} miles in by snowmobile, about ${timeInWords(stop.minutes)}` : `Back out by snowmobile, about ${timeInWords(stop.minutes)}`)
        : stop.kind === "drive"
        ? el("li", { class: "drive" }, `${stop.miles} ${stop.miles === 1 ? "mile" : "miles"}, about ${timeInWords(stop.minutes)} by car`)
        : el("li", { class: "stop" }, el("span", { class: "time" }, `${stop.from} to ${stop.to}`), el("h3", {}, link(by(stop.id))), el("p", {}, stop.place), el("p", {}, stop.bring), el("p", { class: "against" }, `Check on the visit: ${by(stop.id).worth[0].text}`)))),
      twice && el("p", { class: "warning" }, `${by(twice).name} is chosen twice. It is planned once.`),
      plan.warning && el("p", { class: "warning" }, plan.warning),
      el("p", { class: "source" }, `Ends about ${plan.ends}. ${plan.note} ${DEMO_LABEL}.`),
      el("p", {}, el("button", { type: "button", class: "plain", onclick: printPage }, "Print the day"))),
    );
  };
  form.addEventListener("change", run);
  form.addEventListener("submit", event => event.preventDefault());
  run();
}

/** A plain drawn map: the stops in their true directions, with a mile scale. */
function dayMap(houses) {
  const NS = "http://www.w3.org/2000/svg";
  const svg = (tag, attrs, text) => {
    const node = document.createElementNS(NS, tag);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    if (text) node.textContent = text;
    return node;
  };
  const cos = Math.cos((houses[0].coords[0] * Math.PI) / 180);
  const all = state.houses.filter(house => house.office === houses[0].office);
  const at = house => [house.coords[1] * cos * 69, -house.coords[0] * 69];
  const near = houses.map(at);
  const span = Math.max(4, ...[0, 1].map(i => Math.max(...near.map(p => p[i])) - Math.min(...near.map(p => p[i])))) * 1.5;
  const mid = [0, 1].map(i => (Math.max(...near.map(p => p[i])) + Math.min(...near.map(p => p[i]))) / 2);
  const place = house => at(house).map((value, i) => Math.round(300 + ((value - mid[i]) / span) * 520));
  const points = houses.map(place);
  const box = svg("svg", { viewBox: "0 0 600 600", role: "img", "aria-label": `Map of the day: ${houses.map(house => house.name).join(", then ")}.` });
  for (let i = 0; i < 7; i++) box.append(svg("path", { class: "map-contour", d: `M-20 ${60 + i * 88}C140 ${20 + i * 88} 220 ${130 + i * 80} 360 ${70 + i * 88}S560 ${90 + i * 84} 640 ${40 + i * 90}` }));
  for (const house of all.filter(item => !houses.includes(item))) {
    const [x, y] = place(house);
    if (x > 20 && x < 580 && y > 20 && y < 580) box.append(svg("rect", { class: "map-other", x: x - 3, y: y - 3, width: 6, height: 6 }));
  }
  points.slice(1).forEach(([x, y], i) => {
    const [px, py] = points[i];
    const bend = [(px + x) / 2 + (y - py) * 0.16, (py + y) / 2 - (x - px) * 0.16];
    box.append(svg("path", { class: "map-road", d: `M${px} ${py}Q${bend[0]} ${bend[1]} ${x} ${y}` }));
  });
  points.forEach(([x, y], i) => {
    const right = x < 330;
    box.append(svg("rect", { class: "map-stop", x: x - 7, y: y - 7, width: 14, height: 14 }), svg("text", { class: "map-name", x: x + (right ? 18 : -18), y: y + 7, "text-anchor": right ? "start" : "end" }, houses[i].name));
  });
  const step = [1, 2, 5, 10, 20, 50, 100].find(value => (value / span) * 520 > 70) ?? 100;
  box.append(svg("path", { class: "map-scale", d: `M24 572v8h${Math.round((step / span) * 520)}v-8` }), svg("text", { class: "map-miles", x: 24, y: 562 }, step === 1 ? "1 mile" : `${step} miles`), svg("path", { class: "map-scale", d: "M572 580v-40m-6 10 6-10 6 10" }));
  return box;
}

function setUpKept(out) {
  const show = () => {
    const houses = state.kept.map(id => state.agency.find(id)).filter(Boolean);
    if (!houses.length) {
      out.replaceChildren(el("p", { class: "empty" }, "Nothing kept yet. Every house page has a button that says Keep this house."), el("p", {}, el("a", { href: `${base}houses/` }, "Go to the houses")));
      return;
    }
    out.replaceChildren(
      el("ol", { class: "keepsake" }, houses.map(house => el("li", {}, picture(house.photos[0], 1.5, "(max-width: 800px) 100vw, 50vw", [480, 900, 1400]), el("div", {}, el("h2", {}, link(house)), el("p", { class: "where" }, `${house.place}. ${money(house.price)}. ${DEMO_LABEL}.`), el("p", {}, house.intro), el("p", { class: "against" }, house.worth[0].text), el("p", {}, el("button", { type: "button", class: "plain", "data-keep": house.id, "aria-pressed": "true" }, "Remove it")))))),
      el("p", { class: "kept-acts" }, el("button", { type: "button", class: "act", onclick: printPage }, "Print as a small book"), houses.length > 1 && el("a", { href: `${base}compare/?a=${houses[0].id}&b=${houses[1].id}` }, "Set the first two side by side")));
  };
  show();
  listen("kept", show);
}

/** The home page carries a different diary note each day, from this side's own houses. */
function setUpToday(note) {
  const ours = state.houses.filter(house => (house.office === "west") === (root.dataset.take === "west"));
  const house = ours[Math.floor(Date.now() / 864e5) % ours.length];
  const { season } = root.dataset;
  const link = $("a", note);
  link.href = link.getAttribute("href").replace(/[^/]+\/$/, `${house.id}/`);
  $("span", link).textContent = house.seasons[season].text;
  $("small", link).textContent = `From the diary at ${house.name}, ${season}`;
}

/** Put a question to the site's own bridge, exactly as another site's assistant would. */
function setUpKnock(box) {
  const call = $("[data-knock-call]", box);
  const reply = $("[data-knock-reply]", box);
  let turn = 0;
  box.addEventListener("click", async event => {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const mine = ++turn;
    const { action: name, args } = button.dataset;
    $$("[data-action]", box).forEach(item => item.setAttribute("aria-current", String(item === button)));
    call.textContent = `${name}(${args === "{}" ? "" : args}) is on its way.`;
    reply.hidden = true;
    const { ActionBridgeClient } = await import("/runtime/action-transport.js");
    const client = new ActionBridgeClient(new URL("/bridge/action-bridge.html", location.href).href);
    let said;
    let allowed = true;
    try {
      await client.connect();
      said = await client.request("execute", { name, args: JSON.parse(args), requestId: crypto.randomUUID(), slyData: {} });
    } catch (error) {
      allowed = false;
      said = error.message;
    } finally {
      client.dispose();
    }
    if (mine !== turn) return;
    call.textContent = `${name}(${args === "{}" ? "" : args}) ${allowed ? "was answered." : "was refused."}`;
    reply.textContent = allowed ? JSON.stringify(said, null, 2) : said;
    reply.hidden = false;
  });
}

/** The buyer's adviser, when neighbours.json gives its address. "npm start" fills that in. */
async function setUpSecond(line) {
  const { adviser } = await fetch("/neighbours.json").then(response => response.json()).catch(() => ({}));
  if (!/^https?:\/\//.test(adviser ?? "")) return;
  $("a", line).href = new URL(line.dataset.second ? `#droveway/${line.dataset.second}` : "", adviser).href;
  line.hidden = false;
}

function setUpLedger(out) {
  const time = date => date.toLocaleTimeString("en-GB");
  const show = () => {
    const pictures = [...ledger.images];
    out.replaceChildren(
      el("section", {}, el("h2", {}, "Messages"), ledger.entries.length
        ? el("ol", { class: "sent" }, ledger.entries.map(entry => el("li", {}, el("details", {}, el("summary", {}, `${time(entry.at)}. To ${entry.host}. `, entry.found.length ? el("strong", {}, `It contained ${listed(entry.found)}.`) : "Nothing from your private brief was found in it."), entry.sent.length ? el("dl", { class: "pairs" }, entry.sent.map(part => el("div", {}, el("dt", {}, part.who), el("dd", {}, part.text)))) : el("p", {}, "It carried no message text.")))))
        : el("p", { class: "empty" }, "No message has left this page.")),
      el("section", {}, el("h2", {}, "Pictures"), pictures.length
        ? el("ul", {}, pictures.map(([host, count]) => el("li", {}, `${count} ${count === 1 ? "file" : "files"} fetched from ${host}. Its owner can see your internet address and which pictures were asked for, as with any picture on the web.`)))
        : el("p", { class: "empty" }, "No picture has been fetched from another computer.")),
      el("section", {}, el("h2", {}, "Your private brief"), el("p", {}, isEmpty(state.brief) ? "You have not written one." : `It is held in this browser${state.remember ? ", and kept after you close it" : " until you close the tab"}. It has not been sent.`), !isEmpty(state.brief) && ledger.entries.some(entry => entry.found.length) ? el("p", { class: "bad" }, "Part of it was typed into the chat and sent. See the messages above.") : ""),
    );
    if (!isEmpty(state.brief) && ledger.entries.some(entry => leaks(entry.own, state.brief).length)) {
      out.lastChild.children[1].textContent = "It is held in this browser. The form was not sent, but something in a chat message matched it.";
    }
  };
  show();
  ledger.addEventListener("change", show, { signal: page.signal });
}

// --- Page turns ----------------------------------------------------------------------
let page = new AbortController();
const listen = (name, run) => state.addEventListener(name, run, { signal: page.signal });
let ready = Promise.resolve();

function markKept() {
  $$("[data-keep]").forEach(button => {
    const on = state.kept.includes(button.dataset.keep);
    button.setAttribute("aria-pressed", String(on));
    if (!button.closest("[data-kept]")) button.textContent = on ? "Kept. Remove it" : "Keep this house";
  });
}

/** Names in a list bring up their photograph beside it. */
function setUpPeeks(scope) {
  const items = $$("[data-peek-for]", scope);
  const turn = event => {
    const id = event.target.closest?.("[data-peek]")?.dataset.peek;
    if (id) bring(id);
  };
  const bring = id => {
    if (!items.some(item => item.dataset.peekFor === id && !item.classList.contains("on"))) return;
    items.forEach(item => {
      item.classList.toggle("was", item.classList.contains("on"));
      item.classList.toggle("on", item.dataset.peekFor === id);
    });
  };
  // Down a long list the picture follows the line that is level with it, so a finger sees it too.
  const lines = $$(".register [data-peek]", scope);
  if (items.length && lines.length) {
    const watch = new IntersectionObserver(seen => seen.forEach(entry => { if (entry.isIntersecting) bring(entry.target.dataset.peek); }), { rootMargin: "-46% 0px -50% 0px" });
    lines.forEach(line => watch.observe(line));
    page.signal.addEventListener("abort", () => watch.disconnect());
  }
  if (items.length) {
    scope.addEventListener("pointerover", turn);
    scope.addEventListener("focusin", turn);
  }
}

function setUpTabs() {
  const tabs = $$(".tabs a");
  if (!tabs.length) return;
  const targets = tabs.map(tab => document.getElementById(tab.hash.slice(1)));
  const mark = () => {
    const line = innerHeight * 0.4;
    let now = -1;
    targets.forEach((target, i) => { if (target.getBoundingClientRect().top <= line) now = i; });
    // The West sets its land before its rooms, so read the order from the page.
    tabs.forEach((tab, i) => i === now ? tab.setAttribute("aria-current", "true") : tab.removeAttribute("aria-current"));
    const strip = $(".tabs ul");
    if (now >= 0 && strip.scrollWidth > strip.clientWidth) strip.scrollTo({ left: tabs[now].offsetLeft - strip.clientWidth / 2 + tabs[now].offsetWidth / 2 });
    const article = $("[data-house-page]").getBoundingClientRect();
    $(".tabs").style.setProperty("--walk", Math.min(1, Math.max(0, -article.top / Math.max(1, article.height - innerHeight))).toFixed(4));
    root.classList.toggle("past-title", article.top < -innerHeight * 0.55);
  };
  let waiting = false;
  addEventListener("scroll", () => {
    if (!waiting) {
      waiting = true;
      requestAnimationFrame(() => { waiting = false; mark(); });
    }
  }, { passive: true, signal: page.signal });
  mark();
}

/**
 * What moves as it comes into view: pictures lift a little, a drawing draws itself, the
 * brief opens like a book and the skyline runs from west to east. Each happens once.
 *
 * A drawing waits clipped to nothing, and a clipped box may never count as visible. So the
 * watcher always looks at something that is whole.
 */
function setUpReveals() {
  if (calm()) return;
  const waiting = new Map();
  const show = box => {
    waiting.get(box)?.forEach(item => item.classList.add("seen"));
    waiting.delete(box);
  };
  const watch = (margin, pairs) => {
    const watcher = new IntersectionObserver(entries => entries.forEach(entry => {
      // A fast scroll can jump past it, so above the window counts as seen too.
      if (entry.isIntersecting || entry.boundingClientRect.bottom < 0) {
        show(entry.target);
        watcher.unobserve(entry.target);
      }
    }), { rootMargin: margin });
    page.signal.addEventListener("abort", () => watcher.disconnect());
    for (const [box, item, name] of pairs) {
      if (box.getBoundingClientRect().top <= innerHeight) continue;
      item.classList.add(name);
      waiting.set(box, [...(waiting.get(box) ?? []), item]);
      watcher.observe(box);
    }
  };
  watch("0px 0px 4% 0px", $$(".plate:not(.lead):not(.cover-plate), .frame", main()).map(item => [item, item, "wait"]));
  watch("0px 0px -30% 0px", $$(".drawn-art", main()).map(item => [item.closest(".drawn") ?? item.parentElement, item, "wait"]));
  watch("0px 0px -36% 0px", $$(".sides, .ridge", main()).map(item => [item, item, "hold"]));
}

function setUpPage() {
  page.abort();
  page = new AbortController();
  models.forEach(model => model.dispose());
  models = [];
  rooms = null;
  root.classList.remove("past-title");
  if (innerWidth <= 800) shorten();
  setUpTabs();
  setUpReveals();
  setUpPeeks(main());
  markKept();
  refreshSound();
  setUpOptions();
  $$("[data-second]", main()).forEach(setUpSecond);
  $$("[data-knock]", main()).forEach(setUpKnock);
  $$("img", main()).forEach(image => {
    // The first picture can fail before this script runs.
    if (image.complete && image.currentSrc && !image.naturalWidth) image.classList.add("lost");
    else image.addEventListener("error", () => image.classList.add("lost"), { once: true });
  });
  const needs = $("[data-rooms], [data-viewing], [data-sift], [data-compare], [data-brief], [data-sides], [data-today], [data-day], [data-kept], [data-ledger]", main());
  ready = needs ? state.load().then(() => {
    const run = (selector, set) => { const node = $(selector, main()); if (node) return set(node); };
    rooms = run("[data-rooms]", setUpRooms) ?? null;
    run("[data-viewing]", setUpViewing);
    run("form[data-sift]", setUpSift);
    run("form[data-compare]", setUpCompare);
    run("[data-brief]", setUpBrief);
    run("[data-sides]", setUpSides);
    run("[data-today]", setUpToday);
    run("form[data-day]", setUpDay);
    run("[data-kept]", setUpKept);
    run("[data-ledger]", setUpLedger);
  }).catch(error => {
    console.error(error);
    main().prepend(el("p", { class: "trouble", role: "alert" }, "The records could not be read just now. ", el("button", { type: "button", class: "plain", onclick: () => location.reload() }, "Try again")));
  }) : Promise.resolve();
  return ready;
}

let turning;
/** Turn to another page of this take without losing the chat or the sound. */
async function go(href, { back = false } = {}) {
  const to = new URL(href, location.href);
  // "//name/" is a page here in the address bar but another computer to fetch, so the browser goes there itself.
  if (to.origin !== location.origin || to.pathname.startsWith("//")) {
    if (!back) location.href = to.href;
    return;
  }
  turning?.abort();
  turning = new AbortController();
  root.classList.add("turning");
  let next;
  try {
    const response = await fetch(to.pathname, { signal: turning.signal });
    next = parse(await response.text());
    if (!next.querySelector("#main")) throw new Error("Not a page of this site");
  } catch (error) {
    if (error.name !== "AbortError") location.href = to.href;
    return;
  }
  root.classList.remove("turning");
  if (!back) {
    history.replaceState({ y: scrollY }, "");
    history.pushState({ y: 0 }, "", to.href);
  }
  const swap = async () => {
    document.title = next.title;
    for (const [selector, attribute] of [['meta[name="description"]', "content"], ['meta[property="og:title"]', "content"]]) $(selector).setAttribute(attribute, next.querySelector(selector).getAttribute(attribute));
    main().replaceWith(document.adoptNode(next.querySelector("#main")));
    $$(".switch a").forEach((item, i) => { item.href = next.querySelectorAll(".switch a")[i].getAttribute("href"); });
    $$("a[href]").forEach(item => {
      if (item.closest(".tabs, .switch")) return;
      if (new URL(item.href).pathname === to.pathname) item.setAttribute("aria-current", "page");
      else item.removeAttribute("aria-current");
    });
    $("#contents").close();
    const spot = to.hash && document.getElementById(to.hash.slice(1));
    if (spot) spot.scrollIntoView();
    else scrollTo({ top: back ? history.state?.y ?? 0 : 0, behavior: "instant" });
    main().focus({ preventScroll: true });
    setUpPage();
  };
  root.dataset.way = back ? "back" : "on";
  if (document.startViewTransition && !calm()) {
    const turn = document.startViewTransition(swap);
    await turn.updateCallbackDone;
  } else {
    await swap();
  }
}

document.addEventListener("click", event => {
  const link = event.target.closest("a[href]");
  if (link && !event.defaultPrevented && !event.button && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && link.origin === location.origin && !link.target && !link.closest(".switch")) {
    if (link.pathname === location.pathname && link.hash) return;
    if (link.pathname.startsWith(base) && (base !== "/" || !link.pathname.startsWith("/west/")) && link.pathname.endsWith("/")) {
      event.preventDefault();
      go(link.href);
      return;
    }
  }
  const asker = event.target.closest("[data-ask]");
  if (asker) office.open(asker.dataset.ask);
  if (event.target.closest("[data-print]")) {
    printPage();
    return;
  }
  const keeper = event.target.closest("[data-keep]");
  if (keeper) {
    state.keep(keeper.dataset.keep);
    markKept();
  }
  const opener = event.target.closest("[data-open]");
  if (opener?.dataset.open === "contents") $("#contents").showModal();
  if (opener?.dataset.open === "office") $("#office").classList.contains("on") ? office.close() : office.open();
  if (event.target.closest("[data-close]") || event.target.id === "contents") $("#contents").close();
});
addEventListener("popstate", () => {
  if (document.body.dataset.path !== location.pathname) go(location.href, { back: true });
});
history.scrollRestoration = "auto";
new MutationObserver(() => { document.body.dataset.path = location.pathname; }).observe($("title"), { childList: true });
document.body.dataset.path = location.pathname;

// --- One alternative setting of type and colour for each take ------------------------
function setUpOptions() {
  $$("[data-options]").forEach(holder => {
    if (holder.children.length) return;
    const words = () => root.dataset.setting === "alternate" ? "Use the first type and colours" : "Try other type and colours";
    const button = el("button", { type: "button", class: "plain", onclick: () => {
      const on = root.dataset.setting !== "alternate";
      if (on) root.dataset.setting = "alternate";
      else delete root.dataset.setting;
      try {
        localStorage.setItem(`setting-${root.dataset.take}`, on ? "alternate" : "first");
      } catch {}
      $$("[data-options] button").forEach(item => { item.textContent = words(); });
    } }, words());
    holder.append(button);
  });
}

/** A plan wider than the window slides, so the keyboard must be able to reach it. */
const slides = () => $$(".plan-figure").forEach(figure => figure.scrollWidth > figure.clientWidth + 1 ? figure.setAttribute("tabindex", "0") : figure.removeAttribute("tabindex"));
addEventListener("resize", slides);
const topMark = () => root.classList.toggle("scrolled", scrollY > innerHeight * 0.7);
addEventListener("scroll", topMark, { passive: true });
topMark();

const line = $("[data-offline]");
const wire = () => { line.hidden = navigator.onLine; };
addEventListener("online", wire);
addEventListener("offline", wire);
wire();

setUpSound();
setUpPeeks($("#contents"));
$("#contents [data-peek-for]")?.classList.add("on");
setUpPage();
slides();
// The assistant waits until the page is quiet, or until somebody reaches for it. It must start
// by itself: the official check opens the page, touches nothing and expects a running assistant.
const reopen = (() => {
  try {
    const was = sessionStorage.getItem("office-open");
    sessionStorage.removeItem("office-open");
    return was;
  } catch {
    return null;
  }
})();
if (reopen) office.open();
for (const reach of ["pointerover", "focusin", "touchstart"]) {
  addEventListener(reach, event => { if (event.target.closest?.('[data-open="office"], [data-ask]')) office.start(); }, { passive: true });
}
const later = window.requestIdleCallback ?? (run => setTimeout(run, 1200));
const begin = () => later(() => office.start(), { timeout: 4000 });
if (document.readyState === "complete") begin();
else addEventListener("load", begin, { once: true });
