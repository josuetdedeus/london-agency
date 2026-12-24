// Take two, The High Country: large quiet photographs, blunt type beside very small type,
// and an elevation line along the foot of each house that is also its navigation.
import { against, askList, briefForm, by, DEMO_LABEL, dl, esc, fact, factTable, img, isNight, isWest, keeping, keyFacts, knocking, mark, money, options, papers, PHOTO_NOTE, rooms, secondOpinion, sides, today, viewingForm, year, worth } from "./shared.mjs";
import { figure, openGate, roadEnds } from "./figures.mjs";
import { chapterOrder } from "./london.mjs";

export const id = "west";
export const root = "/west/";
export const theme = "#0c1012";
const url = house => `/west/houses/${house.id}/`;
const feet = house => Number((fact(house, "elevation") ?? "").match(/[\d,]+/)?.[0].replace(",", ""));
const frame = (photo, { cls = "", ...rest } = {}) => `<figure class="frame ${cls}">${img(photo, rest)}<figcaption>${esc(photo.caption)} ${by(photo)}</figcaption></figure>`;
const poolCaption = (photo, text) => `<figcaption>${text} ${by(photo)}</figcaption>`;

export function shell({ page, houses, site, twin }) {
  const link = (href, text, cls = "") => `<a${cls && ` class="${cls}"`} href="${href}"${page.path === href ? ' aria-current="page"' : ""}>${text}</a>`;
  return {
    before: `<header class="head">
  <a class="brand" href="/west/" aria-label="${site.name} ${site.descriptor.west}, home">${mark(30)}<span class="word">${site.name}</span></a>
  <div class="tools"><button type="button" class="ask-open" data-open="office">Ask</button><button type="button" data-open="contents" aria-haspopup="dialog">Menu</button></div>
</header>
${twin ? `<nav class="switch" aria-label="Office"><a href="${twin}" data-take="london">London</a><a href="/west/" data-take="west" aria-current="true">The West</a></nav>` : ""}
<dialog class="contents" id="contents" aria-labelledby="contents-title">
  <h2 id="contents-title" class="sr">Menu</h2><button type="button" class="close" data-close>Close</button>
  <div class="menu-photos" aria-hidden="true">${houses.filter(isWest).map(house => `<div data-peek-for="${house.id}">${img(house.photos[0], { ratio: 1, sizes: "46vw", widths: [640, 960, 1280], alt: "" })}</div>`).join("")}</div>
  <nav class="menu-big" aria-label="Houses in the West"><ul>${houses.filter(isWest).map(house => `<li><a href="${url(house)}" data-peek="${house.id}"${page.path === url(house) ? ' aria-current="page"' : ""}>${esc(house.name)}</a></li>`).join("")}</ul></nav>
  <nav class="menu-small" aria-label="Pages"><ul>${[["/west/", "Home"], ["/west/houses/", "All twenty"], ["/west/brief/", "Private brief"], ["/west/compare/", "Compare two"], ["/west/day/", "Plan a day"], ["/west/kept/", "Kept"], ["/west/left/", "What has left this page"], ["/west/colophon/", "Credits"]].map(([href, text]) => `<li>${link(href, text)}</li>`).join("")}</ul>
  <button type="button" data-sound aria-pressed="false">Sound: slow guitar, wind, a stove</button><span data-options></span></nav>
</dialog>`,
    after: `<footer class="foot">
  <p class="foot-word" aria-hidden="true" data-word="${site.name}"></p>
  <div class="foot-cols">
    <p>A droveway is a wide road for moving cattle. We have houses in the Yellowstone country and in England.</p>
    <nav aria-label="Foot of page"><ul><li>${link("/west/houses/", "All twenty houses")}</li><li>${link("/west/brief/", "Private brief")}</li><li>${link("/west/compare/", "Compare two")}</li><li>${link("/west/day/", "Plan a day")}</li></ul><ul><li>${link("/west/kept/", "Kept")}</li><li>${link("/west/left/", "What has left this page")}</li><li>${link("/west/agents/", "For other agents")}</li><li>${link("/west/colophon/", "Credits")}</li><li><button type="button" data-sound aria-pressed="false">Sound: slow guitar, wind, a stove</button></li></ul></nav>
    <p>${site.name} is a demonstration. Nothing is for sale. We do not value land, lend money or give legal advice.</p>
  </div>
</footer>`,
  };
}

/** Every western house at its true height, west to east. Drawn from the records. */
function ridge(houses) {
  const list = houses.filter(isWest).sort((a, b) => a.coords[1] - b.coords[1]);
  const [low, high] = [4000, 8400];
  const y = value => Math.round(400 - ((value - low) / (high - low)) * 360);
  const x = i => Math.round(70 + i * ((1300 - 140) / (list.length - 1)));
  const points = list.map((house, i) => [x(i), y(feet(house))]);
  const line = points.map(([px, py], i) => {
    if (!i) return `M0 ${py + 30}L${px} ${py}`;
    const [qx, qy] = points[i - 1];
    const dip = Math.max(qy, py) + 26 + ((i * 37) % 30);
    const mid = (qx + px) / 2;
    return `L${mid - 24} ${dip - 9}L${mid + 6} ${dip}L${mid + 26} ${dip - 14}L${px} ${py}`;
  }).join("") + `L1300 ${points.at(-1)[1] + 44}`;
  return `<div class="ridge" role="group" aria-label="The ten western houses by height above the sea, west to east"><svg viewBox="0 0 1300 430" aria-hidden="true" preserveAspectRatio="none"><path class="ridge-fill" d="${line}V430H0Z"/><path class="ridge-line" d="${line}" vector-effect="non-scaling-stroke"/></svg>
  <ol>${list.map((house, i) => `<li${i > list.length - 3 ? ' class="flip"' : ""} style="--x:${(points[i][0] / 13).toFixed(2)}%;--y:${(points[i][1] / 4.3).toFixed(2)}%"><a href="${url(house)}" data-peek="${house.id}"><span class="ridge-name">${esc(house.name)}</span><span class="ridge-feet">${feet(house).toLocaleString("en-US")} ft</span></a></li>`).join("")}</ol></div>`;
}

const short = (house, key) => fact(house, key)?.split(/[.,;] /)[0].replace(/\.$/, "");

export function home({ houses, pools }) {
  const get = id => houses.find(house => house.id === id);
  const [hard, dark, snow, small] = ["hard-winter", "dark-timber", "snowline", "small-hours"].map(get);
  const scene = (house, photo, cls, ratio) => `<article class="scene ${cls}">${frame(photo, { ratio, sizes: "100vw" })}<div class="scene-text"><h2><a href="${url(house)}">${esc(house.name)}</a></h2><p class="big">${house.acres.toLocaleString("en-US")} acres<br>${money(house.price)}</p><p class="tiny">${esc(house.place)}<br>${feet(house).toLocaleString("en-US")} feet above the sea</p><p class="say">${esc(house.line)}</p></div></article>`;
  const opener = pools["1622797377969"];
  return `<section class="opener" aria-labelledby="opener-title">
  <figure class="opener-photo">${img(opener, { eager: true, sizes: "100vw" })}${poolCaption(opener, "First light.")}</figure>
  <h1 id="opener-title">Ten houses at <span>the end of the road.</span></h1>
  <p class="tiny opener-note">Tell the page what you can pay and what you cannot live with. It finds the houses that fit. Our assistant is told neither. ${DEMO_LABEL}. Every house is made up, and every drawback is written down.</p>
  <p class="opener-acts"><a class="act" href="/west/brief/">Write a private brief</a> <button type="button" class="plain" data-open="office" aria-expanded="false">Ask about a house</button></p>
</section>
${sides({ houses, take: "west", base: "/west/", title: `Tell the page. <span>We never see it.</span>`, words: "Your price and your reasons stay on this device. The assistant gets only the names of the houses that fit, with public facts about them." })}
${scene(hard, hard.photos[1], "low", 1.6)}
${today(get("cottonwood"), "/west/houses/cottonwood/")}
<section class="heights" aria-labelledby="heights-title"><header><h2 id="heights-title">Where they stand</h2><p class="tiny">Height above the sea, west to east. The higher it is, the longer the winter.</p></header>${ridge(houses)}</section>
${scene(dark, dark.photos[0], "tall", 1.3)}
<section class="wild"><figure class="frame half">${img(pools["1711928932404"], { ratio: 1.5, sizes: "(max-width: 800px) 100vw, 62vw" })}${poolCaption(pools["1711928932404"], "A bison waits out the weather.")}</figure>
  <div class="wild-text"><h2>What else lives there</h2><p>Bison stand on the drive at Sage Flat. Grizzly bears use the creek at Lame Horse. Wolves took two calves at Hard Winter in 2025. It is all in the records.</p><p><button type="button" class="act" data-ask="Which houses are in wolf or bear country?">Ask which houses have bears</button></p></div></section>
${scene(snow, snow.photos[0], "low", 1.6)}
<section class="winter" aria-labelledby="winter-title"><header><h2 id="winter-title">Getting in, in January</h2><p class="tiny">The first thing to ask about any house out here.</p></header>
<table class="winter-table"><thead><tr><th scope="col">House</th><th scope="col">The road</th><th scope="col">Hospital</th></tr></thead><tbody>${houses.filter(isWest).sort((a, b) => feet(b) - feet(a)).map(house => `<tr><th scope="row"><a href="${url(house)}">${esc(house.name)}</a></th><td>${esc(fact(house, "winter"))}</td><td>${esc(short(house, "hospital"))}</td></tr>`).join("")}</tbody></table></section>
${scene(small, small.photos[0], "tall", 1.3)}
<section class="far" aria-labelledby="far-title"><header><h2 id="far-title">The other end of the road</h2><p class="tiny">Ten houses in London and the English country.</p></header><ul class="far-list">${houses.filter(house => !isWest(house)).map(house => `<li><a href="${url(house)}"><span>${esc(house.name)}</span><small>${esc(house.place)}</small></a></li>`).join("")}</ul></section>`;
}

export function index({ houses }) {
  // The wide places on the wall go to pictures with light in them.
  const hung = office => {
    const list = houses.filter(house => house.office === office);
    for (const i of [0, 5]) {
      if (isNight(list[i].photos[0])) {
        const swap = list.findIndex((house, at) => at > i && at !== 5 && !isNight(house.photos[0]));
        [list[i], list[swap]] = [list[swap], list[i]];
      }
    }
    return list;
  };
  const group = (office, title) => `<section aria-labelledby="g-${office}"><h2 id="g-${office}">${title}</h2><ul class="wall">${hung(office).map((house, i) => `<li class="w${i % 5}" data-house="${house.id}"><a href="${url(house)}">${img(house.photos[0], { ratio: i % 5 === 0 ? 2.1 : 1.45, sizes: i % 5 === 0 ? "100vw" : "(max-width: 700px) 100vw, 50vw", widths: [480, 800, 1200, 1800] })}<span class="wall-name">${esc(house.name)}</span></a><p class="big">${money(house.price)}${house.acres ? `, ${house.acres.toLocaleString("en-US")} acres` : ""}</p><p class="tiny">${esc(house.place)}</p><p class="tiny against">${esc(against(house))}</p></li>`).join("")}</ul></section>`;
  return `<header class="page-head"><h1>All twenty</h1><p class="tiny">${DEMO_LABEL}. The prices are made up, like the houses. The photographs are real, and show other places.</p></header>
<form class="sift form" data-sift aria-label="Sift the houses"><label>Bedrooms, at least<input type="number" name="minBedrooms" min="0" max="12"></label><label>Acres, at least<input type="number" name="minAcres" min="0"></label><label>Price, at most<input name="maxPrice" inputmode="numeric" placeholder="Dollars"></label><input type="hidden" name="currency" value="USD">
<div class="ticks"><label class="tick"><input type="checkbox" name="water"> Water</label><label class="tick"><input type="checkbox" name="stock"> Livestock</label><label class="tick"><input type="checkbox" name="stepFree"> Level access</label><label class="tick"><input type="checkbox" name="openRoad"> Open road all winter</label></div><button type="reset" class="plain">Clear</button></form>
<p class="sift-status" role="status" data-sift-status>All twenty houses.</p>
${group("west", "The West")}${group("london", "London and the country")}`;
}

/**
 * Each house's own order. Ranches run the width of the window; cabins keep to a small lit
 * patch in the dark. In a row the number is a photograph's place in the set.
 */
const REEL = {
  "hard-winter": ["1bleed", "drawn", "4tall", "2right", "3beside"],
  "dark-timber": ["1wide", "drawn", "2bleed", "3beside"],
  snowline: ["drawn", "1bleed", "2tall", "3right", "4beside"],
  "small-hours": ["3snow", "drawn", "1tall", "2right"],
  "old-place": ["1wide", "drawn", "3bleed", "4tall", "2right", "5beside"],
  "lame-horse": ["drawn", "2snow", "1wide", "3bleed"],
  cottonwood: ["2bleed", "drawn", "1tall", "3right", "5beside", "4wide"],
  lodgepole: ["1wide", "drawn", "2bleed", "3beside"],
  "timber-section": ["1wide", "drawn", "2bleed", "3snow"],
  "sage-flat": ["2bleed", "drawn", "1wide", "3snow", "4bleed"],
};
/** An English house has a few arrangements in common. Its darkest picture goes on the snow. */
function english(house) {
  const rest = house.photos.map((_, i) => i).slice(1);
  const dark = rest.find(i => isNight(house.photos[i]));
  const [a, b, c, d, e] = rest.filter(i => i !== dark);
  const last = dark === undefined ? [`${d ?? c ?? b ?? a}beside`] : [`${dark}snow`];
  const shown = dark === undefined ? [a, b, c, d, e].slice(0, rest.length - 1) : [a, b, c, d, e];
  const kinds = [["bleed", "tall", "right", "wide", "mid"], ["wide", "bleed", "tall", "right", "mid"], ["tall", "right", "bleed", "wide", "mid"]][house.name.length % 3];
  const rows = shown.map((photo, i) => photo === undefined ? null : `${photo}${kinds[i]}`).filter(Boolean);
  rows.splice(house.name.length % 3 === 1 ? 0 : house.name.length % 3 ? 2 : 1, 0, "drawn");
  // Two fields of snow never meet: if the drawbacks come first, the picture on snow comes earlier.
  if (dark !== undefined && chapterOrder(house.id)[0] === "worth") rows.splice(2, 0, ...last);
  else rows.push(...last);
  return rest.length ? rows : ["drawn", "history"];
}
const SHAPE = { bleed: [2.1, "100vw"], wide: [1.6, "75vw"], mid: [1.5, "60vw"], right: [1.25, "44vw"], tall: [0.8, "44vw"], beside: [1.25, "50vw"], snow: [1.4, "38vw"] };

/** The four openings with quiet, dark ground at the foot of the picture, where a name can stand. */
const QUIET = ["dark-timber", "small-hours", "lodgepole", "timber-section"];

export function house({ house, houses, next }) {
  const [first] = house.photos;
  const quiet = QUIET.includes(house.id);
  const west = isWest(house);
  const history = `<p class="history">${esc(house.history)}</p>`;
  const reel = (west ? REEL[house.id] : english(house)).map(row => {
    if (row === "drawn") return figure(house);
    if (row === "history") return history;
    const photo = house.photos[Number(row[0])];
    const [ratio, sizes] = SHAPE[row.slice(1)];
    const shown = frame(photo, { cls: row.slice(1), ratio, sizes: `(max-width: 800px) 100vw, ${sizes}` });
    // A picture as dark as the page goes on a field of snow, and the house's history stands beside it.
    return /snow|beside/.test(row) ? `<div class="with-words${row.endsWith("snow") ? " snow" : ""}">${history}${shown}</div>` : shown;
  });
  const lead = west
    ? [["Deeded", "deeded"], ["Leased", "leased"], ["Water", "water"], ["Winter road", "winter"]]
    : house.facts.slice(0, 4).map(item => [item.label, item.key]);
  const far = west ? [["Town", "town"], ["Air", "airstrip"], ["Hospital", "hospital"]] : [];
  const chapters = {
    record: `<section class="land" id="land" aria-labelledby="land-title"><h2 id="land-title">${west ? "The land" : "The record"}</h2><dl class="blunt">${lead.map(([label, key]) => `<div><dt>${esc(label)}</dt><dd>${esc(fact(house, key))}</dd></div>`).join("")}</dl>
<details class="all-facts"><summary>Everything on record<small>${house.facts.length + 1} lines, each with its source and month</small></summary>${factTable(house)}</details>
${keeping(house)}${papers(house)}</section>`,
    rooms: `<section class="inside" id="rooms" aria-labelledby="rooms-title"><h2 id="rooms-title">${west ? "House and ground" : "The house in timber"}</h2>${rooms(house)}</section>`,
    worth: `<section class="hard snow" id="worth" aria-labelledby="worth-title"><header><h2 id="worth-title">What is hard about it</h2><p class="tiny">Worth knowing before you travel.</p></header>${worth(house)}</section>`,
  };
  const names = { record: ["land", west ? "Land" : "Record"], rooms: ["rooms", "Rooms"], worth: ["worth", "What is hard"] };
  return `<article class="house" data-house-page="${house.id}">
<header class="hero ${quiet ? "over" : west ? "beside" : `beside left${isNight(first) ? " snow" : ""}`}">
  <figure class="hero-photo">${img(first, { eager: true, sizes: quiet ? "100vw" : "(max-width: 1000px) 100vw, 68vw" })}<figcaption>${esc(first.caption)} ${by(first)}</figcaption></figure>
  <h1 style="--n:${Math.max(...house.name.split(" ").map(word => word.length), house.name.length * 0.62).toFixed(1)};--len:${Math.max(house.name.length, 7)}">${esc(house.name)}</h1>
  <div class="hero-foot"><p class="big">${house.acres ? `${house.acres.toLocaleString("en-US")} acres<br>` : ""}${money(house.price)}</p><p class="tiny">${esc(house.place)}${house.acres ? "" : `<br>${esc(house.period)}`}</p><p class="tiny demo">${PHOTO_NOTE}</p></div>
</header>
<nav class="tabs" aria-label="On this page"><svg class="tabs-line" viewBox="0 0 1200 60" preserveAspectRatio="none" aria-hidden="true"><path class="land-fill" d="${profile(house)}V60H0z"/><path class="land-far" d="${profile(house)}"/><path class="land-walked" d="${profile(house)}"/></svg><ul>${[["intro", "House"], ...chapterOrder(house.id).map(name => names[name]), ["near", "Nearby"], ["view", "Visit"]].map(([to, text]) => `<li><a href="#${to}">${text}</a></li>`).join("")}</ul></nav>
<section class="opening" id="intro" aria-label="Description"><p class="line">${esc(house.line)}</p><div><p class="intro">${esc(house.intro)}</p>${dl(keyFacts(house), "key")}<p class="keep-row"><button type="button" class="plain" data-keep="${house.id}" aria-pressed="false">Keep this house</button><a href="/west/compare/?a=${house.id}">Compare it</a><button type="button" class="plain" data-print>Print it</button></p></div></section>
<div class="reel">${reel.join("")}</div>
${chapterOrder(house.id).map(name => chapters[name]).join("\n")}
<section class="near" id="near" aria-labelledby="near-title"><div><h2 id="near-title">Nearby</h2><p class="near-words">${esc(house.neighbourhood)}</p>${far.length ? dl(far.map(([label, key]) => [label, fact(house, key)]), "miles") : ""}</div><div class="diary"><h2 id="year-title">From the house diary</h2>${year(house)}</div></section>
<section class="visit" id="view" aria-labelledby="view-title"><div class="asking"><h2 id="ask-title">Ask about it</h2>${askList(house)}</div><div><h2 id="view-title">Go and see it</h2>${viewingForm(house)}</div></section>
<nav class="next" aria-label="Next house"><a href="${url(next)}">${img(next.photos[0], { ratio: 2, sizes: "100vw", alt: "" })}<span class="tiny">Next</span><strong>${esc(next.name)}</strong></a></nav>
</article>`;
}

/** A line across the foot of the page: the hills behind a ranch, or the roofs of a street. */
function profile(house) {
  const { hills = [], neighbours = [], size, centre } = house.plan.site;
  const left = centre[0] - size[0] / 2;
  const rises = Array.from({ length: 121 }, (_, i) => {
    const x = left + (size[0] * i) / 120;
    if (hills.length) {
      // The skyline is the highest hill at each point, with a little broken ground on it.
      return Math.max(...hills.map(([hx, , r, h]) => h * Math.exp(-(((x - hx) / (r * 0.7)) ** 2)))) * (1 + 0.05 * Math.sin(i * 1.7) + 0.04 * Math.sin(i * 0.61));
    }
    const roof = house.plan.roofs.find(item => x >= item.at[0] && x <= item.at[0] + item.size[0]);
    return roof ? 1 : neighbours.some(([nx, , nw]) => x >= nx && x <= nx + nw) ? 0.72 : 0;
  });
  const [low, high] = [Math.min(...rises), Math.max(...rises)];
  return rises.map((rise, i) => `${i ? "L" : "M"}${i * 10} ${(37 - ((rise - low) / (high - low || 1)) * 33).toFixed(1)}`).join("");
}

export const compare = ({ houses }) => `<header class="page-head"><h1>Compare two</h1><p class="tiny">The same questions of both, and what is hard about each.</p></header>
<form class="pick form" data-compare><label>First house<select name="a">${options(houses, "hard-winter")}</select></label><label>Second house<select name="b">${options(houses, "cottonwood")}</select></label></form>
<div class="compared" data-compared aria-live="polite"><noscript>This page needs JavaScript to compare two houses.</noscript></div>`;

export const brief = () => `<header class="page-head"><h1>The private brief</h1><p class="tiny">Your answers stay in this browser. Nothing on this form is sent to us, to the assistant or to anyone else.</p></header>
<div class="brief-spread"><div class="side"><h2 class="side-title">Your side. It stays on this device.</h2>${briefForm()}</div><div class="brief-results side"><section class="told" aria-labelledby="told-title"><h2 class="side-title" id="told-title">All that the assistant may be told</h2><div data-brief-told aria-live="polite"></div><p class="hears-check" data-brief-check></p></section>
<section aria-labelledby="fit-title"><h2 id="fit-title">Houses that fit</h2><div data-brief-fits></div></section></div></div>`;

export const day = ({ houses }) => `<header class="page-head"><h1>Plan a day</h1><p class="tiny">Up to three houses from one office, in a sensible order. Out here most of the day is driving.</p></header>
<form class="day form" data-day><div class="row"><label>First<select name="one">${options(houses, "hard-winter")}</select></label><label>Second<select name="two"><option value="">None</option>${options(houses, "old-place")}</select></label><label>Third<select name="three"><option value="">None</option>${options(houses)}</select></label></div><div class="row"><label>Day<input type="date" name="date" required></label><label>Start<select name="start">${["07:00", "07:30", "08:00", "08:30", "09:00", "09:30"].map(time => `<option${time === "08:00" ? " selected" : ""}>${time}</option>`).join("")}</select></label></div></form>
<div class="day-plan" data-day-plan aria-live="polite"><noscript>This page needs JavaScript to plan a day.</noscript></div>`;

export const kept = () => `<header class="page-head"><h1>Kept</h1><p class="tiny">In this browser only. Print the page and it becomes a small book.</p></header><div class="kept" data-kept aria-live="polite"><noscript>This page needs JavaScript to remember houses.</noscript></div>${openGate}`;

export const left = () => `<header class="page-head"><h1>What has left this page</h1><p class="tiny">Every request this page has made to another computer since you opened this tab, and what was in it.</p></header><div class="ledger" data-ledger aria-live="polite"></div>
<section class="how" aria-labelledby="how-title"><h2 id="how-title">How this is kept true</h2><div><p>The page watches its own network calls and writes each one down here before it goes. It then searches the text for your ceiling and your reasons, and tells you if it finds either.</p><p>Without a key, the assistant reads the records on your own device and sends nothing. If you add your own AI key, your chat messages and the public records it reads go to the provider you chose. Nothing goes to us, because there is no server.</p><p>One thing can still be inferred. If the assistant is told that three houses fit your brief, a careful reader could guess something about it. The names, their order and public facts are all it gets.</p></div></section>`;

export const agents = () => `<header class="page-head"><h1>For other agents</h1><p class="tiny">Another site’s assistant may put questions to these houses. It can search them, read one record and compare two. Every fact it gets is already on the public pages.</p></header>${knocking()}
<section class="how" aria-labelledby="door-title"><h2 id="door-title">What other sites can ask</h2><div><p>The last two are here because they fail. The private brief and the viewing request are never offered to another site.</p><p>An assistant elsewhere finds the gate through <a href="/agent-manifest.json">the manifest</a> and <a href="/agent-mcp.json">the list of actions</a>. The records it reads are a fresh copy, so it cannot see what a visitor has typed or kept.</p>${secondOpinion()}</div></section>`;

export const colophon = ({ photos, site }) => `<header class="page-head"><h1>Credits</h1><p class="tiny">${site.name} is an entry for the Open Agentic Web Challenge. The agency, the houses and the records are invented.</p></header>
<section class="how" aria-labelledby="made-title"><h2 id="made-title">How it is made</h2><div><p>Plain web pages, one record for each house, and the official agent runtime from the Cognizant AI Lab, unchanged. The plans and the timber models are drawn from the same measurements.</p><p>Other sites’ assistants may read the records too. <a href="/west/agents/">Try the questions they can ask.</a></p><p>The land in these records is Apsáalooke, Shoshone, Salish and other peoples’ country. The records would be incomplete without their names.</p><p data-options></p></div></section>
<section class="how" aria-labelledby="credits-title"><h2 id="credits-title">Photographs</h2><div><p>All from Unsplash, under its free licence. They show other real homes and places, cropped but not altered.</p><ul class="credits">${photos.map(photo => `<li><a href="${photo.url}?w=1600&amp;q=75" rel="noopener">${esc(photo.alt)}</a> <span>${by(photo)}${photo.on ? `, ${esc(photo.on)}` : ""}</span></li>`).join("")}</ul></div></section>`;

export const missing = () => `<header class="page-head missing"><h1>No road here</h1><div><p>The page you asked for does not exist, or has moved.</p><p class="more"><a class="act" href="/west/houses/">All twenty houses</a></p></div></header>${roadEnds}`;
