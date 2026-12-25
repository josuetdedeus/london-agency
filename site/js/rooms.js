// One house's rooms, seen three ways from one record: the timber model, the plans and the list.
import { calm, el, picture } from "./dom.js";
import { ModelView } from "./model-view.js";
import { roomSize } from "./plan.js";

const $ = (selector, from) => from.querySelector(selector);
const $$ = (selector, from) => [...from.querySelectorAll(selector)];
const small = () => matchMedia("(max-width: 860px)").matches;

export function setUpRooms(holder, house) {
  const imperial = house.office === "west";
  const card = $("[data-room-card]", holder);
  const hint = $("[data-model-hint]", holder);
  const levels = house.plan.levels;
  const levelOf = id => levels.findIndex(level => level.rooms.some(room => room.id === id));
  const view = new ModelView($("[data-model]", holder), house, ({ room, level }) => room ? choose(room) : open(level));

  function open(level) {
    view.open(level);
    const shown = String(level ?? holder.dataset.first);
    $$("[data-floor]", holder).forEach(item => item.classList.toggle("shut", item.dataset.floor !== shown));
    slideToStart(shown);
    $$("[data-level]", holder).forEach(button => button.setAttribute("aria-pressed", String(button.dataset.level === String(level ?? ""))));
    hint.textContent = level === null ? "Drag to turn it. Open a floor, then choose a room." : `${levels[level].name}. Choose a room.`;
    if (level === null) choose(null);
  }
  /** On a phone a small floor can stand past the edge of its own plan. Slide to its first room. */
  function slideToStart(shown) {
    const plan = $$(".plan-figure", holder).find(item => item.dataset.floor === shown);
    if (!plan || plan.scrollWidth <= plan.clientWidth + 1) return;
    const lefts = $$(".plan-room", plan).map(room => room.getBoundingClientRect().left);
    plan.scrollLeft += Math.min(...lefts) - plan.getBoundingClientRect().left - 24;
  }
  function choose(id) {
    const level = id ? levelOf(id) : -1;
    if (id && level < 0) return false;
    if (id && view.level !== level) open(level);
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
      photo && el("figure", {}, picture(photo, small() ? 1.5 : 1, "(max-width: 860px) 100vw, 200px", [240, 420, 640, 960])),
      el("div", {}, el("h3", {}, room.name), el("p", { class: "room-facts" }, `${levels[level].name}. ${room.kind === "outside" ? "" : `${roomSize(room, imperial)}.`}`), room.note && el("p", {}, room.note)),
    ].filter(Boolean));
    return true;
  }
  holder.addEventListener("click", event => {
    const button = event.target.closest("[data-level], [data-turn], [data-zoom], [data-room]");
    if (!button) return;
    if (button.dataset.level !== undefined) open(button.dataset.level === "" ? null : Number(button.dataset.level));
    else if (button.dataset.turn) view.turn(Number(button.dataset.turn));
    else if (button.dataset.zoom) view.zoom(Number(button.dataset.zoom));
    else {
      choose(button.dataset.room);
      if (button.closest(".room-list") && small()) $(".stage", holder).scrollIntoView({ block: "start", behavior: calm() ? "auto" : "smooth" });
    }
  });
  const hour = $("[data-hour]", holder);
  hour.addEventListener("input", () => {
    const at = Number(hour.value);
    hour.setAttribute("aria-valuetext", at < 0.5 ? "Day" : at < 1.5 ? "Dusk" : "Night");
    view.light(at);
  });
  $$(".plan-figure", holder).forEach(figure => figure.addEventListener("scroll", () => figure.classList.add("slid"), { once: true, passive: true }));
  return { choose, view };
}
