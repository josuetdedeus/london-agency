// Take one, The Private Office: a printed house book. Spreads, plates, captions, folios.
import { askList, briefForm, by, DEMO_LABEL, dl, esc, factTable, img, isWest, keyFacts, mark, measure, money, options, PHOTO_NOTE, rooms, viewingForm, worth } from "./shared.mjs";

export const id = "london";
export const root = "/";
export const theme = "#17110c";
const url = house => `/houses/${house.id}/`;
const wide = photo => photo.ratio >= 1.7;

const plate = (photo, { cls = "", number, ...rest } = {}) => `<figure class="plate ${cls}">${img(photo, rest)}<figcaption>${number ? `<span class="plate-no">Plate ${number}.</span> ` : ""}${esc(photo.caption)} ${by(photo)}</figcaption></figure>`;
const running = (left, right) => `<p class="running" aria-hidden="true"><span>${left}</span><span>${right}</span></p>`;

export function shell({ page, houses, site, twin }) {
  const link = (href, text) => `<a href="${href}"${page.path === href ? ' aria-current="page"' : ""}>${text}</a>`;
  return {
    before: `<header class="head">
  <a class="brand" href="/" aria-label="${site.name} ${site.descriptor}, home">${mark(26)}<span class="word">${site.name}</span><span class="descriptor">${site.descriptor}</span></a>
  <nav class="bar" aria-label="Main">${link("/houses/", "Houses")}${link("/brief/", "Private brief")}${link("/day/", "A day of viewings")}<button type="button" data-open="contents" aria-haspopup="dialog">Contents</button></nav>
  <div class="tools">${twin ? `<p class="switch" role="group" aria-label="Office"><a href="/" data-take="london" aria-current="true">London</a><a href="${twin}" data-take="west">The West</a></p>` : ""}<button type="button" class="ask-open" data-open="office">Ask the office</button></div>
</header>
<dialog class="contents" id="contents" aria-labelledby="contents-title">
  <div class="contents-top"><h2 id="contents-title">Contents</h2><button type="button" class="plain" data-close>Close</button></div>
  <div class="contents-cols">
    <nav aria-label="Pages"><ul>${[["/", "Frontispiece"], ["/houses/", "The houses"], ["/brief/", "Private brief"], ["/compare/", "Two houses, side by side"], ["/day/", "A day of viewings"], ["/kept/", "Kept houses"], ["/left/", "What has left this page"], ["/colophon/", "Colophon and credits"]].map(([href, text]) => `<li>${link(href, text)}</li>`).join("")}</ul></nav>
    ${["london", "west"].map(office => `<nav aria-label="${office === "london" ? "Houses, London" : "Houses, the West"}"><h3>${office === "london" ? "London and the country" : "The West"}</h3><ul>${houses.filter(house => house.office === office).map(house => `<li>${link(url(house), esc(house.name))}</li>`).join("")}</ul></nav>`).join("")}
  </div>
  <div class="contents-foot"><button type="button" class="plain" data-sound aria-pressed="false">Play rain and a clock</button><span data-options></span></div>
</dialog>`,
    after: `<footer class="foot">
  <div class="foot-mark">${mark(54)}</div>
  <p class="foot-line">A droveway is the wide green road that cattle walked from the hills to London. This office keeps houses at both ends of it.</p>
  <div class="foot-cols">
    <nav aria-label="Foot of page"><ul><li>${link("/houses/", "The houses")}</li><li>${link("/brief/", "Private brief")}</li><li>${link("/compare/", "Side by side")}</li><li>${link("/day/", "A day of viewings")}</li></ul><ul><li>${link("/kept/", "Kept houses")}</li><li>${link("/left/", "What has left this page")}</li><li>${link("/colophon/", "Colophon and credits")}</li></ul></nav>
    <p>${site.name} is a demonstration. There is no office, no telephone and nothing for sale. ${site.name} does not value houses, lend money or give legal advice.</p>
  </div>
  <p class="foot-sound"><button type="button" class="plain" data-sound aria-pressed="false">Play rain and a clock</button></p>
</footer>`,
  };
}

const contentsRow = (house, page) => `<li><a href="${url(house)}" data-peek="${house.id}"><span class="entry-name">${esc(house.name)}</span><span class="leader" aria-hidden="true"></span><span class="entry-place">${esc(house.place)}</span><span class="entry-price">${money(house.price)}</span></a></li>`;

export function home({ houses, lead, pools }) {
  const [weavers, marsh, fallow] = ["weavers-house", "marsh-rectory", "fallow-court"].map(id => houses.find(house => house.id === id));
  const ours = houses.filter(house => !isWest(house));
  return `<section class="cover" aria-labelledby="cover-title">
  <div class="cover-text">
    <h1 id="cover-title">Twenty houses,<br>written down plainly</h1>
    <p class="cover-note">Ten in England, ten in Montana and Wyoming. Each has its drawbacks printed beside its price.</p>
    <p class="demo">${DEMO_LABEL}. Every house here is made up.</p>
  </div>
  ${plate(weavers.photos[0], { cls: "cover-plate", eager: true, ratio: 1.12, sizes: "(max-width: 800px) 100vw, 58vw" })}
</section>
<section class="register" aria-labelledby="register-title">
  <div class="register-side"><div class="peek" data-peeks aria-hidden="true">${ours.map((house, i) => `<div class="peek-item${i === 0 ? " on" : ""}" data-peek-for="${house.id}">${img(house.photos[0], { ratio: 0.8, sizes: "28vw", widths: [320, 480, 640, 900], alt: "" })}</div>`).join("")}</div></div>
  <div class="register-list"><h2 id="register-title">London and the country</h2><ol class="entries">${ours.map(contentsRow).join("")}</ol>
  <h2>The West</h2><ol class="entries small">${houses.filter(isWest).map(contentsRow).join("")}</ol></div>
</section>
<article class="spread spread-a">
  <div class="leaf"><h2><a href="${url(weavers)}">${esc(weavers.name)}</a></h2><p class="where">${esc(weavers.place)}</p><p>${esc(weavers.intro)}</p><p class="more"><a href="${url(weavers)}">Turn to the house</a></p></div>
  ${plate(weavers.photos[1], { ratio: 0.84, sizes: "(max-width: 800px) 100vw, 46vw" })}
  ${plate(weavers.photos[2], { cls: "inset", ratio: 1.5, sizes: "(max-width: 800px) 70vw, 30vw" })}
</article>
<article class="spread spread-b">
  ${plate(marsh.photos[1], { ratio: 1.9, sizes: "100vw" })}
  <div class="leaf"><h2><a href="${url(marsh)}">${esc(marsh.name)}</a></h2><p class="where">${esc(marsh.place)}</p><p>${esc(marsh.intro)}</p><p class="more"><a href="${url(marsh)}">Turn to the house</a></p></div>
  ${plate(marsh.photos[4], { cls: "inset", ratio: 0.8, sizes: "(max-width: 800px) 60vw, 26vw" })}
</article>
<section class="brief-leaf paper" aria-labelledby="brief-title">
  <h2 id="brief-title">The private brief</h2>
  <div><p class="large">Tell the page what you could pay, why you are moving and what you will not put up with. It reads your answers here, on your device, and shows you which houses survive.</p>
  <p>The assistant is given the names that fit and public facts about them. It is never given your figure or your reasons. A running record shows everything that has left this page, so you can check.</p>
  <p class="more"><a class="act" href="/brief/">Write a private brief</a></p></div>
</section>
<article class="spread spread-c">
  <div class="leaf"><h2><a href="${url(fallow)}">${esc(fallow.name)}</a></h2><p class="where">${esc(fallow.place)}</p><p>${esc(fallow.intro)}</p><p class="more"><a href="${url(fallow)}">Turn to the house</a></p></div>
  ${plate(fallow.photos[0], { ratio: 1.25, sizes: "(max-width: 800px) 100vw, 60vw" })}
  ${plate(fallow.photos[4], { cls: "inset", ratio: 1.5, sizes: "(max-width: 800px) 70vw, 34vw" })}
</article>
<section class="desk" aria-labelledby="desk-title">
  <figure class="plate desk-plate">${img(pools["1641210014171"], { ratio: 2.4, sizes: "100vw" })}<figcaption>London, late, after rain. ${by(pools["1641210014171"])}</figcaption></figure>
  <div class="desk-text"><h2 id="desk-title">Ask the office</h2><p>The assistant answers from the twenty records and names its source. When the record is silent, it says so and offers to ask at the viewing. It works without an account or a key.</p>
  <ul class="ask-list"><li><button type="button" data-ask="Compare The Weaver's House and The Narrow House">Compare The Weaver’s House and The Narrow House</button></li><li><button type="button" data-ask="Has The Tide House ever flooded?">Has The Tide House ever flooded?</button></li><li><button type="button" data-ask="Which houses have level access?">Which houses have level access?</button></li></ul></div>
</section>`;
}

export function index({ houses }) {
  const group = (office, title) => `<section aria-labelledby="g-${office}"><h2 id="g-${office}">${title}</h2><ul class="gallery">${houses.filter(house => house.office === office).map(house => `<li data-house="${house.id}"><a href="${url(house)}">${img(house.photos[0], { ratio: 1.5, sizes: "(max-width: 700px) 100vw, 40vw", widths: [480, 720, 960, 1280] })}<span class="entry-name">${esc(house.name)}</span></a><p>${esc(house.place)}. ${money(house.price)}.</p><p class="line">${esc(house.line)}</p></li>`).join("")}</ul></section>`;
  return `<header class="page-head"><h1>The houses</h1><p>${DEMO_LABEL}. Prices are made up, like the houses. The photographs are real, and show other homes.</p></header>
<form class="sift form" data-sift aria-label="Sift the houses"><label>Bedrooms, at least<input type="number" name="minBedrooms" min="0" max="12"></label><label>Price, at most<input name="maxPrice" inputmode="numeric" placeholder="Pounds"></label>
<div class="ticks"><label class="tick"><input type="checkbox" name="garden"> Garden</label><label class="tick"><input type="checkbox" name="stepFree"> Level access</label><label class="tick"><input type="checkbox" name="water"> Water</label><label class="tick"><input type="checkbox" name="quiet"> Quiet</label></div><button type="reset" class="plain">Clear</button></form>
<p class="sift-status" role="status" data-sift-status>All twenty houses.</p>
${group("london", "London and the country")}${group("west", "The West")}`;
}

/** The essay's rhythm: which shape each plate takes, by its place in the set. */
const RHYTHM = [["full", 1.9], ["right", 1.2], ["left", 0.86], ["margin", 1.5], ["full", 2.1]];

export function house({ house, houses, next }) {
  const [first, ...rest] = house.photos;
  const figures = rest.map((photo, i) => {
    const [cls, ratio] = RHYTHM[(i + (house.name.length % 2)) % RHYTHM.length];
    return plate(photo, { cls, number: i + 2, ratio: wide(photo) && cls !== "left" ? Math.max(ratio, 1.6) : ratio, sizes: cls === "full" ? "100vw" : "(max-width: 800px) 100vw, 56vw" });
  });
  const size = measure(house);
  return `<article class="house" data-house-page="${house.id}">
<header class="title-spread">
  <div class="title-leaf">${running("Droveway", esc(house.place))}
    <h1>${esc(house.name)}</h1><p class="where">${esc(house.place)}</p>
    <p class="price">${money(house.price)}</p><p class="line">${esc(house.line)}</p>
    <p class="keep-row"><button type="button" class="plain" data-keep="${house.id}" aria-pressed="false">Keep this house</button><a href="/compare/?a=${house.id}">Set beside another</a></p>
    <p class="demo">${PHOTO_NOTE}</p></div>
  ${plate(first, { cls: "lead", number: 1, eager: true, ratio: 1.02, sizes: "(max-width: 800px) 100vw, 54vw" })}
</header>
<nav class="tabs" aria-label="On this page"><ul>${[["intro", "House"], ["rooms", "Rooms"], ["record", "Record"], ["worth", "Worth knowing"], ["near", "Nearby"], ["view", "Visit"]].map(([to, text]) => `<li><a href="#${to}">${text}</a></li>`).join("")}</ul></nav>
<section class="opening" id="intro" aria-label="Description"><p class="intro">${esc(house.intro)}</p>${dl(keyFacts(house), "key")}</section>
<section class="plates" aria-label="Photographs">${figures.join("")}</section>
<section class="chapter" id="rooms" aria-labelledby="rooms-title"><header><h2 id="rooms-title">Rooms</h2><p>${size.floors === 1 ? "One floor" : `${["", "", "Two", "Three", "Four", "Five"][size.floors]} floors`}, ${roomCount(house)} rooms. The model and the plans are drawn from the same measurements.</p></header>${rooms(house)}</section>
<section class="chapter paper" id="record" aria-labelledby="record-title"><header><h2 id="record-title">The record</h2><p>Each line gives its source and the month it was checked. All of it is made up for this demonstration.</p></header>${factTable(house)}</section>
<section class="chapter worth-knowing" id="worth" aria-labelledby="worth-title"><header><h2 id="worth-title">Worth knowing</h2><p>What we would want to be told before we caught the train.</p></header>${worth(house)}</section>
<section class="chapter near" id="near" aria-labelledby="near-title"><header><h2 id="near-title">Nearby</h2></header><p class="large">${esc(house.neighbourhood)}</p></section>
<section class="chapter asking" aria-labelledby="ask-title"><header><h2 id="ask-title">Ask about ${esc(house.name)}</h2></header>${askList(house)}</section>
<section class="chapter visit" id="view" aria-labelledby="view-title"><header><h2 id="view-title">Request a viewing</h2><p>${PHOTO_NOTE}</p></header>${viewingForm(house)}</section>
<nav class="next" aria-label="Next house"><a href="${url(next)}"><span>Next in the book</span><strong>${esc(next.name)}</strong><span>${esc(next.place)}</span></a>${img(next.photos[0], { ratio: 1.6, sizes: "40vw", widths: [480, 800, 1200], alt: "" })}</nav>
</article>`;
}
export const roomCount = house => house.plan.levels.flatMap(level => level.rooms).filter(room => !["stair", "void", "outside", "hall"].includes(room.kind)).length;

export const compare = ({ houses }) => `<header class="page-head"><h1>Side by side</h1><p>Two houses, the same questions, and what is wrong with each.</p></header>
<form class="pick form" data-compare><label>First house<select name="a">${options(houses, "weavers-house")}</select></label><label>Second house<select name="b">${options(houses, "narrow-house")}</select></label></form>
<div class="compared" data-compared aria-live="polite"><noscript>This page needs JavaScript to lay two houses side by side.</noscript></div>`;

export const brief = () => `<header class="page-head"><h1>The private brief</h1><p>Your answers stay in this browser. Nothing on this form is sent to us, to the assistant or to anyone else.</p></header>
<div class="brief-spread"><div class="paper">${briefForm()}</div>
<div class="brief-results"><section aria-labelledby="fit-title"><h2 id="fit-title">Houses that survive it</h2><div data-brief-fits aria-live="polite"></div></section>
<section class="told" aria-labelledby="told-title"><h2 id="told-title">What the assistant may be told</h2><p>Word for word. If you ask it to match your brief, this is all it receives.</p><pre data-brief-told tabindex="0"></pre></section></div></div>`;

export const day = ({ houses }) => `<header class="page-head"><h1>A day of viewings</h1><p>Choose up to three houses from one office. We put them in a sensible order and leave time to look properly.</p></header>
<form class="day form" data-day><div class="row"><label>First<select name="one">${options(houses, "marsh-rectory")}</select></label><label>Second<select name="two"><option value="">None</option>${options(houses, "pightle-farm")}</select></label><label>Third<select name="three"><option value="">None</option>${options(houses)}</select></label></div><div class="row"><label>Day<input type="date" name="date" required></label><label>Start<select name="start">${["08:30", "09:00", "09:30", "10:00", "10:30", "11:00"].map(time => `<option${time === "09:30" ? " selected" : ""}>${time}</option>`).join("")}</select></label></div></form>
<div class="day-plan" data-day-plan aria-live="polite"><noscript>This page needs JavaScript to plan a day.</noscript></div>`;

export const kept = () => `<header class="page-head"><h1>Kept houses</h1><p>Kept in this browser only. Print the page and it becomes a small book.</p></header><div class="kept" data-kept aria-live="polite"><noscript>This page needs JavaScript to remember houses.</noscript></div>`;

export const left = () => `<header class="page-head"><h1>What has left this page</h1><p>Every request this page has made to another computer since you arrived, and what was in it.</p></header><div class="ledger" data-ledger aria-live="polite"></div>
<section class="chapter how" aria-labelledby="how-title"><header><h2 id="how-title">How this is kept true</h2></header><div>
<p>The page watches its own network calls and writes each one down here before it goes. It then searches the text for your ceiling and your reasons, and tells you if it finds them.</p>
<p>Without a key, the assistant reads the records on your own device and sends nothing. If you add your own AI key, your chat messages and the public records it reads go to the provider you chose. Nothing goes to us, because there is no server.</p>
<p>One thing can still be inferred. If the assistant is told that three houses fit your brief, a careful reader could guess something about it. The names are the only clue it gets.</p></div></section>`;

export const colophon = ({ houses, photos, site }) => `<header class="page-head"><h1>Colophon</h1><p>${site.name} is an entry for the Open Agentic Web Challenge. The agency, the houses and the records are invented.</p></header>
<section class="chapter" aria-labelledby="made-title"><header><h2 id="made-title">How it is made</h2></header><div><p>Plain web pages, one record for each house, and the official agent runtime from the Cognizant AI Lab, unchanged. The plans and the timber models are drawn from the same measurements.</p><p>Other sites’ assistants may read the records too. They get the facts, the sources and the drawbacks, and nothing a visitor has typed.</p><p data-options></p></div></section>
<section class="chapter" aria-labelledby="credits-title"><header><h2 id="credits-title">Photographs</h2><p>All from Unsplash, under its free licence. They show other real homes and places, cropped but not altered.</p></header><ul class="credits">${photos.map(photo => `<li><a href="${photo.url}?w=1600&amp;q=75" rel="noopener">${esc(photo.alt)}</a> <span>${by(photo)}${photo.on ? `, ${esc(photo.on)}` : ""}</span></li>`).join("")}</ul></section>`;

export const missing = () => `<header class="page-head missing"><h1>This page is missing from the book</h1><p>It may have been moved, or never written.</p><p class="more"><a href="/houses/">Go to the houses</a></p></header>`;
