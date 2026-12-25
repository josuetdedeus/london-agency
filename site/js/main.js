// Runs every page. Each page is complete HTML on its own; this file adds the film, the forms,
// the assistant, and page turns that keep the talk with the assistant alive.
import { Ledger } from "./ledger.js";
import { isEmpty, weigh } from "./brief.js";
import { money } from "./agency.js";
import { askToConfirm, VIEWING_WORDS, viewingDetails } from "./confirm-dialog.js";
import { calm, el, parse, picture } from "./dom.js";
import { setUpFilms } from "./film.js";
import { setUpMotion } from "./motion.js";
import { Office } from "./office.js";
import { refreshSound, setUpSound } from "./sound.js";
import { state } from "./state.js";

const ledger = new Ledger(() => state.brief);
ledger.watch();
const root = document.documentElement;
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
    form.replaceChildren(el("div", { class: "done", tabindex: "-1" }, el("h3", {}, `Recorded as ${request.reference}`), el("p", {}, `${request.house}, ${request.day}, in the ${request.slot}. ${request.note}`)));
    $(".done", form).focus();
  });
}

/** Find your house. The answers go into the private brief in this browser, and nowhere else. */
function setUpFind(form) {
  const count = $("[data-find-count]", form);
  const clear = $("[data-find-clear]", form);
  const beside = $("[data-find-picture]", main());
  const results = $("[data-find-results]", main());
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
    count.textContent = isEmpty(brief) ? (results ? "" : "See your houses") : fits.length ? `${fits.length === 1 ? "One house" : `${fits.length} houses`}` : "No house fits all of that";
    if (beside && list.length && list[0].id !== shown) {
      shown = list[0].id;
      const photo = by(shown).photos[0];
      const next = el("a", { class: "pic wait", href: `/houses/${shown}/`, "aria-label": `${by(shown).name}, ${by(shown).place}` }, picture(photo, 1, "58vw", [640, 960, 1280]));
      beside.append(next);
      requestAnimationFrame(() => requestAnimationFrame(() => next.classList.remove("wait")));
      setTimeout(() => { while (beside.children.length > 1) beside.firstElementChild.remove(); }, 900);
    }
    if (results) answer(all, list);
  };
  /** The houses that fit, as pictures. Below them, the others and the plain reason for each. */
  const answer = (all, list) => {
    $("[data-find-empty]", main()).hidden = list.length > 0;
    const open = $("details", results)?.open;
    const out = all.filter(item => item.out);
    const line = house => el("span", { class: "label" }, el("b", {}, house.name), el("span", {}, house.place), el("span", {}, money(house.price)));
    results.replaceChildren(...[
      ...list.map(({ id }, i) => el("a", { class: `house found-${i % 3}`, href: `/houses/${id}/` }, el("div", { class: "pic" }, picture(by(id).photos[0], i % 3 ? 0.9 : 1.5, i % 3 ? "(max-width: 860px) 100vw, 30vw" : "(max-width: 860px) 100vw, 62vw", [640, 960, 1400])), line(by(id)))),
      !isEmpty(state.brief) && out.length > 0 && el("details", { class: "fold", open }, el("summary", {}, list.length ? "The others" : "Why each one is out"), el("ul", { class: "fold-in" }, out.map(item => el("li", {}, el("a", { href: `/houses/${item.id}/` }, by(item.id).name), `: ${item.against.join(", ")}`)))),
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

// --- Page turns ----------------------------------------------------------------------
let ready = Promise.resolve();
function setUpPage() {
  page.abort();
  page = new AbortController();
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
    if (!next.querySelector("#main") || next.documentElement.dataset.site !== root.dataset.site) throw new Error("Not a page of this site");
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
    const spot = to.hash && document.getElementById(to.hash.slice(1));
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
    if (link.pathname === location.pathname && link.hash) {
      link.closest("dialog")?.close();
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
