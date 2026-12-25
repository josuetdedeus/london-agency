// Draws design/logos.html: six directions for the name and mark, side by side. Run it with
//   node scripts/logos.mjs
import { writeFileSync } from "node:fs";
import { DOORS, LETTERS, nameSvg } from "./templates/brand.mjs";

const svg = (box, inside, cls = "") => `<svg class="${cls}" viewBox="${box}" fill="currentColor" aria-hidden="true">${inside}</svg>`;
const line = (d, w) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}"/>`;
const text = (family, style, words, box, size) => `<svg viewBox="0 0 ${box} 100" fill="currentColor" aria-hidden="true"><text x="0" y="96" style="font-family:${family};font-size:${size}px;${style}">${words}</text></svg>`;
/** Letters set on a common gap, for the directions that are not the chosen one. */
const set = (letters, gap) => {
  let x = 0;
  const parts = letters.map(({ width, d }) => { const at = x; x += width + gap; return `<path transform="translate(${at})" d="${d}" fill-rule="evenodd"/>`; });
  return svg(`0 0 ${x - gap} 100`, parts.join(""));
};
const { D, R, O, V, E } = LETTERS;
const split = "M50 0A54 50 0 0 0 50 100V93A47 43 0 0 1 50 7zM58 0A54 50 0 0 1 58 100V93A47 43 0 0 0 58 7z";

const WAYS = [
  { name: "Two doors", why: "An arch made of two doors, with the road between. One side is London and the other is the West. It is also the window that opens the film.", word: nameSvg({ weight: 7 }), mark: svg("14 0 72 100", `<path d="${DOORS}"/>`) },
  { name: "The round split", why: "The O is parted by the road. The mark is that letter alone.", word: set([D(6, 5), R(6, 5), { width: 108, d: split }, V(6, 5), E(6, 5)], 26), mark: svg("-4 0 116 100", `<path d="${split}"/>`) },
  { name: "The road", why: "Two lines travel together and part. A thin serif, close to the headlines.", word: text("Drove", "font-weight:100;letter-spacing:.16em", "DROVE", 560, 132), mark: svg("0 0 100 100", line("M46 100V58C46 34 30 26 8 14M54 100V58C54 34 70 26 92 14", 5)) },
  { name: "The gate", why: "Three rails and a brace. The letters are wide and very light.", word: set([D(4, 4), R(4, 4), O(4, 4), V(4, 4), E(4, 4)], 60), mark: svg("0 0 110 100", line("M4 8V96M106 8V96M4 22H106M4 52H106M4 82H106M4 82L106 22", 5)) },
  { name: "The hinge", why: "Heavy uprights and hairline crossings, like a carved sign.", word: set([D(15, 3), R(15, 3), O(15, 3), V(15, 3), E(15, 3)], 24), mark: svg("0 0 100 106", '<path d="M6 100V50A44 44 0 0 1 94 50V100H79V50A29 40 0 0 0 21 50V100z"/>') },
  { name: "Small letters", why: "All lower case, in the headline face. Quiet, and the least like a sign.", word: text("Drove", "font-weight:200;letter-spacing:-.01em", "drove", 330, 142), mark: text("Drove", "font-weight:200;font-style:italic", "d", 74, 142) },
];
const film = "linear-gradient(180deg,#5d6a68 0,#b98d5c 46%,#4b3a2a 60%,#1c211b 100%)";
const show = ({ word, mark }, ground) => `<div class="plate ${ground}"><div class="big">${word}</div><div class="row"><div class="mark">${mark}</div><div class="small">${mark}${word}</div></div></div>`;
writeFileSync(new URL("../design/logos.html", import.meta.url), `<!doctype html>
<html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Six directions for the name</title>
<style>
@font-face { font-family: Drove; src: url(../site/fonts/drove-display.woff2); font-weight: 100 400; }
@font-face { font-family: Drove; src: url(../site/fonts/drove-display-italic.woff2); font-weight: 100 400; font-style: italic; }
@font-face { font-family: Text; src: url(../site/fonts/drove-text.woff2); font-weight: 400 700; }
body { margin: 0; background: #F6F1E9; color: #18241C; font: 17px/1.5 Text, sans-serif; }
main { padding: 6vw 4vw; } h1 { font: 200 56px/1.05 Drove, serif; margin: 0 0 8px; } h2 { font: 200 34px/1.1 Drove, serif; margin: 0; }
section { padding: 72px 0 0; } section > p { max-width: 56ch; margin: 6px 0 22px; }
.plates { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
.plate { padding: 56px 36px 28px; border-radius: 6px; } .paper { box-shadow: inset 0 0 0 1px #18241c22; } .green { background: #2C3D2F; color: #F6F1E9; } .film { background: ${film}; color: #F6F1E9; }
.big svg { width: 100%; height: auto; display: block; overflow: visible; } .row { display: flex; justify-content: space-between; align-items: end; padding-top: 56px; }
.mark svg { height: 74px; width: auto; } .small { display: flex; gap: 10px; } .small svg { height: 18px; width: auto; overflow: visible; }
@media (max-width: 800px) { .plates { grid-template-columns: 1fr; } }
</style></head><body><main><h1>Six directions for the name</h1><p>The first is on the site now. Each is shown large, as a mark, and at 18 pixels high.</p>
${WAYS.map((way, i) => `<section><h2>${i + 1}. ${way.name}</h2><p>${way.why}</p><div class="plates">${["paper", "green", "film"].map(ground => show(way, ground)).join("")}</div></section>`).join("\n")}
</main></body></html>
`);
