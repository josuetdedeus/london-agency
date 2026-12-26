// Film. Each one is a list of cuts from data/films.json, written into the page by
// scripts/templates/parts.mjs. The still is for the first paint only. After that one clip gives way
// to the next, video to video, and no still, blur or shade ever comes between them.
import { calm, el } from "./dom.js";
import { Judge, Meter, SIZES, sizeFor } from "./film-size.js";

/** How long two clips are seen together. The same length is in site.css, on .shot. */
export const FADE = 1600;
export const films = new Map();
const memory = {
  get: key => { try { return sessionStorage.getItem(key); } catch { return null; } },
  set: (key, value) => { try { sessionStorage.setItem(key, value); } catch {} },
};
let held = memory.get("films") === "held";
const judge = new Judge();
const line = () => navigator.connection ?? {};
const allowed = () => !calm() && !line().saveData && !/2g/.test(line().effectiveType ?? "");
export const isHeld = () => held;

/** Stop or start every film on the page. A visitor's choice, kept until the tab closes. */
export function hold(on) {
  held = on;
  memory.set("films", on ? "held" : "run");
  films.forEach(film => film.wake());
}

/** Resolves once the clip has put a frame of its own on the screen. */
function firstFrame(video) {
  return new Promise(done => {
    if (video.requestVideoFrameCallback) video.requestVideoFrameCallback(() => done());
    // A browser without that call, or one that skips it for a clip nobody can see yet, is believed once time moves.
    const from = video.currentTime;
    const watch = () => {
      if (video.currentTime < from + 0.12) return;
      video.removeEventListener("timeupdate", watch);
      done();
    };
    video.addEventListener("timeupdate", watch);
  });
}

export class Film extends EventTarget {
  constructor(box) {
    super();
    this.box = box;
    this.cuts = JSON.parse(box.dataset.film);
    this.at = 0;
    this.shot = box.querySelector(".shot");
    this.seen = false;
  }

  /** Get a clip ready out of sight: loaded, moved to its first second, and waiting there. */
  prepare(i) {
    if (this.next?.cut === i) return;
    this.drop(this.next);
    const cut = this.cuts[i];
    // autoplay stays off: play() is called when the clip is wanted on screen, and only then.
    const video = el("video", { class: "shot", playsinline: true, preload: "auto", tabindex: "-1", "aria-hidden": "true", disablepictureinpicture: true, style: cut.fit ? `object-position:${cut.fit}` : null });
    video.muted = true;
    video.cut = i;
    video.addEventListener("loadedmetadata", () => { if (cut.from < video.duration) video.currentTime = cut.from; }, { once: true });
    const ready = () => { if (!video.seeking && video.readyState > 2) video.ready = true; };
    for (const name of ["canplay", "canplaythrough", "seeked"]) video.addEventListener(name, ready);
    video.addEventListener("error", () => {
      if (this.next !== video) return;
      // A clip that will not come is skipped, and the one on screen goes on.
      this.drop(video);
      this.next = null;
      this.misses = (this.misses ?? 0) + 1;
      if (this.misses < this.cuts.length && this.cuts.length > 1) this.prepare((i + 1) % this.cuts.length);
    }, { once: true });
    video.meter = new Meter();
    const size = sizeFor(this.box, { dense: devicePixelRatio, wide: innerWidth, slow: /3g/.test(line().effectiveType ?? "") || line().type === "cellular", low: judge.low });
    video.src = SIZES.slice(SIZES.indexOf(size)).map(name => cut[name]).find(Boolean) ?? cut.qhd;
    this.next = video;
    this.box.append(video);
  }

  /** Stand still for a while, because hardly any of it can be seen. */
  rest(on) {
    if (on === Boolean(this.resting)) return;
    this.resting = on;
    this.wake();
  }

  drop(video) {
    if (!video) return;
    video.pause?.();
    video.removeAttribute("src");
    video.load?.();
    video.remove();
  }

  /** Decide whether anything should be moving now. */
  wake() {
    const on = this.seen && !this.resting && !held && !document.hidden && allowed();
    if (on === this.on) return;
    this.on = on;
    clearInterval(this.clock);
    if (!on) {
      this.weigh();
      this.shot.pause?.();
      return;
    }
    if (this.shot.play) this.shot.play().catch(() => {});
    else this.prepare(this.at);
    this.clock = setInterval(() => this.look(), 100);
    this.look();
  }

  /** Ten times a second: how far the clip has run, whether it plays well, and whether to move on. */
  look() {
    const { shot, next } = this;
    this.weigh();
    if (this.turning) return;
    if (!shot.play) {
      if (next?.ready) this.turn();
      return;
    }
    const { from, stay } = this.cuts[this.at];
    const long = stay || Math.max(1, (shot.duration || 10) - from - FADE / 1000 - 0.4);
    const run = (shot.currentTime - from) / long;
    this.dispatchEvent(new CustomEvent("run", { detail: Math.min(1, Math.max(0, run)) }));
    // A film of one clip needs its second copy only near the end, where it fades into its own beginning.
    if (!next && (this.misses ?? 0) < this.cuts.length && (this.cuts.length > 1 || run > 0.6)) this.prepare((this.at + 1) % this.cuts.length);
    if (next?.ready && (run >= 1 || this.wanted === next.cut)) this.turn();
  }

  /** Count the frames lost while this clip plays alone. */
  weigh() {
    const { shot } = this;
    if (!shot.meter) return;
    const { droppedVideoFrames: lost = 0, totalVideoFrames: all = 0 } = shot.getVideoPlaybackQuality?.() ?? {};
    shot.meter.read({ steady: this.on && !this.turning && !shot.paused && !shot.seeking && !document.hidden && document.readyState === "complete", time: performance.now() / 1000, lost, all });
  }

  /** Cross-fade to the clip that is waiting. Both play. The old one stays whole beneath until the new one covers it. */
  async turn() {
    const [old, video] = [this.shot, this.next];
    this.turning = true;
    const seen = firstFrame(video);
    try {
      await video.play();
      await seen;
    } catch {
      // The browser will not play film now, so what is on screen stays.
      this.turning = false;
      return;
    }
    if (old.meter) judge.hear(old.meter.share);
    this.next = null;
    this.wanted = null;
    this.misses = 0;
    this.shot = video;
    this.at = video.cut;
    video.classList.add("on");
    this.dispatchEvent(new CustomEvent("cut", { detail: this.at }));
    setTimeout(() => {
      if (old.play) this.drop(old);
      else old.remove();
      this.turning = false;
      if (!this.on) video.pause();
    }, FADE + 60);
  }

  /** Go to a scene the visitor chose, as soon as it is ready. */
  go(i) {
    if (i === this.at || this.turning) return;
    this.wanted = i;
    this.prepare(i);
  }

  close() {
    this.seen = false;
    this.wake();
  }
}

const watcher = new IntersectionObserver(entries => entries.forEach(entry => {
  const film = films.get(entry.target);
  if (!film) return;
  film.seen = entry.isIntersecting;
  film.wake();
}), { rootMargin: "10% 0px" });
document.addEventListener("visibilitychange", () => films.forEach(film => film.wake()));

/** Start every film inside a part of the page. Films that have left the page are let go. */
export function setUpFilms(scope = document) {
  films.forEach((film, box) => {
    if (!box.isConnected) {
      film.close();
      watcher.unobserve(box);
      films.delete(box);
    }
  });
  scope.querySelectorAll("[data-film]").forEach(box => {
    if (films.has(box)) return;
    films.set(box, new Film(box));
    watcher.observe(box);
  });
}
export const filmOf = box => films.get(box);
