// The name, drawn. Every letter is an outline worked out from two measurements, the upright
// and the level stroke, so one drawing serves at 18 pixels and across a whole window.
// design/logo.html shows it at several sizes. The whole name stands on one line; the giant
// letters at the end of a page are its first word alone.
import { readFileSync } from "node:fs";

const SETTINGS = JSON.parse(readFileSync(new URL("../../settings.json", import.meta.url), "utf8"));
export const SHORT = SETTINGS.name.toUpperCase();
export const FULL = `${SETTINGS.name} ${SETTINGS.descriptor}`.toUpperCase();
const n = value => Number(value.toFixed(2)).toString();

/** A curved letter as an outline: thick where the line runs upright, thin where it runs level, as in the O. */
function ribbon(points, t, h) {
  const [left, right] = [[], []];
  for (let i = 0; i + 3 < points.length; i += 3) {
    const [a, b, c, d] = points.slice(i, i + 4);
    for (let step = i ? 1 : 0; step <= 8; step += 1) {
      const u = step / 8;
      const v = 1 - u;
      const at = k => v * v * v * a[k] + 3 * v * v * u * b[k] + 3 * v * u * u * c[k] + u * u * u * d[k];
      const run = k => v * v * (b[k] - a[k]) + 2 * v * u * (c[k] - b[k]) + u * u * (d[k] - c[k]);
      const long = Math.hypot(run(0), run(1));
      const [x, y] = [run(0) / long, run(1) / long];
      const half = (h + (t - h) * y * y) / 2;
      left.push([at(0) + y * half, at(1) - x * half]);
      right.unshift([at(0) - y * half, at(1) + x * half]);
    }
  }
  // Each side is drawn through the middle of its own points, so it stays smooth at any size.
  const side = list => list.slice(1, -1).map(([x, y], i) => { const next = list[i + 2]; return i === list.length - 3 ? `Q${n(x)} ${n(y)} ${n(next[0])} ${n(next[1])}` : `Q${n(x)} ${n(y)} ${n((x + next[0]) / 2)} ${n((y + next[1]) / 2)}`; }).join("");
  return `M${n(left[0][0])} ${n(left[0][1])}${side(left)}L${n(right[0][0])} ${n(right[0][1])}${side(right)}z`;
}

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
  H: (t, h) => ({ width: 86, d: `M0 0H${n(t)}V${n(50 - h / 2)}H${n(86 - t)}V0H86V100H${n(86 - t)}V${n(50 + h / 2)}H${n(t)}V100H0z` }),
  M: t => {
    // The middle of the M is the V again, stopped short of the line.
    const a = t * 1.24;
    const deep = 78;
    const slope = (53 - a / 2) / deep;
    return { width: 106, d: `M0 0H${n(a)}L53 ${n((53 - a) / slope)}L${n(106 - a)} 0H106V100H${n(106 - t)}V${n(t * 1.7)}L${n(53 + a / 2)} ${deep}H${n(53 - a / 2)}L${n(t)} ${n(t * 1.7)}V100H0z` };
  },
  S: (t, h) => ({ width: 66, d: ribbon([[60, 20], [55, 8], [45, h / 2], [33.5, h / 2], [18, h / 2], [t / 2 + 2, 11], [t / 2 + 2, 26], [t / 2 + 2, 41], [17, 45], [33, 49.5], [51, 54.5], [66 - t / 2, 59], [66 - t / 2, 74], [66 - t / 2, 90], [50, 100 - h / 2], [33, 100 - h / 2], [18, 100 - h / 2], [6, 93], [3, 79]], t, h) }),
  E: (t, h) => ({ width: 62, d: `M0 0H62V${n(h)}H${n(t)}V${n(50 - h / 2)}H56V${n(50 + h / 2)}H${n(t)}V${n(100 - h)}H62V100H0z` }),
};
/** The rest of the alphabet, as lines of one weight, so that another name can be tried by changing settings.json. */
const LINES = {
  A: [96, s => `M${s} 100L48 ${s}L${96 - s} 100M17 68H79`], B: [78, s => `M${s} ${s}H44A22 22 0 0 1 44 47H${s}M44 47H48A24 24 0 0 1 48 ${100 - s}H${s}V${s}`], C: [96, s => `M92 24A46 ${50 - s} 0 1 0 92 76`],
  F: [60, s => `M60 ${s}H${s}V100M${s} 50H54`], G: [102, s => `M92 24A46 ${50 - s} 0 1 0 ${98 - s} 54H60`], I: [8, () => "M4 0V100"], J: [54, s => `M${54 - s} 0V74A${27 - s} ${26 - s} 0 0 1 ${s} 74`],
  K: [80, s => `M${s} 0V100M76 0L${s} 60M34 40L78 100`], L: [58, s => `M${s} 0V${100 - s}H58`], N: [90, s => `M${s} 100V4L${90 - s} 96V0`], P: [72, s => `M${s} 100V${s}H42A26 26 0 0 1 42 56H${s}`],
  Q: [108, s => `M54 ${s}A${54 - s} ${50 - s} 0 0 1 54 ${100 - s}A${54 - s} ${50 - s} 0 0 1 54 ${s}M66 72L98 104`], T: [80, s => `M0 ${s}H80M40 0V100`], U: [84, s => `M${s} 0V60A${42 - s} ${40 - s} 0 0 0 ${84 - s} 60V0`],
  W: [132, s => `M${s} 0L38 96L66 4L94 96L${132 - s} 0`], X: [88, () => "M4 0L84 100M84 0L4 100"], Y: [88, () => "M4 0L44 54L84 0M44 52V100"], Z: [78, s => `M3 ${s}H73L5 ${100 - s}H78`], " ": [28, () => ""], "&": [90, s => `M84 100L26 34C12 14 30 ${s} 40 ${s}C58 ${s} 58 24 42 38L22 54C-4 78 20 ${100 - s} 40 ${100 - s}C62 ${100 - s} 80 78 82 54`],
};
// The gaps are set by eye: a round or slanted side needs less room than a straight one.
const GAPS = { DR: 36, RO: 27, OV: 13, VE: 25, HO: 31, OM: 31, ME: 37, ES: 24 };

/** Words as outlines. weight is the upright stroke for a letter 100 high. */
export function wordmark(weight = 7, words = FULL) {
  let x = 0;
  const known = [...words].filter(letter => letter in LETTERS || letter in LINES);
  const parts = known.map((letter, i, all) => {
    const [width, d] = LETTERS[letter] ? Object.values(LETTERS[letter](weight, weight * 0.86)) : [LINES[letter][0], LINES[letter][1](weight / 2)];
    const at = x;
    x += width + (i < all.length - 1 ? GAPS[letter + all[i + 1]] ?? 30 : 0);
    return `<path transform="translate(${n(at)})" d="${d}"${LETTERS[letter] ? "" : ` fill="none" stroke="currentColor" stroke-width="${n(weight)}" stroke-miterlimit="10"`}/>`;
  });
  return { width: x, height: 100, parts: parts.join("") };
}
export const nameSvg = ({ weight = 7, cls = "name", label = "", words = FULL } = {}) => {
  const { width, parts } = wordmark(weight, words);
  return `<svg class="${cls}" viewBox="0 0 ${n(width)} 100" fill="currentColor" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>${parts}</svg>`;
};

/** The mark: an arch made of two doors, with the road between them. On its side it is a D. */
export const DOORS = "M47.2 100H14V36A36 36 0 0 1 47.2 .2zM52.8 100H86V36A36 36 0 0 0 52.8 .2z";
export const markSvg = (cls = "mark") => `<svg class="${cls}" viewBox="14 0 72 100" fill="currentColor" aria-hidden="true"><path d="${DOORS}"/></svg>`;
