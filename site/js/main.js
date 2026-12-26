// Runs every page. Each page is complete HTML on its own; this file adds the film, the forms,
// the assistant, and page turns that keep the talk with the assistant alive.
import { Ledger } from "./ledger.js";
import { isEmpty, weigh } from "./brief.js";
import { DEMO_LABEL, money } from "./agency.js";
import { roomSize } from "./plan.js";
import { setUpRooms } from "./rooms.js";
import { askToConfirm, VIEWING_WORDS, viewingDetails } from "./confirm-dialog.js";
import { calm, el, parse, picture } from "./dom.js";
import { setUpFilms } from "./film.js";
import { setUpMotion } from "./motion.js";
import { Office } from "./office.js";
import { setUpKnock, setUpLedger, setUpSecond, setUpTold } from "./open-book.js";
import { refreshSound, setUpSound } from "./sound.js";
import { state } from "./state.js";

const ledger = new Ledger(() => state.brief);
ledger.watch();
const $ = (selector, from = document) => from.querySelector(selector);
const $$ = (selector, from = document) => [...from.querySelectorAll(selector)];
const main = () => $("#main");
const office = new Office($("#office"));

let page = new AbortController();
const listen = (name, run) => state.addEventListener(name, run, { signal: page.signal });

// --- Forms ---------------------------------------------------------------------------
const say = (form, text) => { $(".form-status", form).textContent = text; };

/** An enquiry follows the same rules as the assistant's request, and the same last question. */
function setUpEnquiry(form) {
  if (form.dataset.ready) return;
  form.dataset.ready = "on";
  const { firstDay, lastDay } = state.agency.viewingDays();
  Object.assign(form.date, { min: firstDay, max: lastDay });
  form.addEventListener("change", () => {
    const house = state.agency.find(form.elements.houseId.value);
    say(form, (house && form.date.value && state.agency.travel(house, form.date.value)) ?? "");
  });
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const input = Object.fromEntries(new FormData(form));
    $$("[aria-invalid]", form).forEach(field => field.removeAttribute("aria-invalid"));
    const check = state.agency.checkViewing(input);
    if (!check.ok) {
      say(form, check.reason);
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
    const house = state.agency.find(input.houseId);
    const fields = [...form.children];
    const again = () => {
      form.replaceChildren(...fields);
      form.elements.houseId.value = "";
      say(form, "");
      form.elements.houseId.focus();
    };
    form.replaceChildren(el("div", { class: "done", tabindex: "-1" },
      el("div", { class: "pic" }, picture(house.photos[0], 1.4, [40, 38, 100, 38])),
      el("h3", {}, `Recorded as ${request.reference}`),
      el("p", {}, `${request.house}, ${request.day}, in the ${request.slot}. ${request.note}`),
      el("p", { class: "done-next" }, el("a", { href: `/houses/${house.id}/`, onclick: () => form.closest("dialog")?.close() }, "Back to the house"), el("button", { type: "button", onclick: again }, "Ask about another house"))));
    $(".done", form).focus();
  });
}

const SAYS = { garden: "Garden", land: "Land", water: "Water", quiet: "Quiet", stock: "Livestock", study: "Room to work in", old: "Old house", modern: "Modern house", parking: "Room for cars" };
const capital = text => text[0].toUpperCase() + text.slice(1);
/** Find your house. The answers go into the private brief in this browser, and nowhere else. */
function setUpFind(form) {
  const count = $("[data-find-count]", form);
  const clear = $("[data-find-clear]", form);
  const beside = $("[data-find-picture]", main());
  const results = $("[data-find-results]", main());
  const go = $("[data-find-go]", form);
  const MOST = 3;
  const by = id => state.agency.find(id);
  const fill = () => {
    const { brief } = state;
    form.ceiling.value = brief.ceiling ? brief.ceiling.toLocaleString("en-GB") : "";
    form.currency.value = brief.currency;
    for (const key of ["places", "wants", "avoid"]) $$(`[name="${key}"]`, form).forEach(box => { box.checked = brief[key].includes(box.value); });
    if (form.reasons) {
      form.bedrooms.value = brief.bedrooms ?? "";
      form.reasons.value = brief.reasons;
      form.remember.checked = state.remember;
    }
  };
  let shown;
  const show = () => {
    const { brief } = state;
    const three = $$("[data-three] input", form);
    const full = three.filter(box => box.checked).length >= MOST;
    three.forEach(box => { box.disabled = full && !box.checked; });
    clear.hidden = isEmpty(brief);
    const all = weigh(brief, state.houses);
    const fits = all.filter(item => !item.out);
    const list = isEmpty(brief) ? [] : fits;
    if (go) go.hidden = isEmpty(brief);
    count.textContent = isEmpty(brief) ? (results ? "" : "See your houses") : fits.length ? `See ${fits.length === 1 ? "one house" : `${fits.length} houses`}` : "See the nearest";
    if (beside && list.length && list[0].id !== shown) {
      shown = list[0].id;
      const photo = by(shown).photos[0];
      const next = el("a", { class: "pic wait", href: `/houses/${shown}/`, "aria-label": `${by(shown).name}, ${by(shown).place}` }, picture(photo, 1.5, [100, 112, 100, 150]));
      beside.append(next);
      requestAnimationFrame(() => requestAnimationFrame(() => next.classList.remove("wait")));
      setTimeout(() => { while (beside.children.length > 1) beside.firstElementChild.remove(); }, 900);
    }
    if (results) answer(all, list);
    // What lies under the header has changed, though nothing has scrolled.
    dispatchEvent(new Event("scroll"));
  };
  /** The houses that fit, as pictures, each with what it has and lacks. If none fits, the nearest ones. */
  const answer = (all, list) => {
    const { brief } = state;
    $("[data-find-empty]", main()).hidden = !isEmpty(brief);
    const open = $("details", results)?.open;
    const near = isEmpty(brief) || list.length ? [] : all.toSorted((a, b) => a.against.length - b.against.length || b.score - a.score).slice(0, 3);
    const out = all.filter(item => item.out && !near.includes(item));
    const why = item => item.against.length ? capital(`${item.against.join(", ")}.`) : [...item.met.map(want => `${SAYS[want]}, yes.`), ...item.missed.map(want => `${SAYS[want]}, no.`)].join(" ");
    const line = item => el("span", { class: "label" }, el("b", {}, by(item.id).name), el("span", {}, by(item.id).place), el("span", {}, money(by(item.id).price)));
    results.replaceChildren(...[
      !isEmpty(brief) && el("h2", { class: "found-head" }, near.length ? "No house fits all of that. These are the nearest." : list.length === 1 ? "One house" : `${list.length} houses`),
      ...[...list, ...near].map((item, i) => el("a", { class: `house found-${i % 3}`, href: `/houses/${item.id}/` }, el("div", { class: "pic" }, picture(by(item.id).photos[0], i % 3 ? 1 : 1.5, i % 3 ? [33, 60, 100, 66] : [65, 82, 100, 66])), line(item), why(item) && el("span", { class: "found-note" }, why(item)))),
      !isEmpty(brief) && out.length > 0 && el("details", { class: "fold", open }, el("summary", {}, "The others"), el("ul", { class: "fold-in" }, out.map(item => el("li", {}, el("a", { href: `/houses/${item.id}/` }, by(item.id).name), `: ${item.against.join(", ")}`)))),
    ].filter(Boolean));
  };
  form.addEventListener("input", () => {
    const data = new FormData(form);
    // The home page asks less than the page of its own, so what it does not ask is left as it was.
    const boxes = key => [...state.brief[key].filter(value => !form.querySelector(`[name="${key}"][value="${value}"]`)), ...data.getAll(key)];
    state.setBrief({
      ...state.brief, ceiling: data.get("ceiling"), currency: data.get("currency"), places: boxes("places"), wants: boxes("wants"), avoid: boxes("avoid"),
      ...(form.reasons && { bedrooms: data.get("bedrooms"), reasons: data.get("reasons") }),
    }, form.remember ? form.remember.checked : state.remember);
    show();
  });
  form.ceiling.addEventListener("blur", () => { if (state.brief.ceiling) form.ceiling.value = state.brief.ceiling.toLocaleString("en-GB"); });
  form.addEventListener("submit", event => event.preventDefault());
  clear.addEventListener("click", () => { state.clearBrief(); fill(); show(); form.ceiling.focus(); });
  state.addEventListener("wiped", () => { fill(); show(); }, { signal: page.signal });
  fill();
  show();
}

// --- One house ------------------------------------------------------------------------
let rooms = null;
/** The parts of the record are folded away until somebody opens one. Only one is open at a time. */
function setUpParts(box) {
  const buttons = $$(".part-name button", box);
  const panel = button => document.getElementById(button.getAttribute("aria-controls"));
  const show = chosen => {
    buttons.forEach(button => {
      button.setAttribute("aria-expanded", String(button === chosen));
      panel(button).hidden = button !== chosen;
    });
    // A plan wider than the window slides, so the keyboard must be able to reach it.
    if (chosen) $$(".plan-figure", panel(chosen)).forEach(figure => figure.scrollWidth > figure.clientWidth + 1 && figure.setAttribute("tabindex", "0"));
  };
  buttons.forEach(button => button.addEventListener("click", () => {
    const opening = button.getAttribute("aria-expanded") !== "true";
    show(opening ? button : null);
    const top = button.getBoundingClientRect().top;
    if (opening && (top < 90 || top > innerHeight * 0.4)) scrollBy({ top: top - 110, behavior: calm() ? "auto" : "smooth" });
  }));
  box.addEventListener("open-part", ({ detail }) => show(buttons.find(button => button.parentElement.id === detail)));
  show(buttons.find(button => `#${button.parentElement.id}` === location.hash) ?? null);
}

/** For the assistant: turn to the house, open its plans and light the room. */
state.openRoom = async (houseId, roomId) => {
  const house = state.agency.find(houseId);
  const level = house?.plan.levels.find(item => item.rooms.some(room => room.id === roomId));
  if (!level) return { ok: false, reason: "There is no such room in that house's record." };
  if (state.current() !== houseId) await go(`/houses/${houseId}/`);
  await ready;
  // On a phone the talk covers the page, so it steps aside and lets the room be seen.
  if (innerWidth <= 860 && $("#office").classList.contains("on")) setTimeout(() => office.close(), 1400);
  $("[data-parts]").dispatchEvent(new CustomEvent("open-part", { detail: "plans" }));
  $("[data-rooms]").scrollIntoView({ block: "start", behavior: calm() ? "auto" : "smooth" });
  rooms.choose(roomId);
  const room = level.rooms.find(item => item.id === roomId);
  return { ok: true, house: house.name, label: DEMO_LABEL, room: { name: room.name, floor: level.name, size: roomSize(room, house.office === "west"), note: room.note ?? "" } };
};

/** The list of houses: both sides in pairs, or one side alone. The address says which. */
function setUpList(list) {
  const picks = $$("[data-pick]", main());
  const show = () => {
    const side = ["london", "west"].find(name => location.hash === `#${name}`) ?? "all";
    list.dataset.list = side;
    $$("[data-side]", list).forEach(card => { card.hidden = side !== "all" && card.dataset.side !== side; });
    // One side alone has the whole width, so its pictures need larger files.
    $$("img", list).forEach(image => { image.dataset.sizes ??= image.sizes; image.sizes = side === "all" ? image.dataset.sizes : "max(100vw, 118vh)"; });
    mark();
    picks.forEach(pick => pick.dataset.pick === side ? pick.setAttribute("aria-current", "true") : pick.removeAttribute("aria-current"));
  };
  picks.forEach(pick => pick.addEventListener("click", event => {
    event.preventDefault();
    history.replaceState(history.state, "", pick.dataset.pick === "all" ? location.pathname : `#${pick.dataset.pick}`);
    show();
  }));
  addEventListener("hashchange", show, { signal: page.signal });
  show();
}

/** One fine line in the bar, under the page that is open. A house belongs to Houses. */
function mark() {
  const { pathname, hash } = location;
  const at = href => href === pathname + (pathname === "/houses/" && ["#london", "#west"].includes(hash) ? hash : "");
  for (const link of $$(".bar-links a, .menu li a")) {
    const href = link.getAttribute("href");
    if (at(href)) link.setAttribute("aria-current", "page");
    else if (href === "/houses/" && /^\/houses\/./.test(pathname)) link.setAttribute("aria-current", "true");
    else link.removeAttribute("aria-current");
  }
}

// --- Page turns ----------------------------------------------------------------------
let ready = Promise.resolve();
function setUpPage() {
  page.abort();
  page = new AbortController();
  rooms?.view.dispose();
  rooms = null;
  $$("[data-parts]", main()).forEach(setUpParts);
  $$("[data-list]", main()).forEach(setUpList);
  mark();
  setUpFilms();
  setUpMotion(main(), page.signal);
  refreshSound();
  $$("img").forEach(image => {
    // The first picture can fail before this script runs.
    if (image.complete && image.currentSrc && !image.naturalWidth) image.classList.add("lost");
    else image.addEventListener("error", () => image.classList.add("lost"), { once: true });
  });
  ready = state.load().then(() => {
    $$("[data-viewing]").forEach(setUpEnquiry);
    $$("form[data-find]", main()).forEach(setUpFind);
    const holder = $("[data-rooms]", main());
    if (holder) rooms = setUpRooms(holder, state.agency.find(holder.dataset.rooms));
    $$("[data-told]", main()).forEach(box => setUpTold(box, state, page.signal));
    $$("[data-ledger]", main()).forEach(box => setUpLedger(box, ledger, state, page.signal));
    $$("[data-knock]", main()).forEach(setUpKnock);
    $$("[data-second]", main()).forEach(setUpSecond);
  }).catch(error => {
    console.error(error);
    main().prepend(el("p", { class: "trouble", role: "alert" }, "The records could not be read just now. ", el("button", { type: "button", class: "plain", onclick: () => location.reload() }, "Try again")));
  });
  return ready;
}

let turning;
/** Turn to another page without losing the talk or the sound. */
async function go(href, { back = false } = {}) {
  const to = new URL(href, location.href);
  // "//name/" is a page here in the address bar but another computer to fetch, so the browser goes there itself.
  if (to.origin !== location.origin || to.pathname.startsWith("//")) {
    if (!back) location.href = to.href;
    return;
  }
  turning?.abort();
  turning = new AbortController();
  let next;
  try {
    const response = await fetch(to.pathname, { signal: turning.signal });
    next = parse(await response.text());
    if (!next.querySelector("#main")) throw new Error("Not a page of this site");
  } catch (error) {
    if (error.name !== "AbortError") location.href = to.href;
    return;
  }
  if (!back) {
    history.replaceState({ y: scrollY }, "");
    history.pushState({ y: 0 }, "", to.href);
  }
  const swap = async () => {
    document.title = next.title;
    for (const [selector, attribute] of [['meta[name="description"]', "content"], ['meta[property="og:title"]', "content"]]) $(selector).setAttribute(attribute, next.querySelector(selector).getAttribute(attribute));
    main().replaceWith(document.adoptNode(next.querySelector("#main")));
    $$("dialog[open]").forEach(dialog => dialog.close());
    const spot = document.getElementById(to.hash.slice(1));
    spot?.closest("details")?.setAttribute("open", "");
    setUpPage();
    if (spot) spot.scrollIntoView();
    else scrollTo({ top: back ? history.state?.y ?? 0 : 0, behavior: "instant" });
    main().focus({ preventScroll: true });
    office.suggest();
  };
  if (document.startViewTransition && !calm()) await document.startViewTransition(swap).updateCallbackDone;
  else await swap();
}

document.addEventListener("click", event => {
  const link = event.target.closest("a[href]");
  if (link && !event.defaultPrevented && !event.button && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && link.origin === location.origin && !link.target) {
    if (link.pathname === location.pathname && (link.hash || location.hash)) {
      link.closest("dialog")?.close();
      if (link.hash) document.getElementById(link.hash.slice(1))?.closest("details")?.setAttribute("open", "");
      else {
        event.preventDefault();
        history.replaceState(history.state, "", link.pathname);
        dispatchEvent(new Event("hashchange"));
        scrollTo({ top: 0 });
      }
      return;
    }
    if (link.pathname.endsWith("/")) {
      event.preventDefault();
      go(link.href);
      return;
    }
  }
  const asker = event.target.closest("[data-ask]");
  if (asker) office.open(asker.dataset.ask);
  const opener = event.target.closest("[data-open]")?.dataset.open;
  if (opener === "office") {
    $("#menu").close();
    $("#office").classList.contains("on") ? office.close() : office.open();
  } else if (opener) {
    const dialog = document.getElementById(opener);
    $("#menu").close();
    const house = state.current();
    if (opener === "enquire" && house && dialog.querySelector("select")) dialog.querySelector("select").value = house;
    dialog.showModal();
  }
  if (event.target.closest("[data-close]") || event.target.matches("dialog.sheet")) event.target.closest("dialog").close();
});
addEventListener("popstate", () => {
  if (document.body.dataset.path !== location.pathname) go(location.href, { back: true });
});
new MutationObserver(() => { document.body.dataset.path = location.pathname; }).observe($("title"), { childList: true });
document.body.dataset.path = location.pathname;

const line = $("[data-offline]");
const wire = () => { line.hidden = navigator.onLine; };
addEventListener("online", wire);
addEventListener("offline", wire);
wire();

setUpSound();
document.getElementById(location.hash.slice(1))?.closest("details")?.setAttribute("open", "");
setUpPage();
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
export { listen, money, ready };
