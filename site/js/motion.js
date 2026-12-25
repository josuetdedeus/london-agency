// What moves with the page: the opening window, pictures coming into focus, the split screen,
// the road down the page, and the colour of whatever sits over a picture.
import { calm, el } from "./dom.js";
import { filmOf, hold, isHeld } from "./film.js";

const $$ = (selector, from = document) => [...from.querySelectorAll(selector)];
const clamp = value => Math.min(1, Math.max(0, value));

/** The words come after the film has had the screen to itself. */
function opening(signal) {
  const box = document.querySelector(".opening");
  if (!box) return;
  const first = document.documentElement.classList.contains("intro-on");
  const intro = document.querySelector(".intro");
  const done = () => {
    intro?.classList.add("gone");
    setTimeout(() => { document.documentElement.classList.remove("intro-on"); intro?.remove(); }, 260);
  };
  const say = () => box.classList.add("said");
  if (first && intro) {
    setTimeout(done, 1700);
    for (const name of ["pointerdown", "keydown", "wheel", "touchstart"]) addEventListener(name, done, { once: true, passive: true, signal });
  } else {
    intro?.remove();
  }
  if (calm()) say();
  else {
    setTimeout(say, first ? 3900 : 1500);
    for (const name of ["scroll", "keydown", "pointerdown"]) addEventListener(name, say, { once: true, passive: true, signal });
  }

  const strip = box.querySelector("[data-strip]");
  if (!strip) return;
  const film = filmOf(box.querySelector("[data-film]"));
  const buttons = film.cuts.map((cut, i) => el("button", { type: "button", "aria-label": `Scene ${i + 1} of ${film.cuts.length}`, "aria-current": String(i === 0), onclick: () => film.go(i) }, el("img", { src: `${cut.still}&w=220`.replaceAll("&amp;", "&"), alt: "", width: 110, height: 70 })));
  strip.replaceChildren(...buttons);
  film.addEventListener("cut", ({ detail }) => buttons.forEach((button, i) => { button.setAttribute("aria-current", String(i === detail)); button.style.setProperty("--run", 0); }));
  film.addEventListener("run", ({ detail }) => buttons[film.at].style.setProperty("--run", detail.toFixed(3)));
}

/** Pictures arrive a little out of focus and settle. Only those that were not on screen already. */
function focus(scope, signal) {
  if (calm()) return;
  const watcher = new IntersectionObserver(entries => entries.forEach(entry => {
    if (entry.isIntersecting || entry.boundingClientRect.bottom < 0) {
      entry.target.classList.remove("wait");
      watcher.unobserve(entry.target);
    }
  }), { rootMargin: "0px 0px -8% 0px" });
  signal.addEventListener("abort", () => watcher.disconnect());
  for (const item of $$(".pic, .hand", scope)) {
    if (item.getBoundingClientRect().top < innerHeight * 0.92) continue;
    item.classList.add("wait");
    watcher.observe(item);
  }
}

/** Dark ink over pale things and pale ink over dark ones, for the parts that never scroll. */
function tones() {
  const grounds = $$("[data-under]").map(box => ({ box, dark: box.dataset.under === "dark", over: box.matches(".stay > .melt"), aside: box.closest("[data-sideways]") }));
  const items = $$("[data-tone]");
  return () => {
    const rects = grounds.map(ground => ({ ...ground, rect: ground.box.getBoundingClientRect() })).filter(({ rect, aside }) => !aside && rect.bottom > 0 && rect.top < innerHeight && rect.width);
    const tone = items.map(item => {
      const own = item.getBoundingClientRect();
      const [x, y] = [own.left + own.width / 2, own.top + own.height / 2];
      const under = rects.filter(({ rect }) => rect.left <= x && rect.right >= x && rect.top <= y && rect.bottom >= y);
      const top = under.find(ground => ground.over) ?? under.at(-1);
      return top?.dark ? "pale" : "ink";
    });
    items.forEach((item, i) => { if (item.dataset.tone !== tone[i]) item.dataset.tone = tone[i]; });
  };
}

/** The two halves travel against each other, then lock. */
function split() {
  const box = document.querySelector("[data-split]");
  if (!box) return () => {};
  if (calm()) {
    box.style.setProperty("--s", 0.5);
    return () => {};
  }
  return () => {
    const { top, height } = box.getBoundingClientRect();
    const raw = clamp((-top / (height - innerHeight)) * 1.12) * 2;
    // Each picture rests for a moment before the next one comes.
    const step = Math.floor(raw);
    const part = clamp((raw - step - 0.16) / 0.68);
    box.style.setProperty("--s", ((step + part * part * (3 - 2 * part)) / 2).toFixed(4));
    const at = String(Math.min(2, step + Math.round(part)));
    if (box.dataset.at !== at) box.dataset.at = at;
  };
}

/** One pair goes past from side to side while the page is held still. */
function sideways(scope, signal) {
  const box = scope.querySelector("[data-sideways]");
  if (!box || calm()) return () => {};
  const track = box.querySelector(".side-track");
  const far = () => Math.max(0, track.scrollWidth - track.parentElement.clientWidth);
  const long = () => box.offsetHeight - innerHeight;
  // The keyboard can reach a picture that is still off to the side, so the page goes to it.
  track.addEventListener("focusin", ({ target }) => {
    const want = clamp((target.offsetLeft + target.offsetWidth / 2 - track.parentElement.clientWidth / 2) / Math.max(1, far()));
    scrollTo({ top: box.getBoundingClientRect().top + scrollY + want * long() });
  }, { signal });
  return () => {
    track.parentElement.style.setProperty("--x", `${(-far() * clamp(-box.getBoundingClientRect().top / Math.max(1, long()))).toFixed(1)}px`);
  };
}

/** On a phone the bar at the foot steps aside while the page is read, and returns on the way back up. */
function bar() {
  const rail = document.querySelector(".rail");
  let last = scrollY;
  rail?.classList.remove("away");
  return () => {
    const now = scrollY;
    if (Math.abs(now - last) < 8) return;
    const end = document.documentElement.scrollHeight - innerHeight * 1.5;
    rail?.classList.toggle("away", now > last && now > innerHeight * 0.5 && now < end);
    last = now;
  };
}

function lines() {
  const boxes = calm() ? [] : $$(".between");
  return () => boxes.forEach(box => {
    const { top, height } = box.getBoundingClientRect();
    box.style.setProperty("--p", clamp((innerHeight - top) / (innerHeight + height)).toFixed(4));
  });
}

/**
 * The road. One line leaves the rail under the opening, crosses the note and becomes the edge
 * between the two halves of the split. The rail's own line carries on, and fills as the page is read.
 */
function road(scope, signal) {
  const rail = document.querySelector(".rail");
  const run = () => rail?.style.setProperty("--read", clamp(scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)).toFixed(4));
  const from = scope.querySelector(".note");
  const fork = scope.querySelector(".split");
  if (!from || !fork || calm()) return run;
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("class", "road");
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS(NS, "path");
  svg.append(path);
  scope.prepend(svg);
  let [a, b, length] = [0, 0, 0];
  const draw = () => {
    const w = scope.clientWidth;
    a = innerHeight * 0.9;
    b = fork.getBoundingClientRect().top - scope.getBoundingClientRect().top + 40;
    svg.setAttribute("height", b);
    svg.setAttribute("viewBox", `0 0 ${w} ${b}`);
    path.setAttribute("d", w < 861 ? `M9 ${a}V${b - 150}C9 ${b - 60} ${w / 2} ${b - 110} ${w / 2} ${b}` : `M72 ${a}V${b - 260}C72 ${b - 90} ${w / 2} ${b - 170} ${w / 2} ${b}`);
    length = path.getTotalLength();
    path.style.strokeDasharray = `${length}`;
  };
  draw();
  const again = new ResizeObserver(draw);
  again.observe(scope);
  signal.addEventListener("abort", () => again.disconnect());
  return () => {
    run();
    const line = innerHeight * 0.72 - scope.getBoundingClientRect().top;
    path.style.strokeDashoffset = (length * (1 - clamp((line - a) / (b - a)))).toFixed(1);
  };
}

function menuFilms() {
  const menu = document.querySelector("#menu");
  const films = $$(".menu-films .film", menu);
  const show = event => {
    const i = event.target.closest?.("[data-shows]")?.dataset.shows;
    if (i !== undefined) films.forEach((film, at) => film.classList.toggle("on", at === Number(i)));
  };
  menu.addEventListener("pointerover", show);
  menu.addEventListener("focusin", show);
}

/** One button stops every film. */
function holding() {
  const word = () => $$("[data-hold]").forEach(button => {
    button.setAttribute("aria-pressed", String(isHeld()));
    button.querySelector("span").textContent = `${isHeld() ? "Play" : "Pause"} ${button.dataset.hold}`.trim();
  });
  if (!document.body.dataset.holding) {
    document.body.dataset.holding = "on";
    menuFilms();
    document.addEventListener("click", event => {
      if (event.target.closest("[data-hold]")) {
        hold(!isHeld());
        word();
      }
    });
  }
  word();
}

export function setUpMotion(scope, signal) {
  holding();
  opening(signal);
  focus(document, signal);
  const steps = [tones(), split(), sideways(scope, signal), bar(), lines(), road(scope, signal)];
  const run = () => steps.forEach(step => step());
  let waiting = false;
  const ask = () => {
    if (waiting) return;
    waiting = true;
    requestAnimationFrame(() => { waiting = false; run(); });
  };
  addEventListener("scroll", ask, { passive: true, signal });
  addEventListener("resize", ask, { signal });
  run();
}
