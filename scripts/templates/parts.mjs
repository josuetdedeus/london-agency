// The pieces every page is made of: film, picture, blur, note and the frame round the page.
// Each returns HTML. site/css/site.css dresses them and site/js/ moves them.
import { existsSync, readFileSync } from "node:fs";
import { DEMO_LABEL, money } from "../../site/js/agency.js";
import { DOORS, markSvg, nameSvg } from "./brand.mjs";
import { esc, img } from "./record.mjs";

const read = path => JSON.parse(readFileSync(new URL(`../../data/${path}`, import.meta.url), "utf8"));
export const FILMS = read("films.json").films;
export const PAIRS = read("pairs.json");
const NOTE = read("brand/note.json");
export const HAND = ["handwriting.svg", "handwriting.png"].find(file => existsSync(new URL(`../../data/brand/${file}`, import.meta.url)));

/** How light a picture is, from 0 to 255, so the words over it can be dark or pale. */
const light = photo => {
  const value = Number.parseInt(photo.tone.slice(1), 16);
  return 0.2126 * (value >> 16) + 0.7152 * ((value >> 8) & 255) + 0.0722 * (value & 255);
};
/** A dark picture needs less shade behind white words than a pale one. */
export const shade = photo => `--shade:${(light(photo) < 70 ? 0.42 : 0.68)}`;
export const under = photo => `data-under="${light(photo) > 128 ? "pale" : "dark"}"`;

const still = (film, w) => `${film.still}&amp;w=${w}`;
/**
 * A film of one or more cuts: ["mansions", 2, 3] is the clip, the second it starts at and how
 * long it stays. The first still is ordinary HTML, so the page has its picture before any script.
 */
export function film(cuts, { eager = false, cls = "", alt = "", sizes = "100vw" } = {}) {
  const list = cuts.map(([name, from = 0, stay = 0]) => {
    const { large, small, still: image, fit, zoom, warm } = FILMS[name] ?? {};
    return { large, small, still: image, from, stay, fit, zoom, warm };
  });
  const first = FILMS[cuts[0][0]];
  return `<div class="film ${cls}" data-film="${esc(JSON.stringify(list))}"><div class="scene on${first.warm ? " warm" : ""}"><img src="${still(first, 1280)}" srcset="${[640, 960, 1280, 1920].map(w => `${still(first, w)} ${w}w`).join(", ")}" sizes="${sizes}" width="1280" height="720" alt="${esc(alt)}" style="${first.fit ? `object-position:${first.fit};` : ""}${first.zoom ? `scale:${first.zoom};transform-origin:${first.fit}` : ""}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"></div></div>`;
}

/** The foot of a full-width picture, going out of focus in steps. */
export const foot = '<div class="foot" aria-hidden="true"><i></i><i></i><i></i><i></i></div>';

/** A photograph in the site's own light. It arrives a little out of focus and settles. */
export const pic = (photo, { cls = "", inside = "", ...rest } = {}) => `<div class="pic ${cls}" ${under(photo)}>${img(photo, rest)}${inside}</div>`;

export const headline = ([first, second], tag = "h2", cls = "") => `<${tag} class="headline ${cls}"><span>${esc(first)}</span> <em>${esc(second)}</em></${tag}>`;
export const arrow = '<span class="cell" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M7 17L17 7M8.5 7H17v8.5"/></svg></span>';
export const button = (words, href, cls = "") => `<a class="button ${cls}" href="${href}"><span>${words}</span>${arrow}</a>`;

export const short = house => house.place.replace(/^Near /, "").split(", ").at(house.office === "west" || !/London$/.test(house.place) ? -1 : 0);
/** A house, as a picture with its name, place and price beneath. */
export const label = house => `<span class="label"><b>${esc(house.name)}</b><span>${esc(short(house))}</span><span>${money(house.price)}</span></span>`;

/** The handwritten note. Each word waits behind its own shutter and is written in turn. */
export function note() {
  // Real handwriting wins: save it as data/brand/handwriting.svg or .png and build again.
  if (HAND) return `<img class="hand" src="/brand/${HAND}" alt="${NOTE.says}">`;
  let at = 0;
  const words = NOTE.words.map(([from, to, d], i) => {
    const time = Math.max(0.1, (to - from) / 1700);
    const start = at;
    at += time + (i > NOTE.words.length - 3 ? 0.16 : 0.02);
    return `<g style="--at:${start.toFixed(2)}s;--for:${time.toFixed(2)}s"><mask id="w${i}" maskUnits="userSpaceOnUse" x="${from - 12}" y="-20" width="${Math.round((to - from + 26) * 1.25)}" height="${NOTE.height + 60}"><rect x="${from - 12}" y="-20" width="${Math.round((to - from + 26) * 1.25)}" height="${NOTE.height + 60}" fill="url(#ink)"/></mask><path mask="url(#w${i})" d="${d}"/></g>`;
  });
  return `<svg class="hand" viewBox="0 0 ${NOTE.width} ${NOTE.height}" role="img" aria-label="${NOTE.says}"><linearGradient id="ink"><stop offset="0.8" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>${words.join("")}</svg>`;
}

const MENU = [
  ["Houses", "/houses/", "road"], ["London", "/houses/#london", "thames"], ["The West", "/houses/#west", "river"], ["Find your house", "/find/", "rain"], ["About", "/about/", "evening"],
];

/** Everything round the page: the rail, the name, the menu, the enquiry sheet and the ending. */
export function frame({ site, houses }) {
  const lines = '<svg viewBox="0 0 28 10" aria-hidden="true"><path d="M0 1.5h28M0 8.5h28"/></svg>';
  const before = `<header class="top"><div class="top-blur" aria-hidden="true"><i></i><i></i><i></i></div>
<a class="name-top" href="/" aria-label="${site.name} ${site.descriptor}, home page" data-tone>${nameSvg({ weight: 7.5 })}<small>${site.descriptor}</small></a>
<button type="button" class="button enquire-top" data-open="enquire" data-tone><span>Enquire</span>${arrow}</button></header>
<nav class="rail" aria-label="Main"><a class="rail-mark" href="/" aria-label="Home" data-tone>${markSvg()}</a><button type="button" class="rail-menu" data-open="menu" aria-haspopup="dialog" data-tone>${lines}<span>Menu</span></button><a class="rail-houses" href="/houses/" data-tone>Houses</a><button type="button" class="rail-enquire" data-open="enquire" data-tone>Enquire</button><button type="button" class="rail-ask" data-open="office" aria-expanded="false" aria-controls="office" data-tone>Ask</button></nav>`;
  const after = `<dialog class="menu" id="menu" aria-label="Menu"><div class="menu-words"><button type="button" class="menu-close" data-close>Close</button><ul>${MENU.map(([words, href, name], i) => `<li><a href="${href}" data-shows="${i}">${words}</a></li>`).join("")}</ul><p class="menu-quiet"><button type="button" data-open="enquire">Enquire</button><button type="button" data-hold="film" aria-pressed="false"><span>Pause film</span></button><button type="button" class="sound" data-sound aria-pressed="false"><span>Sound</span></button></p></div>
<div class="menu-films" aria-hidden="true">${MENU.map(([, , name], i) => film([[name, 1, 0]], { cls: i ? "" : "on" })).join("")}</div></dialog>
<dialog class="sheet" id="enquire" aria-labelledby="enquire-title"><button type="button" class="menu-close" data-close>Close</button><h2 class="headline" id="enquire-title">Enquire</h2>${enquiry(houses)}</dialog>
<footer class="ending"><div class="ending-film melt" data-under="dark">${film([["evening", 2, 0]])}${foot}</div>
<div class="ending-block" data-under="dark"><a class="ending-name" href="/" aria-label="${site.name}, home page"><div class="letters">${film([["evening", 8, 0]])}</div></a>
<div class="ending-rows"><ol class="ending-map">${MENU.map(([words, href]) => `<li><a href="${href}">${words}</a></li>`).join("")}</ol><p class="ending-contact"><button type="button" data-open="enquire">Enquire</button><button type="button" data-open="office">Ask</button></p>
<p class="ending-line"><a href="/about/">${site.name} is a demonstration. The houses are not for sale.</a></p></div></div></footer>`;
  return { before, after };
}

/** One form for every enquiry. It follows the same rules as the assistant's request. */
export const enquiry = (houses, chosen) => `<form class="enquiry" data-viewing novalidate>
<label>House<select name="houseId" required><option value="">Choose a house</option>${["london", "west"].map(side => `<optgroup label="${side === "west" ? "The West" : "London and England"}">${houses.filter(house => house.office === side).map(house => `<option value="${house.id}"${house.id === chosen ? " selected" : ""}>${esc(house.name)}</option>`).join("")}</optgroup>`).join("")}</select></label>
<div class="row"><label>Day<input type="date" name="date" required></label><fieldset><legend>Time</legend><label class="choice"><input type="radio" name="slot" value="morning" checked><span>Morning</span></label><label class="choice"><input type="radio" name="slot" value="afternoon"><span>Afternoon</span></label></fieldset></div>
<div class="row"><label>Your name<input name="name" autocomplete="name" maxlength="80" required></label><label>Email<input type="email" name="email" autocomplete="email" maxlength="120" required></label></div>
<label>Anything you would like to ask<textarea name="question" rows="2" maxlength="400"></textarea></label>
<p class="form-status" role="status"></p><button class="button solid" type="submit"><span>Review and send</span>${arrow}</button><p class="small">This is a demonstration. Nothing is sent.</p></form>`;
export { DEMO_LABEL, DOORS, markSvg, money, nameSvg };
