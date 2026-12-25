// One house: a full-screen picture, one sentence and three facts on green beside a picture, the rest of the pictures, and everything
// else folded away. The record behind the folds is whole, drawbacks included.
import { arrow, film, foot, headline, label, PAIRS, pic, shade, short, under } from "./parts.mjs";
import { area, by, dl, esc, factTable, img, keeping, keyFacts, measure, money, month, papers, rooms, secondOpinion, worth, year } from "./record.mjs";

// A film opens a house only where it shows what the house has: this river, horses, a fire.
const TOPS = { "sage-flat": ["river", 1, 0], cottonwood: ["horses", 1, 0], "small-hours": ["fire", 3, 0] };
// This picture is shown at its full height in a wide window, because the house fills it from top to bottom.
const ENTIRE = new Set(["dark-timber"]);
// Town houses have no acres, so the third fact is what they do have.
const OUTSIDE = { "weavers-house": ["38 sq m", "Yard"], "long-library": ["41 sq m", "Terrace"], "tide-house": ["46 sq m", "River terrace"], "halter-mews": ["None", "Garden"], "lantern-house": ["0.42 acres", "Garden"], "narrow-house": ["47 sq m", "Walled garden"] };

const rich = (photo, more = {}) => pic(photo, { sizes: "(max-width: 860px) 100vw, 60vw", ...more });
const last = inside => `<div class="melt last-picture">${inside}${foot}</div>`;
/** The same few shapes, chosen by how many pictures a house has. The last one always fills the window. */
function story(house, pictures) {
  if (!pictures.length) {
    return { first: `<div class="made" data-under="dark"><img src="/stills/${house.id}.webp" width="1400" height="850" loading="lazy" decoding="async" alt="Timber model of ${esc(house.name)}, lit at dusk."></div>`, rows: "", end: last(film([["candles", 2, 0]])) };
  }
  const end = last(`<div class="whole" ${under(pictures.at(-1))}>${img(pictures.at(-1), { ratio: 1.6 })}</div>`);
  const [first, ...rest] = pictures.slice(0, -1);
  const two = (a, b) => `<div class="row-two">${rich(a, { ratio: 1.15 })}${rich(b, { ratio: 0.86, sizes: "(max-width: 860px) 80vw, 40vw" })}</div>`;
  const three = (a, b, c) => `<div class="row-three">${rich(a, { ratio: 0.92 })}${rich(b, { ratio: 1.5, sizes: "(max-width: 860px) 50vw, 40vw" })}${rich(c, { ratio: 1.5, sizes: "(max-width: 860px) 50vw, 40vw" })}</div>`;
  const tall = (a, b) => `<div class="row-tall">${rich(a, { ratio: 0.9, sizes: "(max-width: 860px) 100vw, 52vw" })}${rich(b, { ratio: 1.3, sizes: "(max-width: 860px) 60vw, 26vw" })}</div>`;
  const wide = a => `<div class="row-wide">${rich(a, { ratio: 1.7, sizes: "94vw" })}</div>`;
  const [a, b, c, d] = rest;
  const rows = { 0: () => "", 1: () => wide(a), 2: () => two(a, b), 3: () => three(a, b, c), 4: () => two(a, b) + tall(c, d) }[rest.length]();
  return { first: rich(first, { ratio: 0.9 }), rows: rows && `<div class="story">${rows}</div>`, end };
}

const pictures = house => `<h3>The pictures</h3><p class="small">They show other real homes and places.</p><ul class="credits">${house.photos.map(photo => `<li>${esc(photo.caption)} <span>${by(photo)}</span></li>`).join("")}</ul>`;

export function house({ house, houses }) {
  const size = measure(house);
  const top = TOPS[house.id];
  const { first, rows, end } = story(house, top ? house.photos : house.photos.slice(1));
  const land = OUTSIDE[house.id] ?? [`${house.acres.toLocaleString("en-GB")} acres`, "Land"];
  const pair = PAIRS.find(item => [item.left, item.right].includes(house.id));
  const other = houses.find(item => item.id === (pair.left === house.id ? pair.right : pair.left));
  const parts = [
    ["details", "Details", `<div class="part-two"><div><p class="part-lead">${esc(house.intro)}</p><p>${esc(house.history)} <small>House history, ${month(house.facts.map(item => item.date).sort().at(-1))}</small></p>${dl(keyFacts(house))}</div><div>${factTable(house)}</div></div>${papers(house)}${pictures(house)}`],
    ["plans", "Floor plans and model", rooms(house)],
    ["costs", "Running costs", keeping(house)],
    ["good-to-know", "Good to know", `${worth(house)}${secondOpinion(house.id)}`],
    ["nearby", "Nearby", `<p class="part-lead">${esc(house.neighbourhood)}</p>${year(house)}`],
  ];
  return `<article class="one-house" data-house-page="${house.id}" data-side="${house.office}">
<div class="stay"><header class="opening melt house-top said" data-under="dark"${top ? (top[0] === "fire" ? ' style="--shade:0.42"' : "") : ` style="${shade(house.photos[0])}"`}>${top ? film([top], { eager: true }) : `<div class="whole${ENTIRE.has(house.id) ? " entire" : ""}">${ENTIRE.has(house.id) ? img(house.photos[0], { widths: [640], sizes: "1px", cls: "haze", alt: "", eager: true }) : ""}${img(house.photos[0], { ratio: ENTIRE.has(house.id) ? 1.5 : 1.6, eager: true })}</div>`}${foot}
<div class="opening-words"><h1 class="headline">${esc(house.name)}</h1><p class="house-where"><span>${esc(house.place)}</span><span>${money(house.price)}</span></p></div></header>
<section class="house-line"><div class="house-said" data-under="dark"><p>${esc(house.line)}</p><dl aria-label="At a glance"><div><dt>Bedrooms</dt><dd>${size.bedrooms}</dd></div><div><dt>Size</dt><dd>${area(house)}</dd></div><div><dt>${land[1]}</dt><dd>${land[0]}</dd></div></dl></div>${first}</section></div>
${rows}
<div class="stay">${end}<div class="breath"></div></div>
<section class="parts" data-parts aria-label="The record">${parts.map(([id, title, inside]) => `<h2 class="part-name" id="${id}"><button type="button" aria-expanded="true" aria-controls="part-${id}">${title}</button></h2><div class="part" id="part-${id}" role="region" aria-labelledby="${id}">${inside}</div>`).join("\n")}</section>
<section class="house-acts" aria-label="Enquire or ask"><button type="button" class="button deep" data-open="enquire"><span>Enquire</span>${arrow}</button><button type="button" class="button" data-open="office"><span>Ask about this house</span>${arrow}</button></section>
<a class="other-side" href="/houses/${other.id}/" data-under="dark">${img(other.photos[0], { ratio: 1.6 })}${headline(pair.words)}${label(other).replace("<b>", "<b>Its pair, ")}</a>
</article>`;
}
export { short };
