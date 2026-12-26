// Draws design/logo.html: the name at every size the site uses. Run it with
//   node scripts/logo.mjs
import { writeFileSync } from "node:fs";
import { DOORS, nameSvg, SHORT } from "./templates/brand.mjs";

const word = nameSvg({ weight: 7.5 });
const mark = `<svg viewBox="14 0 72 100" fill="currentColor" aria-hidden="true"><path d="${DOORS}"/></svg>`;
const plate = ground => `<div class="plate ${ground}"><div class="big">${word}</div><div class="row"><div class="small">${word}</div><div class="mark">${mark}</div></div></div>`;
writeFileSync(new URL("../design/logo.html", import.meta.url), `<!doctype html>
<html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>The name</title>
<style>
@font-face { font-family: Drove; src: url(../site/fonts/drove-display.woff2); font-weight: 100 400; }
@font-face { font-family: Text; src: url(../site/fonts/drove-text.woff2); font-weight: 400 700; }
body { margin: 0; background: #F6F1E9; color: #18241C; font: 17px/1.5 Text, sans-serif; }
main { padding: 6vw 4vw; } h1 { font: 200 56px/1.05 Drove, serif; margin: 0 0 8px; } p { max-width: 56ch; margin: 6px 0 32px; }
.plates { display: grid; gap: 12px; }
.plate { padding: 7vw 5vw 28px; border-radius: 6px; } .paper { box-shadow: inset 0 0 0 1px #18241c22; } .green { background: #2C3D2F; color: #F6F1E9; } .film { background: linear-gradient(180deg,#5d6a68 0,#b98d5c 46%,#4b3a2a 60%,#1c211b 100%); color: #F6F1E9; }
.big svg { width: 100%; height: auto; display: block; overflow: visible; } .row { display: flex; justify-content: space-between; align-items: end; padding-top: 56px; }
.small svg { height: 23px; width: auto; overflow: visible; } .mark svg { height: 32px; width: auto; } .giant { padding-top: 12px; }
</style></head><body><main><h1>The name</h1><p>One line of capitals, drawn in one hand. Small, it is 23 pixels high, as in the bar. The two doors stand for it where a word is too long, in the browser tab. The heavy letters at the foot of every page are DROVE alone.</p>
<div class="plates">${["paper", "green", "film"].map(plate).join("\n")}
<div class="plate green"><div class="big">${nameSvg({ weight: 19, words: SHORT })}</div></div></div>
</main></body></html>
`);
