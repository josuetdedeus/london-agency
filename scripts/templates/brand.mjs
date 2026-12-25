// The name, drawn. Every letter is an outline worked out from two measurements, the upright
// and the level stroke, so one drawing serves at 18 pixels and across a whole window.
// design/logos.html shows this one beside five others.
import { readFileSync } from "node:fs";

const NAME = JSON.parse(readFileSync(new URL("../../settings.json", import.meta.url), "utf8")).name.toUpperCase();
const n = value => Number(value.toFixed(2)).toString();

/** One capital, 100 high. t is the upright stroke and h the level one. Holes turn the other way. */
export const LETTERS = {
  D: (t, h) => ({ width: 90, d: `M0 0H40A50 50 0 0 1 40 100H0zM${n(t)} ${n(h)}V${n(100 - h)}H40A${n(50 - t)} ${n(50 - h)} 0 0 0 40 ${n(h)}z` }),
  R: (t, h) => {
    const slope = 32 / 46;
    const foot = t * Math.hypot(1, slope);
    return { width: 78, d: `M0 0H43A27.5 27.5 0 0 1 43 55H${n(t)}V100H0zM${n(t)} ${n(h)}V${n(55 - h)}H43A${n(27.5 - t)} ${n(27.5 - h)} 0 0 0 43 ${n(h)}zM${n(46 - foot / 2)} ${n(55 - h / 2)}H${n(46 + foot / 2)}L78 100H${n(78 - foot)}z` };
  },
  O: (t, h) => ({ width: 108, d: `M54 0A54 50 0 0 1 54 100A54 50 0 0 1 54 0zM54 ${n(h)}A${n(54 - t)} ${n(50 - h)} 0 0 0 54 ${n(100 - h)}A${n(54 - t)} ${n(50 - h)} 0 0 0 54 ${n(h)}z` }),
  V: t => {
    const a = t * 1.1;
    const slope = (48 - a / 2) / 100;
    return { width: 96, d: `M0 0H${n(a)}L48 ${n((48 - a) / slope)}L${n(96 - a)} 0H96L${n(48 + a / 2)} 100H${n(48 - a / 2)}z` };
  },
  E: (t, h) => ({ width: 62, d: `M0 0H62V${n(h)}H${n(t)}V${n(50 - h / 2)}H56V${n(50 + h / 2)}H${n(t)}V${n(100 - h)}H62V100H0z` }),
};
/** The rest of the alphabet, as lines of one weight, so that another name can be tried by changing settings.json. */
const LINES = {
  A: [96, s => `M${s} 100L48 ${s}L${96 - s} 100M17 68H79`], B: [78, s => `M${s} ${s}H44A22 22 0 0 1 44 47H${s}M44 47H48A24 24 0 0 1 48 ${100 - s}H${s}V${s}`], C: [96, s => `M92 24A46 ${50 - s} 0 1 0 92 76`],
  F: [60, s => `M60 ${s}H${s}V100M${s} 50H54`], G: [102, s => `M92 24A46 ${50 - s} 0 1 0 ${98 - s} 54H60`], H: [84, s => `M${s} 0V100M${84 - s} 0V100M${s} 50H${84 - s}`], I: [8, () => "M4 0V100"], J: [54, s => `M${54 - s} 0V74A${27 - s} ${26 - s} 0 0 1 ${s} 74`],
  K: [80, s => `M${s} 0V100M76 0L${s} 60M34 40L78 100`], L: [58, s => `M${s} 0V${100 - s}H58`], M: [108, s => `M${s} 100V${s}L54 84L${108 - s} ${s}V100`], N: [90, s => `M${s} 100V4L${90 - s} 96V0`], P: [72, s => `M${s} 100V${s}H42A26 26 0 0 1 42 56H${s}`],
  Q: [108, s => `M54 ${s}A${54 - s} ${50 - s} 0 0 1 54 ${100 - s}A${54 - s} ${50 - s} 0 0 1 54 ${s}M66 72L98 104`], S: [70, s => `M64 20C56 4 10 ${s} 10 27C10 54 66 42 66 73C66 ${100 - s} 14 100 5 78`], T: [80, s => `M0 ${s}H80M40 0V100`], U: [84, s => `M${s} 0V60A${42 - s} ${40 - s} 0 0 0 ${84 - s} 60V0`],
  W: [132, s => `M${s} 0L38 96L66 4L94 96L${132 - s} 0`], X: [88, () => "M4 0L84 100M84 0L4 100"], Y: [88, () => "M4 0L44 54L84 0M44 52V100"], Z: [78, s => `M3 ${s}H73L5 ${100 - s}H78`], " ": [30, () => ""], "&": [90, s => `M84 100L26 34C12 14 30 ${s} 40 ${s}C58 ${s} 58 24 42 38L22 54C-4 78 20 ${100 - s} 40 ${100 - s}C62 ${100 - s} 80 78 82 54`],
};
// The gaps are set by eye: a round or slanted side needs less room than a straight one.
const GAPS = { DR: 36, RO: 27, OV: 13, VE: 25 };

/** The name as one path. weight is the upright stroke for a letter 100 high. */
export function wordmark(weight = 7) {
  let x = 0;
  const known = [...NAME].filter(letter => letter in LETTERS || letter in LINES);
  const parts = known.map((letter, i, all) => {
    const [width, d] = LETTERS[letter] ? Object.values(LETTERS[letter](weight, weight * 0.86)) : [LINES[letter][0], LINES[letter][1](weight / 2)];
    const at = x;
    x += width + (i < all.length - 1 ? GAPS[letter + all[i + 1]] ?? 30 : 0);
    return `<path transform="translate(${n(at)})" d="${d}"${LETTERS[letter] ? "" : ` fill="none" stroke="currentColor" stroke-width="${n(weight)}" stroke-miterlimit="10"`}/>`;
  });
  return { width: x, height: 100, parts: parts.join("") };
}
export const nameSvg = ({ weight = 7, cls = "name", label = "" } = {}) => {
  const { width, parts } = wordmark(weight);
  return `<svg class="${cls}" viewBox="0 0 ${n(width)} 100" fill="currentColor" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>${parts}</svg>`;
};

/** The mark: an arch made of two doors, with the road between them. On its side it is a D. */
export const DOORS = "M47.2 100H14V36A36 36 0 0 1 47.2 .2zM52.8 100H86V36A36 36 0 0 0 52.8 .2z";
export const markSvg = (cls = "mark") => `<svg class="${cls}" viewBox="14 0 72 100" fill="currentColor" aria-hidden="true"><path d="${DOORS}"/></svg>`;
