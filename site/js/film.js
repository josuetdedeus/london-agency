// Film. Each one is a list of cuts from data/films.json, written into the page by
// scripts/templates/parts.mjs. A still is always there first. The film plays over it when it
// can, and when it cannot (no signal, saved data, less motion) the still simply stays.
import { calm, el } from "./dom.js";

const BLUR = 700;
const films = new Map();
let held = false;
try {
  held = sessionStorage.getItem("films") === "held";
} catch {}
const allowed = () => !calm() && !navigator.connection?.saveData && !/2g/.test(navigator.connection?.effectiveType ?? "");
export const isHeld = () => held;

/** Stop or start every film on the page. A visitor's choice, kept until the tab closes. */
export function hold(on) {
  held = on;
  try {
    sessionStorage.setItem("films", on ? "held" : "run");
  } catch {}
  films.forEach(film => film.wake());
}

export class Film extends EventTarget {
  constructor(box) {
    super();
    this.box = box;
    this.cuts = JSON.parse(box.dataset.film);
    this.at = 0;
    this.scene = box.querySelector(".scene");
    this.scene.cut = 0;
    this.seen = false;
    this.run = 0;
  }

  /** Small files for small spaces. A phone never needs the large one. */
  file(cut) {
    return this.box.clientWidth * Math.min(devicePixelRatio, 1.5) > 1300 ? cut.large : cut.small;
  }

  build(i) {
    const cut = this.cuts[i];
    const style = `${cut.fit ? `object-position:${cut.fit};` : ""}${cut.zoom ? `scale:${cut.zoom};transform-origin:${cut.fit};` : ""}`;
    const scene = el("div", { class: `scene${cut.warm ? " warm" : ""}` }, el("img", { src: `${cut.still}&w=${this.box.clientWidth > 900 ? 1600 : 960}`.replaceAll("&amp;", "&"), alt: "", decoding: "async", style }));
    scene.cut = i;
    return scene;
  }

  /** Put the moving picture over a scene's still. It shows itself only once it has a frame. */
  load(scene) {
    if (scene.film || !allowed()) return;
    const cut = this.cuts[scene.cut];
    const still = scene.querySelector("img");
    // autoplay stays off: play() is called when the scene is on screen, and only then.
    const video = el("video", { playsinline: true, preload: "auto", tabindex: "-1", "aria-hidden": "true", disablepictureinpicture: true, style: still.getAttribute("style") });
    video.muted = true;
    video.loop = this.cuts.length === 1 && !cut.from;
    video.addEventListener("loadedmetadata", () => { if (cut.from < video.duration) video.currentTime = cut.from; }, { once: true });
    video.addEventListener("ended", () => { video.currentTime = cut.from; video.play().catch(() => {}); });
    video.addEventListener("playing", () => video.classList.add("on"), { once: true });
    video.addEventListener("error", () => { video.remove(); scene.film = null; }, { once: true });
    video.src = this.file(cut);
    scene.film = video;
    scene.append(video);
  }

  play(scene) {
    if (scene.film) scene.film.play().catch(() => {});
  }

  /** Decide whether anything should be moving now. */
  wake() {
    const on = this.seen && !held && !document.hidden && allowed();
    if (on === this.on) return;
    this.on = on;
    cancelAnimationFrame(this.frame);
    if (!on) {
      this.scene.film?.pause();
      return;
    }
    this.load(this.scene);
    this.play(this.scene);
    if (this.cuts.length > 1) {
      this.last = performance.now();
      this.tick();
    }
  }

  tick() {
    this.frame = requestAnimationFrame(now => {
      // A slow or sleeping tab must not skip through the film to catch up.
      this.run += Math.min(now - this.last, 100) / 1000;
      this.last = now;
      const { stay } = this.cuts[this.at];
      if (!this.next && this.run > Math.min(0.8, stay / 2)) this.ready((this.at + 1) % this.cuts.length);
      this.dispatchEvent(new CustomEvent("run", { detail: Math.min(1, this.run / stay) }));
      if (this.run >= stay) this.cut();
      if (this.on) this.tick();
    });
  }

  ready(i) {
    this.next?.remove();
    this.next = this.build(i);
    this.box.append(this.next);
    this.load(this.next);
  }

  /** Go to the scene that is waiting, through a short soft blur. */
  cut() {
    const [old, scene] = [this.scene, this.next];
    this.next = null;
    this.scene = scene;
    this.at = scene.cut;
    this.run = 0;
    if (this.on) this.play(scene);
    scene.classList.add("soft");
    old.classList.add("soft", "off");
    requestAnimationFrame(() => requestAnimationFrame(() => { scene.classList.add("on"); scene.classList.remove("soft"); }));
    setTimeout(() => { old.film?.removeAttribute("src"); old.film?.load(); old.remove(); }, BLUR + 80);
    this.dispatchEvent(new CustomEvent("cut", { detail: this.at }));
  }

  go(i) {
    if (i === this.at) return;
    this.ready(i);
    this.cut();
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
}), { rootMargin: "20% 0px" });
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
