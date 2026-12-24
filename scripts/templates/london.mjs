// Take one, The Private Office: a printed house book. Spreads, plates, captions, folios.
import { against, askList, briefForm, by, DEMO_LABEL, dl, esc, factTable, img, isNight, isWest, keeping, keyFacts, knocking, mark, measure, money, options, papers, PHOTO_NOTE, rooms, secondOpinion, sides, today, viewingForm, year, worth } from "./shared.mjs";
import { blankLeaves, figure, tornLeaf } from "./figures.mjs";

export const id = "london";
export const root = "/";
export const theme = "#17110c";
const url = house => `/houses/${house.id}/`;
const wide = photo => photo.ratio >= 1.7;

const plate = (photo, { cls = "", number, ...rest } = {}) => `<figure class="plate ${cls}${isNight(photo) ? " mount" : ""}">${img(photo, rest)}<figcaption>${number ? `<span class="plate-no">Plate ${number}.</span> ` : ""}${esc(photo.caption)} ${by(photo)}</figcaption></figure>`;
const running = (left, right) => `<p class="running" aria-hidden="true"><span>${left}</span><span>${right}</span></p>`;

export function shell({ page, houses, site, twin }) {
  const link = (href, text) => `<a href="${href}"${page.path === href ? ' aria-current="page"' : ""}>${text}</a>`;
  return {
    before: `<header class="head">
  <a class="brand" href="/" aria-label="${site.name} ${site.descriptor.london}, home">${mark(26)}<span class="word">${site.name}</span> <span class="descriptor">${site.descriptor.london}</span></a>
  <nav class="bar" aria-label="Main">${link("/houses/", "Houses")}${link("/brief/", "Private brief")}${link("/day/", "A day of viewings")}<button type="button" data-open="contents" aria-haspopup="dialog">Contents</button></nav>
  <div class="tools">${twin ? `<nav class="switch" aria-label="Office"><a href="/" data-take="london" aria-current="true">London</a><a href="${twin}" data-take="west">The West</a></nav>` : ""}<button type="button" class="ask-open" data-open="office">Ask the office</button><span class="bar-note" aria-hidden="true">${DEMO_LABEL}</span></div>
</header>
<dialog class="contents" id="contents" aria-labelledby="contents-title">
  <div class="contents-top"><h2 id="contents-title">Contents</h2><button type="button" class="plain" data-close>Close</button></div>
  <div class="contents-cols">
    <div class="contents-plate" aria-hidden="true">${houses.map(house => `<div class="peek-item" data-peek-for="${house.id}">${img(house.photos[0], { ratio: 0.8, sizes: "24vw", widths: [320, 480, 640, 900], alt: "" })}</div>`).join("")}</div>
    <nav aria-label="Pages"><ul>${[["/", "Home"], ["/houses/", "The houses"], ["/brief/", "Private brief"], ["/compare/", "Two houses, side by side"], ["/day/", "A day of viewings"], ["/kept/", "Kept houses"], ["/left/", "What has left this page"], ["/colophon/", "Colophon and credits"]].map(([href, text]) => `<li>${link(href, text)}</li>`).join("")}</ul></nav>
    ${["london", "west"].map(office => `<nav aria-label="${office === "london" ? "Houses, London" : "Houses, the West"}"><h3>${office === "london" ? "London and the country" : "The West"}</h3><ul>${houses.filter(house => house.office === office).map(house => `<li><a href="${url(house)}" data-peek="${house.id}"${page.path === url(house) ? ' aria-current="page"' : ""}>${esc(house.name)}</a></li>`).join("")}</ul></nav>`).join("")}
  </div>
  <div class="contents-foot"><button type="button" class="plain" data-sound aria-pressed="false">Play rain and a clock</button><span data-options></span></div>
</dialog>`,
    after: `<footer class="foot">
  <div class="foot-mark">${mark(54)}</div>
  <p class="foot-line">A droveway is a wide green road used for walking cattle to market. We have houses in England and in the American West.</p>
  <div class="foot-cols">
    <nav aria-label="Foot of page"><ul><li>${link("/houses/", "The houses")}</li><li>${link("/brief/", "Private brief")}</li><li>${link("/compare/", "Side by side")}</li><li>${link("/day/", "A day of viewings")}</li></ul><ul><li>${link("/kept/", "Kept houses")}</li><li>${link("/left/", "What has left this page")}</li><li>${link("/agents/", "For other assistants")}</li><li>${link("/colophon/", "Colophon and credits")}</li></ul></nav>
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
    <h1 id="cover-title">Twenty<br class="tall-only"> houses,<br> written down<br> plainly</h1>
    <p class="cover-note">Tell the page your price and what you cannot live with. It finds the houses that fit. Our assistant is told neither.</p>
    <p class="cover-acts"><a class="act" href="/brief/">Write a private brief</a> <button type="button" class="plain" data-open="office" aria-expanded="false">Ask the office</button></p>
    <p class="demo">${DEMO_LABEL}. Every house is made up, and every record lists what is wrong with it.</p>
  </div>
  ${plate(weavers.photos[0], { cls: "cover-plate", eager: true, ratio: 0.9, sizes: "(max-width: 800px) 100vw, 50vw" })}
</section>
${sides({ houses, take: "london", base: "/", title: `The private brief`, words: "Tell the page what you could pay and what would rule a house out. It weighs the houses here, on your device. The assistant hears only which ones fit." })}
<article class="spread spread-a">
  <div class="leaf"><h2><a href="${url(weavers)}">${esc(weavers.name)}</a></h2><p class="where">${esc(weavers.place)}</p><p>${esc(weavers.intro)}</p><p class="more"><a href="${url(weavers)}">Turn to the house</a></p></div>
  ${plate(weavers.photos[3], { ratio: 0.84, sizes: "(max-width: 800px) 100vw, 46vw" })}
  ${plate(weavers.photos[2], { cls: "inset", ratio: 1.5, sizes: "(max-width: 800px) 70vw, 30vw" })}
</article>
${today(ours.find(house => house.id === "tide-house"), "/houses/tide-house/")}
<article class="spread spread-b">
  ${plate(marsh.photos[1], { ratio: 1.9, sizes: "100vw" })}
  <div class="leaf"><h2><a href="${url(marsh)}">${esc(marsh.name)}</a></h2><p class="where">${esc(marsh.place)}</p><p>${esc(marsh.intro)}</p><p class="more"><a href="${url(marsh)}">Turn to the house</a></p></div>
  ${plate(marsh.photos[4], { cls: "inset", ratio: 0.8, sizes: "(max-width: 800px) 60vw, 26vw" })}
</article>
<section class="register" aria-labelledby="register-title">
  <div class="register-side"><div class="peek" data-peeks aria-hidden="true">${houses.map((house, i) => `<div class="peek-item${i === 1 ? " on" : ""}" data-peek-for="${house.id}">${img(house.photos[0], { ratio: 0.8, sizes: "28vw", widths: [320, 480, 640, 900], alt: "" })}</div>`).join("")}</div></div>
  <div class="register-list"><h2 id="register-title">London and the country</h2><ol class="entries">${ours.map(contentsRow).join("")}</ol>
  <h2>The West</h2><ol class="entries small">${houses.filter(isWest).map(contentsRow).join("")}</ol></div>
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
  const group = (office, title) => `<section aria-labelledby="g-${office}"><h2 id="g-${office}">${title}</h2><ul class="gallery">${houses.filter(house => house.office === office).map(house => `<li data-house="${house.id}"><a href="${url(house)}">${img(house.photos[0], { ratio: 1.5, sizes: "(max-width: 700px) 100vw, 40vw", widths: [480, 720, 960, 1280], cls: isNight(house.photos[0]) ? "tipped" : "" })}<span class="entry-name">${esc(house.name)}</span></a><p>${esc(house.place)}. ${money(house.price)}.</p><p class="line">${esc(house.line)}</p><p class="against">Against it: ${esc(against(house))}</p></li>`).join("")}</ul></section>`;
  return `<header class="page-head"><h1>The houses</h1><p>${DEMO_LABEL}. Prices are made up, like the houses. The photographs are real, and show other homes.</p></header>
<form class="sift form" data-sift aria-label="Sift the houses"><label>Bedrooms, at least<input type="number" name="minBedrooms" min="0" max="12"></label><label>Price, at most<input name="maxPrice" inputmode="numeric" placeholder="Pounds"></label>
<div class="ticks"><label class="tick"><input type="checkbox" name="garden"> Garden</label><label class="tick"><input type="checkbox" name="stepFree"> Level access</label><label class="tick"><input type="checkbox" name="water"> Water</label><label class="tick"><input type="checkbox" name="quiet"> Quiet</label></div><button type="reset" class="plain">Clear</button></form>
<p class="sift-status" role="status" data-sift-status>All twenty houses.</p>
${group("london", "London and the country")}${group("west", "The West")}`;
}

/**
 * Each house has its own cover and its own order of plates, set by hand. No cover prints
 * a word over its plate. "side" and "left" stand the plate beside the title, "tall" is a
 * door, upright, and "wide" sets the title above a plate at its full shape. In an essay a
 * number is a photograph's place in the set, "+" puts two side by side, "h" sets the
 * house's history beside a plate, and "drawn" is the one fact drawn from the record.
 */
const ESSAY = {
  "weavers-house": ["tall", "2full", "drawn", "4h", "1>3"],
  "marsh-rectory": ["wide", "1full", "drawn", "2<3", "4h"],
  "fallow-court": ["left", "2h", "drawn", "3>1", "4mid"],
  "long-library": ["side", "drawn", "1full", "2<4", "3h"],
  "tide-house": ["wide", "drawn", "4full", "2<5", "3h"],
  "halter-mews": ["side", "1>2", "drawn", "4h", "3mid"],
  "lantern-house": ["tall", "3h", "drawn", "4full", "1<2"],
  "sallow-hall": ["left", "drawn", "1full", "2<4", "3h"],
  "pightle-farm": ["wide", "2h", "1full", "drawn", "3<4"],
  "narrow-house": ["side", "drawn", "h"],
};
const WESTERN = [["left", "1full", "drawn", "2h", "3<4", "5mid"], ["wide", "drawn", "1>2", "3full", "4h", "5mid"], ["side", "1h", "drawn", "2full", "3<4", "5mid"]];

/**
 * What matters most about a house comes first. Most open their rooms; a house with a hard
 * drawback opens with that; one whose value is in its land or its papers opens its record.
 */
const FIRST = {
  worth: ["narrow-house", "tide-house", "lantern-house", "lame-horse", "small-hours"],
  record: ["marsh-rectory", "pightle-farm", "hard-winter", "timber-section", "sage-flat", "cottonwood"],
};
export const chapterOrder = id => FIRST.worth.includes(id) ? ["worth", "rooms", "record"] : FIRST.record.includes(id) ? ["record", "rooms", "worth"] : ["rooms", "record", "worth"];

function essay(house) {
  const west = isWest(house);
  const plan = west ? WESTERN[house.name.length % 3] : ESSAY[house.id];
  let number = 1;
  const at = (i, options) => plate(house.photos[i], { number: (number += 1), ...options });
  const has = i => i < house.photos.length;
  const rows = plan.slice(1).map(row => {
    const [first, second] = [...row.matchAll(/\d/g)].map(Number);
    if (row === "drawn") return figure(house);
    if (row === "h") return `<div class="row-history alone"><p class="history">${esc(house.history)}</p></div>`;
    if (!has(first)) return "";
    if (second !== undefined && has(second)) {
      const late = row.includes("<");
      return `<div class="row-pair${late ? " late" : ""}">${at(first, { ratio: late ? 1.4 : 0.78, sizes: "(max-width: 800px) 100vw, 56vw" })}${at(second, { ratio: late ? 0.78 : 1.4, sizes: "(max-width: 800px) 100vw, 56vw" })}</div>`;
    }
    if (row.endsWith("h")) return `<div class="row-history">${at(first, { ratio: 0.86, sizes: "(max-width: 800px) 100vw, 46vw" })}<p class="history">${esc(house.history)}</p></div>`;
    return `<div class="row-one">${at(first, row.endsWith("full") ? { cls: "full", ratio: wide(house.photos[first]) ? 2.2 : 1.9, sizes: "100vw" } : { cls: "mid", ratio: 1.5, sizes: "(max-width: 800px) 100vw, 60vw" })}</div>`;
  });
  return { cover: plan[0], rows: rows.join("\n") };
}
const COVER = { side: [1.05, "58vw"], left: [1.1, "62vw"], tall: [0.8, "38vw"], wide: [1.5, "58vw"] };

export function house({ house, houses, next }) {
  const [first] = house.photos;
  const { cover, rows } = essay(house);
  const size = measure(house);
  const chapters = {
    rooms: `<section class="chapter" id="rooms" aria-labelledby="rooms-title"><header><h2 id="rooms-title">Rooms</h2><p>${size.floors === 1 ? "One floor" : `${["", "", "Two", "Three", "Four", "Five"][size.floors]} floors`}, ${roomCount(house)} rooms. The model and the plans are drawn from the same measurements.</p></header>${rooms(house)}</section>`,
    record: `<section class="chapter paper" id="record" aria-labelledby="record-title"><header><h2 id="record-title">The record</h2><p>Each line gives its source and the month it was checked. All of it is made up for this demonstration.</p></header>${factTable(house)}${keeping(house)}${papers(house)}</section>`,
    worth: `<section class="chapter worth-knowing" id="worth" aria-labelledby="worth-title"><header><h2 id="worth-title">Worth knowing</h2><p>What we would want to know before we set out.</p></header>${worth(house)}</section>`,
  };
  const names = { rooms: "Rooms", record: "Record", worth: "Worth knowing" };
  return `<article class="house" data-house-page="${house.id}">
<header class="title-spread cover-${cover}" style="--n:${Math.max(...house.name.split(" ").map(word => word.length))};--len:${house.name.length};--words:${house.name.split(" ").length}">
  <div class="title-leaf">${running("Droveway", esc(house.place))}
    <h1>${esc(house.name)}</h1><p class="where">${esc(house.place)}</p>
    <p class="price">${money(house.price)}</p><p class="line">${esc(house.line)}</p>
    <p class="keep-row"><button type="button" class="plain" data-keep="${house.id}" aria-pressed="false">Keep this house</button><a href="/compare/?a=${house.id}">Compare with another house</a><button type="button" class="plain" data-print>Print it</button></p>
    <p class="demo">${PHOTO_NOTE}</p></div>
  ${plate(first, { cls: "lead", number: 1, eager: true, ratio: COVER[cover][0], sizes: `(max-width: 800px) 100vw, ${COVER[cover][1]}` })}
</header>
<nav class="tabs" aria-label="On this page"><ul>${[["intro", "House"], ...chapterOrder(house.id).map(name => [name, names[name]]), ["near", "Nearby"], ["view", "Visit"]].map(([to, text]) => `<li><a href="#${to}">${text}</a></li>`).join("")}</ul></nav>
<section class="opening" id="intro" aria-label="Description"><p class="intro">${esc(house.intro)}</p>${dl(keyFacts(house), "key")}</section>
<div class="plates">${rows}</div>
${chapterOrder(house.id).map(name => chapters[name]).join("\n")}
<section class="chapter near" id="near" aria-labelledby="near-title"><div class="near-text"><h2 id="near-title">Nearby</h2><p class="large">${esc(house.neighbourhood)}</p></div><div class="diary"><h2 id="year-title">From the house diary</h2>${year(house)}</div></section>
<section class="chapter visit" id="view" aria-labelledby="view-title"><div class="asking"><h2 id="ask-title">Ask about ${esc(house.name)}</h2>${askList(house)}</div><div><h2 id="view-title">Request a viewing</h2>${viewingForm(house)}</div></section>
<nav class="next" aria-label="Next house"><a href="${url(next)}"><span>Next in the book</span><strong>${esc(next.name)}</strong><span>${esc(next.place)}</span></a>${img(next.photos[0], { ratio: 1.6, sizes: "40vw", widths: [480, 800, 1200], alt: "" })}</nav>
</article>`;
}
export const roomCount = house => house.plan.levels.flatMap(level => level.rooms).filter(room => !["stair", "void", "outside", "hall"].includes(room.kind)).length;

export const compare = ({ houses }) => `<header class="page-head"><h1>Side by side</h1><p>The same facts for two houses, and the drawbacks of each.</p></header>
<form class="pick form" data-compare><label>First house<select name="a">${options(houses, "weavers-house")}</select></label><label>Second house<select name="b">${options(houses, "narrow-house")}</select></label></form>
<div class="compared" data-compared aria-live="polite"><noscript>This page needs JavaScript to lay two houses side by side.</noscript></div>`;

export const brief = () => `<header class="page-head"><h1>The private brief</h1><p>Your answers stay in this browser. Nothing on this form is sent to us, to the assistant or to anyone else.</p></header>
<div class="brief-spread open-book"><div class="side"><h2 class="side-title">Your side. It stays on this device.</h2>${briefForm()}</div>
<div class="brief-results side"><section class="told" aria-labelledby="told-title"><h2 class="side-title" id="told-title">All that the assistant may be told</h2><div data-brief-told aria-live="polite"></div><p class="hears-check" data-brief-check></p></section>
<section aria-labelledby="fit-title"><h2 id="fit-title">Houses that fit</h2><div data-brief-fits></div></section></div></div>`;

export const day = ({ houses }) => `<header class="page-head"><h1>A day of viewings</h1><p>Choose up to three houses from one office. We put them in a sensible order and leave time to look properly.</p></header>
<form class="day form" data-day><div class="row"><label>First<select name="one">${options(houses, "marsh-rectory")}</select></label><label>Second<select name="two"><option value="">None</option>${options(houses, "pightle-farm")}</select></label><label>Third<select name="three"><option value="">None</option>${options(houses)}</select></label></div><div class="row"><label>Day<input type="date" name="date" required></label><label>Start<select name="start">${["08:30", "09:00", "09:30", "10:00", "10:30", "11:00"].map(time => `<option${time === "09:30" ? " selected" : ""}>${time}</option>`).join("")}</select></label></div></form>
<div class="day-plan" data-day-plan aria-live="polite"><noscript>This page needs JavaScript to plan a day.</noscript></div>`;

export const kept = () => `<header class="page-head"><h1>Kept houses</h1><p>Kept in this browser only. Print the page and it becomes a small book.</p></header><div class="kept" data-kept aria-live="polite"><noscript>This page needs JavaScript to remember houses.</noscript></div>${blankLeaves}`;

export const left = () => `<header class="page-head"><h1>What has left this page</h1><p>Every request this page has made to another computer since you opened this tab, and what was in it.</p></header><div class="ledger" data-ledger aria-live="polite"></div>
<section class="chapter how" aria-labelledby="how-title"><header><h2 id="how-title">How this is kept true</h2></header><div>
<p>The page watches its own network calls and writes each one down here before it goes. It then searches the text for your ceiling and your reasons, and tells you if it finds either.</p>
<p>Without a key, the assistant reads the records on your own device and sends nothing. If you add your own AI key, your chat messages and the public records it reads go to the provider you chose. Nothing goes to us, because there is no server.</p>
<p>One thing can still be inferred. If the assistant is told that three houses fit your brief, a careful reader could guess something about it. The names, their order and public facts are all it gets.</p></div></section>`;

export const agents = () => `<header class="page-head"><h1>For other assistants</h1><p>Another site’s assistant may put questions to these houses. It can search them, read one record and compare two. Every fact it gets is already on the public pages.</p></header>${knocking()}
<section class="chapter how" aria-labelledby="door-title"><header><h2 id="door-title">What other sites can ask</h2></header><div><p>The last two are here because they fail. The private brief and the viewing request are never offered to another site.</p><p>An assistant elsewhere finds the door through <a href="/agent-manifest.json">the manifest</a> and <a href="/agent-mcp.json">the list of actions</a>. The records it reads are a fresh copy, so it cannot see what a visitor has typed or kept.</p>${secondOpinion()}</div></section>`;

export const colophon = ({ houses, photos, site }) => `<header class="page-head"><h1>Colophon</h1><p>${site.name} is an entry for the Open Agentic Web Challenge. The agency, the houses and the records are invented.</p></header>
<section class="chapter" aria-labelledby="made-title"><header><h2 id="made-title">How it is made</h2></header><div><p>Plain web pages, one record for each house, and the official agent runtime from the Cognizant AI Lab, unchanged. The plans and the timber models are drawn from the same measurements.</p><p>Other sites’ assistants may read the records too. <a href="/agents/">Try the questions they can ask.</a></p><p data-options></p></div></section>
<section class="chapter" aria-labelledby="credits-title"><header><h2 id="credits-title">Photographs</h2><p>All from Unsplash, under its free licence. They show other real homes and places, cropped but not altered.</p></header><ul class="credits">${photos.map(photo => `<li><a href="${photo.url}?w=1600&amp;q=75" rel="noopener">${esc(photo.alt)}</a> <span>${by(photo)}${photo.on ? `, ${esc(photo.on)}` : ""}</span></li>`).join("")}</ul></section>`;

export const missing = () => `<header class="page-head missing"><h1>This page is missing from the book</h1><div><p>It may have been moved, or never written.</p><p class="more"><a href="/houses/">Go to the houses</a></p></div></header>${tornLeaf}`;
