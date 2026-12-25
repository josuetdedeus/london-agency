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
  const grounds = $$("[data-under]").map(box => ({ box, dark: box.dataset.under === "dark", over: box.matches(".stay > .melt") }));
  const items = $$("[data-tone]");
  return () => {
    const rects = grounds.map(ground => ({ ...ground, rect: ground.box.getBoundingClientRect() })).filter(({ rect }) => rect.bottom > 0 && rect.top < innerHeight && rect.width);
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
 * The road. One line leaves the opening, parts in two at the split, and the two run down either
 * side of the page behind the pictures until they meet again at the end.
 */
function road(scope, signal) {
  const from = scope.querySelector(".note");
  const fork = scope.querySelector(".split");
  const to = scope.querySelector(".find");
  if (!from || !fork || !to || calm()) return () => {};
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("class", "road");
  svg.setAttribute("aria-hidden", "true");
  const paths = [0, 1, 2].map(() => {
    const path = document.createElementNS(NS, "path");
    svg.append(path);
    return path;
  });
  scope.prepend(svg);
  let spans = [];
  const draw = () => {
    const base = scope.getBoundingClientRect().top;
    const y = node => node.getBoundingClientRect().top - base;
    const w = scope.clientWidth;
    const [a, b, c] = [innerHeight * 0.9, y(fork) + 40, y(to) + 40];
    const start = y(fork) + fork.offsetHeight - 40;
    const mid = w / 2;
    const narrow = w < 861;
    const left = narrow ? w * 0.04 : w * 0.42;
    const right = narrow ? w * 0.97 : w * 0.955;
    svg.setAttribute("height", scope.scrollHeight);
    svg.setAttribute("viewBox", `0 0 ${w} ${scope.scrollHeight}`);
    const sway = (x0, x1, by, end) => {
      const [y0, y1] = [start, end];
      const n = 5;
      let d = `M${x0} ${y0}`;
      for (let i = 1; i <= n; i++) {
        const t = y0 + ((y1 - y0) * i) / n;
        const x = i === n ? x1 : x0 + (i % 2 ? by : -by * 0.6);
        const h = (y1 - y0) / n / 2;
        d += `S${x} ${t - h} ${x} ${t}`;
      }
      return d;
    };
    paths[0].setAttribute("d", narrow ? `M${w * 0.05} ${a}V${b - 150}C${w * 0.05} ${b - 60} ${mid} ${b - 110} ${mid} ${b}` : `M72 ${a}C${w * 0.16} ${a + (b - a) * 0.62} ${mid} ${a + (b - a) * 0.52} ${mid} ${b}`);
    paths[1].setAttribute("d", sway(left, mid, narrow ? 2 : w * 0.03, c));
    paths[2].setAttribute("d", sway(right, mid, narrow ? -2 : -w * 0.02, c));
    spans = paths.map((path, i) => {
      const length = path.getTotalLength();
      path.style.strokeDasharray = `${length}`;
      return { path, length, from: i ? start : a, to: i ? c : b, base: 0 };
    });
  };
  draw();
  const again = new ResizeObserver(draw);
  again.observe(scope);
  signal.addEventListener("abort", () => again.disconnect());
  return () => {
    const line = innerHeight * 0.72 - scope.getBoundingClientRect().top;
    for (const span of spans) span.path.style.strokeDashoffset = (span.length * (1 - clamp((line - span.from) / (span.to - span.from)))).toFixed(1);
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
    button.querySelector("span").textContent = isHeld() ? "Play" : "Pause";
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
  const steps = [tones(), split(), lines(), road(scope, signal)];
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
