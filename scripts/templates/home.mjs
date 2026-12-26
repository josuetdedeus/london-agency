// The home page: opening film, note, split, six pairs, find your house. The frame adds the ending.
import { button, film, foot, headline, label, note, PAIRS, pic } from "./parts.mjs";
import { findForm } from "./find.mjs";
import { img } from "./record.mjs";

/** Six cuts of five to six seconds. London and the West take turns between two mornings. */
const CUTS = [["sunrise", 1, 6], ["mansions", 2, 5.5], ["tetons", 1, 6], ["park", 0, 5.5], ["mist", 1, 6], ["rider", 1, 5.5]];

export function home({ houses, pools }) {
  const by = id => houses.find(house => house.id === id);
  const photo = (id, i = 0) => by(id).photos[i];
  const house = (id, which, { cls = "", ...more } = {}) => `<a class="house ${cls}" href="/houses/${id}/">${pic(photo(id, which), more)}${label(by(id))}</a>`;
  const pair = id => PAIRS.find(item => item.id === id);
  const words = (id, cls = "") => headline(pair(id).words, "h2", cls);
  const half = (side, title, year, href, panels) => `<a class="half half-${side}" href="${href}"><div class="track">${panels.map(panel => `<div class="panel">${panel}</div>`).join("")}</div>${title.map((word, i) => `<span class="half-word"${i ? ' aria-hidden="true"' : ""}><span>${word}${i ? "" : ` <small>${year}</small>`}</span></span>`).join("")}</a>`;

  return `<div class="intro" aria-hidden="true"><svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice"><mask id="window"><rect width="1600" height="900" fill="#fff"/><g class="hole"><g transform="translate(692 300) scale(3)"><path fill="#000" d="M0 100V36A36 36 0 0 1 72 36V100z"/><path class="post" fill="#fff" d="M33.2 -2h5.6V102h-5.6z"/></g></g></mask><rect width="1600" height="900" fill="#f6f1e9" mask="url(#window)"/></svg></div>
<div class="stay"><section class="opening melt" data-under="dark" data-clear aria-label="Opening film">
${film(CUTS, { eager: true, cls: "opening-film" })}${foot}
<div class="opening-words"><h1 class="headline"><span>Homes at the edge</span> <span>of the wild</span></h1><p class="opening-line">London and the American West</p>${button("See the houses", "/houses/", "solid")}</div>
<div class="opening-side"><div class="scenes" data-scenes role="group" aria-label="Choose a scene"></div><p class="opening-keys"><button type="button" data-hold aria-pressed="false"><span>Pause</span></button><button type="button" class="sound" data-sound aria-pressed="false"><span>Sound</span></button></p></div>
</section>
<section class="note" aria-label="A note from Josué">${note()}</section></div>

<section class="split" data-split data-at="0" data-under="dark" data-clear aria-label="London and the West"><div class="split-stage">
${half("left", ["London", "A library", "A front door"], 1871, "/houses/#london", [film([["park", 1, 0]], { sizes: "max(50vw, 178vh)" }), img(photo("long-library", 1), { ratio: 0.9, fill: [50, 100, 50] }), film([["mansions", 7, 0]], { sizes: "max(50vw, 178vh)" })])}
${half("right", ["The West", "A horse", "A fire"], 1872, "/houses/#west", [img(photo("small-hours", 2), { ratio: 0.9, fill: [50, 100, 50] }), img(pools["1709876676285"], { ratio: 0.9, fill: [50, 100, 50] }), film([["river", 1, 0]], { sizes: "max(50vw, 178vh)" })])}
</div></section>

<div class="pairs">
<section class="pair offset">${house("tide-house", 0, { ratio: 1, fill: [58, 108, 94, 72] })}${words("water")}${house("lodgepole", 0, { ratio: 1.4, fill: [42, 78, 94, 68] })}</section>
<section class="pair corner">${house("weavers-house", 3, { ratio: 1.5, fill: [98, 100, 98, 82], cls: "big" })}${words("table")}${house("lame-horse", 2, { ratio: 1.2, fill: [34, 46, 62, 32], cls: "small" })}</section>
</div>
<div class="stay"><section class="between melt" data-under="dark" data-clear>${film([["horses", 1, 0]])}${foot}${words("horses", "over")}</section>
<div class="pairs"><section class="pair even">${house("halter-mews", 0, { ratio: 0.9, fill: [50, 96, 50, 62] })}${house("cottonwood", 5, { ratio: 0.9, fill: [50, 96, 50, 62] })}</section></div></div>
<section class="sideways" data-sideways><div class="side-stage">${words("library")}<div class="side-track">${house("long-library", 2, { ratio: 1.4, fill: [67, 92, 86, 78] })}<div class="side-words">${pic(photo("long-library", 1), { ratio: 1.2, fill: [31, 50, 62, 78] })}</div>${house("sage-flat", 0, { ratio: 1.5, fill: [67, 92, 128, 78] })}</div></div></section>
<div class="pairs"><section class="pair corner turned">${house("fallow-court", 0, { ratio: 1.2, fill: [34, 46, 62, 32], cls: "small" })}${words("winter")}${house("snowline", 0, { ratio: 1.5, fill: [98, 100, 98, 82], cls: "big" })}</section></div>
<section class="pair joined" data-under="dark" data-clear>${house("lantern-house", 1, { ratio: 0.9, fill: [50, 100, 50] })}${words("light", "over")}${house("small-hours", 0, { ratio: 0.9, fill: [50, 100, 50] })}</section>

<section class="find" aria-labelledby="find-title"><div class="find-picture" data-find-picture>${pic(photo("small-hours", 1), { ratio: 1.5, fill: [100, 112, 100, 150] })}</div>
${findForm({ title: "h2", more: true })}</section>`;
}
