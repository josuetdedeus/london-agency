// The name, drawn. Every letter is an outline worked out from two measurements, the upright
// and the level stroke, so one drawing serves at 18 pixels and across a whole window.
// design/logos.html shows this one beside five others.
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
// The gaps are set by eye: a round or slanted side needs less room than a straight one.
const GAPS = { DR: 36, RO: 27, OV: 13, VE: 25 };

/** The name as one path. weight is the upright stroke for a letter 100 high. */
export function wordmark(weight = 7) {
  let x = 0;
  const parts = [..."DROVE"].map((letter, i, all) => {
    const { width, d } = LETTERS[letter](weight, weight * 0.86);
    const at = x;
    x += width + (GAPS[letter + all[i + 1]] ?? 0);
    return `<path transform="translate(${n(at)})" d="${d}"/>`;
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
