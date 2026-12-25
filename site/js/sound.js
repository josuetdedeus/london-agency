// One quiet sound for each take, off until the visitor asks for it. To change a track,
// replace site/sound/london.m4a or site/sound/west.m4a.
const KEY = "sound";
const take = document.documentElement.dataset.take ?? "london";
const LEVEL = take === "west" ? 0.55 : 0.4;
let audio;
let fade;

const saved = () => {
  try {
    return localStorage.getItem(KEY) === "on";
  } catch {
    return false;
  }
};
const show = on => document.querySelectorAll("[data-sound]").forEach(button => {
  button.setAttribute("aria-pressed", String(on));
  if (button.firstElementChild) return;
  button.dataset.words ??= button.textContent;
  button.textContent = on ? "Stop the sound" : button.dataset.words;
});

function slide(to, then) {
  cancelAnimationFrame(fade);
  const from = audio.volume;
  const start = performance.now();
  const step = now => {
    const t = Math.min(1, (now - start) / 2600);
    audio.volume = Math.max(0, Math.min(1, from + (to - from) * t));
    if (t < 1) fade = requestAnimationFrame(step);
    else then?.();
  };
  fade = requestAnimationFrame(step);
}

async function play() {
  audio ??= Object.assign(new Audio(`/sound/${take}.m4a`), { loop: true, volume: 0, preload: "none" });
  await audio.play();
  slide(LEVEL);
  show(true);
}
function stop() {
  slide(0, () => audio.pause());
  show(false);
}

export function setUpSound() {
  document.addEventListener("click", event => {
    const button = event.target.closest("[data-sound]");
    if (!button) return;
    const on = button.getAttribute("aria-pressed") !== "true";
    try {
      localStorage.setItem(KEY, on ? "on" : "off");
    } catch {}
    if (on) play().catch(() => { show(false); if (!button.firstElementChild) button.textContent = "The sound could not be played"; });
    else stop();
  });
  if (saved()) {
    // A browser may refuse sound before the first press on a page, so wait for one.
    play().catch(() => addEventListener("pointerdown", () => play().catch(() => {}), { once: true }));
  }
}
export const refreshSound = () => show(Boolean(audio && !audio.paused));
