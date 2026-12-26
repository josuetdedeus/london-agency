// The pieces every page is made of: film, picture, blur, note and the frame round the page.
// Each returns HTML. site/css/site.css dresses them and site/js/ moves them.
import { existsSync, readFileSync } from "node:fs";
import { DEMO_LABEL, money } from "../../site/js/agency.js";
import { DOORS, nameSvg } from "./brand.mjs";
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

const FROM = "https://images.pexels.com/videos/";
const still = (film, w) => `${FROM}${film.id}/${film.still}?auto=compress&amp;w=${w}`;
/** A 4K file above about 35 Mbit/s stops and starts on a good line, so the 2560 one is used instead. */
const HEAVY = 35;
const files = ({ id, files, MB, seconds }) => Object.fromEntries(Object.entries(files).filter(([size]) => size !== "uhd" || (MB * 8) / seconds <= HEAVY).map(([size, file]) => [size, `https://videos.pexels.com/video-files/${id}/${file}`]));
/**
 * A film of one or more cuts: ["mansions", 2, 5] is the clip, the second it starts at and how
 * long it stays. The still is ordinary HTML and is there for the first paint only.
 */
export function film(cuts, { eager = false, cls = "", alt = "", sizes = "100vw" } = {}) {
  const list = cuts.map(([name, from = 0, stay = 0]) => ({ ...files(FILMS[name]), from, stay, fit: FILMS[name].fit }));
  const first = FILMS[cuts[0][0]];
  return `<div class="film ${cls}" data-film="${esc(JSON.stringify(list))}"><img class="shot on" src="${still(first, 1880)}" srcset="${[960, 1200, 1500, 1880, 2350, 2900, 3840].map(w => `${still(first, w)} ${w}w`).join(", ")}" sizes="${sizes === "100vw" ? "max(113vw, 201vh)" : sizes}" width="1920" height="1080" alt="${esc(alt)}"${first.fit ? ` style="object-position:${first.fit}"` : ""} ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"></div>`;
}

/** The foot of a full-width picture. It goes out of focus once the page starts to move, and not before. */
export const foot = '<div class="foot" aria-hidden="true"><i></i><i></i><i></i></div>';

/** A photograph in the site's own light. */
export const pic = (photo, { cls = "", inside = "", ...rest } = {}) => `<div class="pic ${cls}" ${under(photo)}>${img(photo, rest)}${inside}</div>`;

export const headline = ([first, second], tag = "h2", cls = "") => `<${tag} class="headline ${cls}"><span>${esc(first)}</span> <span>${esc(second)}</span></${tag}>`;
export const arrow = '<span class="cell" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M7 17L17 7M8.5 7H17v8.5"/></svg></span>';
export const button = (words, href, cls = "") => `<a class="button ${cls}" href="${href}"><span>${words}</span>${arrow}</a>`;

export const short = house => house.place.replace(/^Near /, "").split(", ").at(house.office === "west" || !/London$/.test(house.place) ? -1 : 0);
/** A house, as a picture with its name, place and price beneath. */
export const label = house => `<span class="label"><b>${esc(house.name)}</b><span>${esc(short(house))}</span><span>${money(house.price)}</span></span>`;

/** The handwritten note. Every word stands a little off the line, and they are written in turn. */
export function note() {
  // Real handwriting wins: save it as data/brand/handwriting.svg or .png and build again.
  if (HAND) return `<img class="hand" src="/brand/${HAND}" alt="${NOTE.lines.join(" ")} ${NOTE.signed}">`;
  let at = 0;
  let turn = 7;
  // The same small unevenness at every build, so the page only changes when the words do.
  const uneven = size => ((turn = (turn * 16807) % 2147483647) / 2147483647 - 0.5) * size;
  const word = text => {
    const start = at;
    at += 0.05 + text.length * 0.014;
    return `<span style="--at:${start.toFixed(2)}s;--y:${uneven(0.09).toFixed(3)}em;--r:${uneven(2.6).toFixed(2)}deg">${esc(text.replaceAll("'", "’"))}</span>`;
  };
  return `<div class="hand">${NOTE.lines.map(line => { at += 0.12; return `<p>${line.split(" ").map(word).join(" ")}</p>`; }).join("")}<p class="signed">${word(NOTE.signed)}</p></div>`;
}

const MENU = [
  ["Houses", "/houses/", "mansions"], ["London", "/houses/#london", "park"], ["The West", "/houses/#west", "range"], ["Find your house", "/find/", "rain"], ["About", "/about/", "meadow"],
];

/** Everything round the page: the bar, the menu, the enquiry sheet and the ending. path is the page's own address. */
export function frame({ site, houses, path }) {
  const here = href => href === path ? ' aria-current="page"' : href === "/houses/" && path.startsWith("/houses/") ? ' aria-current="true"' : "";
  const before = `<header class="bar"><a class="bar-name" href="/" aria-label="${site.name} ${site.descriptor}, home page">${nameSvg({ weight: 7.5 })}</a>
<nav class="bar-links" aria-label="Main">${MENU.map(([words, href]) => `<a href="${href}"${here(href)}>${words}</a>`).join("")}</nav>
<div class="bar-acts"><button type="button" data-open="office" aria-expanded="false" aria-controls="office">Ask</button><button type="button" class="bar-enquire" data-open="enquire">Enquire</button><button type="button" class="bar-menu" data-open="menu" aria-haspopup="dialog">Menu</button></div></header>`;
  const after = `<dialog class="menu" id="menu" aria-label="Menu"><div class="menu-words"><button type="button" class="menu-close" data-close>Close</button><ul>${MENU.map(([words, href, name], i) => `<li><a href="${href}" data-shows="${i}">${words}</a></li>`).join("")}</ul><p class="menu-quiet"><button type="button" data-open="enquire">Enquire</button><button type="button" data-hold="film" aria-pressed="false"><span>Pause film</span></button><button type="button" class="sound" data-sound aria-pressed="false"><span>Sound</span></button></p></div>
<div class="menu-films" aria-hidden="true">${MENU.map(([, , name], i) => film([[name, 1, 0]], { cls: i ? "" : "on" })).join("")}</div></dialog>
<dialog class="sheet" id="enquire" aria-labelledby="enquire-title"><button type="button" class="menu-close" data-close>Close</button><h2 class="headline" id="enquire-title">Enquire</h2>${enquiry(houses)}</dialog>
<footer class="ending"><div class="ending-film" data-under="dark">${film([["lake", 1, 0]])}</div>
<div class="ending-block" data-under="dark"><a class="ending-name" href="/" aria-label="${site.name}, home page"><div class="letters">${film([["evening", 8, 0]])}</div></a>
<div class="ending-rows"><ol class="ending-map">${MENU.map(([words, href]) => `<li><a href="${href}">${words}</a></li>`).join("")}</ol><p class="ending-contact"><button type="button" data-open="enquire">Enquire</button><button type="button" data-open="office">Ask</button></p>
<p class="ending-keys"><button type="button" data-hold="film" aria-pressed="false"><span>Pause film</span></button><button type="button" class="sound" data-sound aria-pressed="false"><span>Sound</span></button></p>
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
export { DEMO_LABEL, DOORS, money, nameSvg };
