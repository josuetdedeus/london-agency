// The home page: opening film, note, split, six pairs, find your house. The frame adds the ending.
import { DOORS, button, film, foot, headline, label, note, PAIRS, pic, under } from "./parts.mjs";
import { findForm } from "./find.mjs";
import { esc, img } from "./record.mjs";

/** Seven cuts. London and the West take turns, and each pair is matched by shape or by light. */
const CUTS = [["mansions", 2, 3], ["rider", 1, 3.2], ["thames", 3, 3], ["river", 1, 3.2], ["manor", 6, 3.4], ["road", 1, 3.4], ["candles", 2, 2.8], ["eye", 1, 3.6]];

export function home({ houses, pools }) {
  const by = id => houses.find(house => house.id === id);
  const photo = (id, i = 0) => by(id).photos[i];
  const house = (id, which, { cls = "", ...more } = {}) => `<a class="house ${cls}" href="/houses/${id}/">${pic(photo(id, which), more)}${label(by(id))}</a>`;
  const pair = id => PAIRS.find(item => item.id === id);
  const words = (id, cls = "") => headline(pair(id).words, "h2", cls);
  const half = (side, title, href, panels) => `<a class="half half-${side}" href="${href}"><div class="track">${panels.map(panel => `<div class="panel">${panel}</div>`).join("")}</div>${title.map((word, i) => `<span class="half-word"${i ? ' aria-hidden="true"' : ""}>${word}</span>`).join("")}</a>`;

  return `<div class="intro" aria-hidden="true"><svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice"><mask id="window"><rect width="1600" height="900" fill="#fff"/><g class="hole"><g transform="translate(692 300) scale(3)"><path fill="#000" d="M0 100V36A36 36 0 0 1 72 36V100z"/><path class="post" fill="#fff" d="M33.2 -2h5.6V102h-5.6z"/></g></g></mask><rect width="1600" height="900" fill="#f6f1e9" mask="url(#window)"/></svg></div>
<div class="stay"><section class="opening melt" data-under="dark" aria-label="Opening film">
${film(CUTS, { eager: true, cls: "opening-film" })}${foot}
<div class="opening-words"><h1 class="headline">A house in town, <em>and one far from it</em></h1>${button("See the houses", "/houses/", "solid")}</div>
<div class="opening-side"><div class="strip" data-strip role="group" aria-label="Choose a scene"></div><p class="opening-keys"><button type="button" data-hold aria-pressed="false"><span>Pause</span></button><button type="button" class="sound" data-sound aria-pressed="false"><span>Sound</span></button></p></div>
</section>
<section class="note" aria-label="A note from Josué">${note()}</section></div>

<section class="split" data-split data-at="0" data-under="dark" aria-label="London and the West"><div class="split-stage">
${half("left", ["London", "A library", "Rain"], "/houses/#london", [film([["terraces", 1, 0]], { sizes: "50vw" }), img(photo("long-library", 1), { ratio: 0.8, sizes: "60vw" }), film([["rain", 4, 0]], { sizes: "50vw" })])}
${half("right", ["The West", "A horse", "A fire"], "/houses/#west", [film([["fire", 3, 0]], { sizes: "50vw" }), img(pools["1709876676285"], { ratio: 0.8, sizes: "60vw" }), film([["antelope", 1, 0]], { sizes: "50vw" })])}
</div></section>

<div class="pairs">
<section class="pair offset">${house("tide-house", 0, { ratio: 1, sizes: "56vw" })}${words("water")}${house("lodgepole", 0, { ratio: 1.4, sizes: "42vw" })}</section>
<section class="pair corner">${house("weavers-house", 3, { ratio: 1.5, sizes: "100vw", cls: "big" })}${words("table")}${house("lame-horse", 2, { ratio: 1.2, sizes: "34vw", cls: "small" })}</section>
</div>
<div class="stay"><section class="between melt" data-under="dark">${film([["horses", 1, 0]])}${foot}${words("horses", "over")}</section>
<div class="pairs"><section class="pair even">${house("halter-mews", 0, { ratio: 0.8, sizes: "48vw" })}${house("cottonwood", 5, { ratio: 0.8, sizes: "48vw" })}</section></div></div>
<section class="sideways" data-sideways><div class="side-stage">${words("library")}<div class="side-track">${house("long-library", 2, { ratio: 1, sizes: "56vw" })}<div class="side-words">${pic(photo("long-library", 1), { ratio: 1.2, sizes: "30vw" })}</div>${house("sage-flat", 0, { ratio: 1.5, sizes: "80vw" })}</div></div></section>
<div class="pairs"><section class="pair corner turned">${house("fallow-court", 0, { ratio: 1.2, sizes: "34vw", cls: "small" })}${words("winter")}${house("snowline", 0, { ratio: 1.5, sizes: "100vw", cls: "big" })}</section></div>
<section class="pair joined" data-under="dark">${house("lantern-house", 1, { ratio: 0.8, sizes: "50vw" })}${words("light", "over")}${house("small-hours", 0, { ratio: 0.8, sizes: "50vw" })}</section>

<section class="find" aria-labelledby="find-title"><div class="find-picture" data-find-picture>${pic(photo("small-hours", 1), { ratio: 1, sizes: "100vw" })}</div>
${findForm({ title: "h2", more: true })}</section>`;
}
export { DOORS, esc, under };
