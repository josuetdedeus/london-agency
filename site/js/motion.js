// What moves with the page: the bar, the opening, pictures arriving, the split screen and the pair
// that goes past sideways. Everything here moves by transform or opacity and nothing else.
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
    setTimeout(() => { document.documentElement.classList.remove("intro-on"); intro?.remove(); }, 360);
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
    setTimeout(say, first ? 3000 : 900);
    for (const name of ["scroll", "keydown", "pointerdown"]) addEventListener(name, say, { once: true, passive: true, signal });
  }

  const row = box.querySelector("[data-scenes]");
  if (!row) return;
  const film = filmOf(box.querySelector("[data-film]"));
  const buttons = film.cuts.map((cut, i) => el("button", { type: "button", "aria-label": `Scene ${i + 1} of ${film.cuts.length}`, "aria-current": String(i === 0), onclick: () => film.go(i) }, el("i")));
  row.replaceChildren(...buttons);
  const run = value => { buttons[film.at].firstElementChild.style.transform = `scaleX(${value.toFixed(3)})`; };
  film.addEventListener("cut", ({ detail }) => buttons.forEach((button, i) => { button.setAttribute("aria-current", String(i === detail)); button.firstElementChild.style.transform = ""; }));
  film.addEventListener("run", ({ detail }) => run(detail));
}

/** Pictures arrive with a fade and a very small move. Only those that were not on screen already. */
function arrive(scope, signal) {
  if (calm()) return;
  const watcher = new IntersectionObserver(entries => entries.forEach(entry => {
    if (entry.isIntersecting || entry.boundingClientRect.bottom < 0) {
      entry.target.classList.remove("wait");
      watcher.unobserve(entry.target);
    }
  }), { rootMargin: "0px 0px -6% 0px" });
  signal.addEventListener("abort", () => watcher.disconnect());
  for (const item of $$(".pic, .hand", scope)) {
    if (item.getBoundingClientRect().top < innerHeight * 0.92) continue;
    item.classList.add("wait");
    watcher.observe(item);
  }
}

/**
 * The bar. Clear over film, a soft pale sheet over everything else. It goes up as the page is
 * read, and is back with the first move the other way.
 */
function bar() {
  const box = document.querySelector(".bar");
  const grounds = $$("[data-clear]");
  let last = scrollY;
  let turned = scrollY;
  box.classList.remove("away");
  return () => {
    const line = box.offsetHeight / 2;
    box.classList.toggle("clear", grounds.some(ground => {
      const { top, bottom, width } = ground.getBoundingClientRect();
      // Once the page has begun to push the picture up, the bar needs its sheet.
      return width && top <= line && bottom >= innerHeight * 0.9;
    }));
    const now = Math.max(0, scrollY);
    if (now === last) return;
    // The point where the page last changed direction. A few pixels of jitter are not a change.
    if ((now > last) !== (last > turned)) turned = last;
    last = now;
    if (now < 24) box.classList.remove("away");
    else if (Math.abs(now - turned) > 6) box.classList.toggle("away", now > turned);
  };
}

/** The foot of a full-width picture goes soft as the page begins to move. At rest it is as sharp as the rest. */
function melt() {
  const boxes = calm() ? [] : $$(".melt").map(box => ({ box, foot: box.querySelector(":scope > .foot"), film: box.querySelector("[data-film]"), words: $$(":scope > :is(.opening-words, .opening-side, .opening-keys, .over)", box) })).filter(({ foot }) => foot);
  return () => boxes.forEach(item => {
    const { top, height } = item.box.getBoundingClientRect();
    if (top + height < 0 || top > innerHeight) return;
    // Its words leave before they reach the soft band.
    const gone = clamp((-top / height - 0.3) / 0.35);
    if (gone !== item.gone) item.words.forEach(word => { word.style.opacity = gone ? (1 - gone).toFixed(3) : ""; word.style.visibility = gone === 1 ? "hidden" : ""; word.style.transition = gone ? "none" : ""; });
    item.gone = gone;
    // A clip that is only a soft band need not go on playing under its own blur.
    if (item.film) filmOf(item.film)?.rest(-top > height * 0.7);
    const soft = clamp(-top / (height * 0.2));
    if (soft === item.soft) return;
    item.soft = soft;
    item.foot.style.opacity = soft.toFixed(3);
    item.foot.style.visibility = soft ? "visible" : "hidden";
    item.box.classList.toggle("melted", soft === 1);
  });
}

/** A value that follows the page a little late, so that a turn of the wheel becomes a glide. */
function glide(box, read, write) {
  let now = null;
  let goal = 0;
  let last = 0;
  let frame = 0;
  const step = time => {
    const past = Math.min(64, time - last);
    last = time;
    now += (goal - now) * (1 - Math.exp(-past / 110));
    if (Math.abs(goal - now) < 0.0004) now = goal;
    write(now);
    frame = now === goal ? 0 : requestAnimationFrame(step);
  };
  return () => {
    const { top, bottom } = box.getBoundingClientRect();
    goal = read();
    // Out of sight it goes straight to its place.
    if (now === null || bottom < 0 || top > innerHeight) {
      now = goal;
      write(now);
    } else if (goal !== now && !frame) {
      last = performance.now();
      frame = requestAnimationFrame(step);
    }
  };
}

/** The two halves travel against each other, then rest. */
function split() {
  const box = document.querySelector("[data-split]");
  if (!box || calm()) return () => {};
  const [left, right] = $$(".track", box);
  return glide(box, () => {
    const { top, height } = box.getBoundingClientRect();
    const raw = clamp((-top / (height - innerHeight)) * 1.12) * 2;
    // Each picture rests for a moment before the next one comes.
    const step = Math.floor(raw);
    const part = clamp((raw - step - 0.16) / 0.68);
    return (step + part * part * (3 - 2 * part)) / 2;
  }, value => {
    left.style.transform = `translate3d(0, ${(value * -66.6667).toFixed(3)}%, 0)`;
    right.style.transform = `translate3d(0, ${((1 - value) * -66.6667).toFixed(3)}%, 0)`;
    const at = String(Math.round(value * 2));
    if (box.dataset.at !== at) box.dataset.at = at;
  });
}

/** One pair goes past from side to side while the page is held still. */
function sideways(scope, signal) {
  const box = scope.querySelector("[data-sideways]");
  if (!box || calm()) return () => {};
  const track = box.querySelector(".side-track");
  const words = box.querySelector(".headline");
  const far = () => Math.max(0, track.scrollWidth - track.parentElement.clientWidth);
  const long = () => box.offsetHeight - innerHeight;
  // The keyboard can reach a picture that is still off to the side, so the page goes to it.
  track.addEventListener("focusin", ({ target }) => {
    const want = clamp((target.offsetLeft + target.offsetWidth / 2 - track.parentElement.clientWidth / 2) / Math.max(1, far()));
    scrollTo({ top: box.getBoundingClientRect().top + scrollY + want * long() });
  }, { signal });
  return glide(box, () => clamp(-box.getBoundingClientRect().top / Math.max(1, long())), value => {
    const move = `translate3d(${(-far() * value).toFixed(1)}px, 0, 0)`;
    track.style.transform = move;
    // On a phone the title stands still above the pictures.
    words.style.transform = innerWidth > 860 ? move : "";
  });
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
  arrive(document, signal);
  const steps = [bar(), melt(), split(), sideways(scope, signal)];
  const run = () => steps.forEach(step => step());
  let waiting = false;
  const ask = () => {
    if (waiting) return;
    waiting = true;
    requestAnimationFrame(() => { waiting = false; if (!signal.aborted) run(); });
  };
  addEventListener("scroll", ask, { passive: true, signal });
  addEventListener("resize", ask, { signal });
  run();
}
