// Two quiet sounds, off until the visitor asks: rain on a window for the houses in town, and a
// slow guitar for the ones far from it. The home page has a little of both. scripts/sound.py
// made them. To change one, replace site/sound/town.m4a or site/sound/far.m4a.
const KEY = "sound";
const ROOM = { home: { town: 0.3, far: 0.3 }, london: { town: 0.42, far: 0 }, west: { town: 0, far: 0.5 } };
const tracks = {};
let on = false;
let fade;

const saved = () => {
  try {
    return localStorage.getItem(KEY) === "on";
  } catch {
    return false;
  }
};
const levels = () => ROOM[document.querySelector("[data-house-page]")?.dataset.side ?? "home"];
const show = () => document.querySelectorAll("[data-sound]").forEach(button => button.setAttribute("aria-pressed", String(on)));

/** Move both tracks towards the level this page asks for, and stop the ones that reach nothing. */
function mix() {
  cancelAnimationFrame(fade);
  const goal = on ? levels() : { town: 0, far: 0 };
  const from = Object.fromEntries(Object.entries(tracks).map(([name, audio]) => [name, audio.volume]));
  const start = performance.now();
  const step = now => {
    const t = Math.min(1, Math.max(0, now - start) / 2600);
    for (const [name, audio] of Object.entries(tracks)) {
      audio.volume = Math.max(0, Math.min(1, from[name] + (goal[name] - from[name]) * t));
      if (t === 1 && !goal[name]) audio.pause();
    }
    if (t < 1) fade = requestAnimationFrame(step);
  };
  fade = requestAnimationFrame(step);
}
async function play() {
  on = true;
  await Promise.all(Object.entries(levels()).filter(([, level]) => level).map(([name]) => {
    tracks[name] ??= Object.assign(new Audio(`/sound/${name}.m4a`), { loop: true, volume: 0, preload: "none" });
    return tracks[name].play();
  }));
  mix();
  show();
}
const fail = () => { on = false; show(); };

export function setUpSound() {
  document.addEventListener("click", event => {
    if (!event.target.closest("[data-sound]")) return;
    try {
      localStorage.setItem(KEY, on ? "off" : "on");
    } catch {}
    if (on) {
      on = false;
      mix();
      show();
    } else play().catch(fail);
  });
  // A browser may refuse sound before the first press on a page, so wait for one.
  if (saved()) play().catch(() => { fail(); addEventListener("pointerdown", () => play().catch(fail), { once: true }); });
}
/** After a page turn the sound follows the side of the house. */
export const refreshSound = () => on ? play().catch(fail) : show();
