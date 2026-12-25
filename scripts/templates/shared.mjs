// Pieces both takes use. Each returns HTML; the takes arrange them and their stylesheets
// dress them. Nothing here decides what a take looks like.
import { DEMO_LABEL, dayInWords, money, OFFICES, VIEWING_NOTE, yearly } from "../../site/js/agency.js";
import { AVOID, PLACES, WANTS } from "../../site/js/brief.js";
import { EXAMPLES, toldSide } from "../../site/js/sides.js";
import { bounds, measure, planSvg, planWidth, roomSize, roomsOf } from "../../site/js/plan.js";

export { DEMO_LABEL, measure, money, roomSize, roomsOf };
export const PHOTO_NOTE = "Demonstration house, not for sale. Photographs show other real homes.";

export const esc = text => String(text).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
export const LOGO = '<path d="M2 2h6.5C11.5 7.4 13 11.4 13 16s-1.5 8.6-4.5 14H2zM30 2h-6.5C20.5 7.4 19 11.4 19 16s1.5 8.6 4.5 14H30z"/>';
export const mark = (size = 28) => `<svg class="mark" width="${size}" height="${size}" viewBox="0 0 32 32" fill="currentColor" aria-hidden="true">${LOGO}</svg>`;

export const isWest = house => house.office === "west";
export const area = house => {
  const size = measure(house);
  return isWest(house) ? `${size.squareFeet.toLocaleString("en-US")} sq ft` : `${size.squareMetres} sq m`;
};
export const fact = (house, key) => house.facts.find(item => item.key === key)?.value;
export const month = date => {
  const [year, m] = date.split("-");
  return `${["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][Number(m) - 1]} ${year}`;
};

// A photograph with its own "rect" is always that one part of the picture, at every width.
const at = (photo, w, ratio) => photo.rect ? `${photo.url}?auto=format&amp;rect=${photo.rect}&amp;w=${w}&amp;q=75` : `${photo.url}?auto=format&amp;fit=crop&amp;w=${w}&amp;h=${Math.round(w / ratio)}&amp;q=75`;
/**
 * A photograph from the library's own address, cropped only by its size.
 * :param ratio: Width over height of the space it fills. sizes: as in HTML.
 */
export function img(photo, { ratio = photo.ratio, sizes = "100vw", eager = false, widths = [640, 960, 1280, 1680, 2200], cls = "", alt = photo.alt } = {}) {
  if (photo.rect) ratio = photo.ratio;
  const set = widths.map(w => `${at(photo, w, ratio)} ${w}w`).join(", ");
  const mid = widths[Math.min(2, widths.length - 1)];
  return `<img${cls && ` class="${cls}"`} src="${at(photo, mid, ratio)}" srcset="${set}" sizes="${sizes}" width="${mid}" height="${Math.round(mid / ratio)}" alt="${esc(alt)}" style="background-color:${photo.tone}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
}
/** Photographs so dark that the page would swallow them. Each take sets these on something pale. */
export const isNight = photo => {
  const value = Number.parseInt(photo.tone.slice(1), 16);
  return 0.2126 * (value >> 16) + 0.7152 * ((value >> 8) & 255) + 0.0722 * (value & 255) < 46;
};
export const by = photo => `<a class="credit" href="${photo.credit}" rel="noopener">${esc(photo.by)}</a>`;

/** What is new here, in one sentence. A test holds it against told(). */
export const PRIVATE = "Your budget and your reasons stay on your own device, and the assistant is told only which houses match.";

/** The facts every house opens with. Its price and its land already stand under its name. */
export function keyFacts(house) {
  const size = measure(house);
  return [
    ["Bedrooms", size.bedrooms], ["Bathrooms", size.bathrooms], ["Floor area", area(house)],
    ["Built", house.built === 1590 ? "About 1590" : house.built], ["Tenure", house.tenure],
  ];
}
export const dl = (rows, cls = "") => `<dl class="pairs ${cls}">${rows.map(([label, value]) => `<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`).join("")}</dl>`;

/** The house's past, with the month it was checked. It is printed once, beside a photograph. */
export const past = house => `<p class="history">${esc(house.history)} <small>House history, ${month(house.facts.map(item => item.date).sort().at(-1))}</small></p>`;
/** Open on a wide window. app.js closes it on a phone, and without a script it stays open. */
const fold = (title, note, inside) => `<details class="fold" data-fold open><summary>${title}<small>${note}</small></summary>${inside}</details>`;
export const factFold = house => fold("Line by line", `${house.facts.length} facts, each with its source and month`, house.facts.length > 10 ? `<div class="two-tables">${factTable(house, 0, 2)}${factTable(house, 1, 2)}</div>` : factTable(house));

/** Every fact with where it came from and when. */
export const factTable = (house, part = 0, of = 1) => `<table class="facts"><caption class="sr">Facts from the record of ${esc(house.name)}${of > 1 ? `, part ${part + 1} of ${of}` : ""}</caption><thead><tr><th scope="col">Fact</th><th scope="col">What the record says</th><th scope="col">Source</th></tr></thead><tbody>${
  house.facts.slice(Math.ceil((house.facts.length * part) / of), Math.ceil((house.facts.length * (part + 1)) / of)).map(item => `<tr><th scope="row">${esc(item.label)}</th><td>${esc(item.value)}</td><td class="source">${esc(item.source)}${item.date ? `, ${month(item.date)}` : ""}</td></tr>`).join("")}</tbody></table>`;

/** The first drawback of a house, as one sentence. */
export const against = house => house.worth[0].text.match(/^.+?[.!?](?=\s|$)/)[0];

/** A year of the house's bills, their sum, and the repairs nobody has paid for yet. */
export function keeping(house) {
  const { total, lines, comesIn, notCounted, due } = yearly(house);
  const row = line => `<tr><th scope="row">${esc(line.label[0].toUpperCase() + line.label.slice(1))}</th><td class="sum">${line.amount}</td><td class="source">${esc(line.source)}, ${month(line.date)}</td></tr>`;
  return `<div class="keeping"><div class="keeping-side"><h3>To keep it for a year</h3><p class="keeping-sum">${total}</p><p class="keeping-note">The total of every bill on file.${comesIn ? ` ${esc(comesIn.label[0].toUpperCase() + comesIn.label.slice(1))} brings in ${comesIn.amount}.` : ""}</p>${notCounted ? `<p class="keeping-note"><b>Not counted.</b> ${esc(notCounted)}</p>` : ""}<p class="keeping-note"><b>Repairs due.</b> ${esc(due.join(" "))} <small>Agency file, November 2026</small></p></div>
${fold("Bill by bill", `${lines.length} bills, each with its source and month`, `<table class="facts"><caption class="sr">Yearly bills at ${esc(house.name)}</caption><thead class="sr"><tr><th scope="col">Bill</th><th scope="col">Amount</th><th scope="col">Source</th></tr></thead><tbody>${lines.map(row).join("")}</tbody></table>`)}</div>`;
}

/** What a solicitor or a land agent asks on the first call, including what nobody knows yet. */
export const papers = house => `<details class="papers-fold"><summary>${house.office === "west" ? "For your lawyer" : "For your solicitor"}<small>${esc(house.papers.map((item, i) => i ? item.label[0].toLowerCase() + item.label.slice(1) : item.label).join(", "))}</small></summary><table class="facts papers"><caption class="sr">${house.office === "west" ? "For your lawyer" : "For your solicitor"}</caption><thead class="sr"><tr><th scope="col">Question</th><th scope="col">What we have</th><th scope="col">Source</th></tr></thead><tbody>${
  house.papers.map(item => `<tr><th scope="row">${esc(item.label)}</th><td>${esc(item.value)}</td><td class="source">${esc(item.source)}, ${month(item.date)}</td></tr>`).join("")}</tbody></table></details>${secondOpinion(house.id)}`;

/** A way out to the buyer's adviser. It stays hidden unless this copy of the site has one. */
export const secondOpinion = (id = "") => `<p class="second" data-second="${id}" hidden>${id ? "Would you like this read from the buyer’s side? " : "Second Reading is a separate site, made by the same people to show how this would work. It reads our records for buyers and lists what they leave out. "}<a href="/agents/">${id ? "See what the record leaves out" : "See it question these houses"}</a></p>`;

export const worth = house => `<ul class="worth">${house.worth.map(item => `<li><p>${esc(item.text)}</p><p class="source">${esc(item.source)}, ${month(item.date)}</p></li>`).join("")}</ul>`;

/** The timber model with its floors, the rooms list and the plans, all from one record. */
export function rooms(house, base) {
  const levels = house.plan.levels;
  const first = levels.findIndex(level => level.name.startsWith("Ground")) < 0 ? 0 : levels.findIndex(level => level.name.startsWith("Ground"));
  const imperial = isWest(house);
  const wide = planWidth(bounds(roomsOf(house))[2] - bounds(roomsOf(house))[0], imperial);
  // One floor is shown at a time, its plan above its rooms. Without a script, and in print, every floor is there.
  const floor = i => `data-floor="${i}"${i === first ? "" : ' class="shut"'}`;
  const plans = `<div class="plans${wide > 330 ? " long" : ""}" style="--wide:${wide}px">${levels.map((level, i) => `<figure class="plan-figure${i === first ? "" : " shut"}" data-floor="${i}">${planSvg(house, level, { imperial, interactive: true, frame: bounds(roomsOf(house)) })}<figcaption>${esc(level.name)}<span class="slide-hint">. Slide the plan to see the rest.</span></figcaption></figure>`).join("")}</div>`;
  return `<div class="rooms${wide > 560 ? "" : " upright"}" data-rooms="${house.id}" data-first="${first}">
  <div class="pair">
  <div class="stage">
    <div class="model" data-model="${house.id}"><img src="/stills/${house.id}.webp" width="1400" height="850" loading="lazy" decoding="async" alt="Timber model of ${esc(house.name)} and its land, lit at dusk."></div>
    <div class="room-card" data-room-card aria-live="polite" hidden></div>
    <div class="floors" role="group" aria-label="Choose a floor">
      <button type="button" data-level="" aria-pressed="true">Whole house</button>${levels.map((level, i) => `<button type="button" data-level="${i}" aria-pressed="false">${esc(level.name)}</button>`).join("")}
    </div>
    <div class="stage-bar" data-model-bar hidden>
      <label class="hour"><span>Day</span><input type="range" min="0" max="2" step="0.05" value="1" data-hour aria-label="Light on the model" aria-valuetext="Dusk"><span>Night</span></label>
      <div class="turns" role="group" aria-label="Move the model">
        <button type="button" data-turn="-1" aria-label="Turn left"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 6l-6 6 6 6"/></svg></button><button type="button" data-turn="1" aria-label="Turn right"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 6l6 6-6 6"/></svg></button><button type="button" data-zoom="-1" aria-label="Move closer"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12M12 6v12"/></svg></button><button type="button" data-zoom="1" aria-label="Move back"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12"/></svg></button>
      </div>
    </div>
    <p class="stage-hint" data-model-hint>Drag to turn it. Open a floor, then choose a room.</p>
  </div>
  ${wide > 560 ? "" : plans}
  <div class="room-list">${levels.map((level, i) => `<section ${floor(i)}><h3>${esc(level.name)}</h3><ul>${level.rooms.filter(room => !["stair", "void"].includes(room.kind)).map(room => `<li><button type="button" data-room="${room.id}"><span class="room-name">${esc(room.name)}</span><span class="room-size">${roomSize(room, imperial)}</span></button>${room.note ? `<p>${esc(room.note)}</p>` : ""}</li>`).join("")}</ul></section>`).join("")}</div>
  </div>
${wide > 560 ? plans : ""}
</div>`;
}

export const askList = (house, words = "") => `<ul class="ask-list">${house.questions.map(question => `<li><button type="button" data-ask="About ${esc(house.name)}: ${esc(question)}">${esc(question)}</button></li>`).join("")}</ul>${words}`;

/** The viewing form. It works through the same rules as the assistant's request. */
export const viewingForm = (house, houses) => `<form class="viewing form" data-viewing novalidate>
  ${house ? `<input type="hidden" name="houseId" value="${house.id}">` : `<label>House<select name="houseId" required><option value="">Choose a house</option>${houses.map(item => `<option value="${item.id}">${esc(item.name)}</option>`).join("")}</select></label>`}
  <div class="row"><label>Day<input type="date" name="date" required></label>
  <fieldset><legend>Time</legend><label class="tick"><input type="radio" name="slot" value="morning" checked> Morning</label><label class="tick"><input type="radio" name="slot" value="afternoon"> Afternoon</label></fieldset></div>
  <div class="row"><label>Your name<input name="name" autocomplete="name" maxlength="80" required></label><label>Email<input type="email" name="email" autocomplete="email" maxlength="120" required></label></div>
  <label>Something to ask on the day <span class="optional">(optional)</span><textarea name="question" rows="3" maxlength="400"></textarea></label>
  <button class="act" type="submit">Review the request</button>
  <p class="form-note">You check it once more before anything is recorded. ${VIEWING_NOTE}</p>
  <p class="form-status" role="status"></p>
</form>`;

const ticks = (name, options) => `<div class="ticks">${Object.entries(options).map(([key, label]) => `<label class="tick"><input type="checkbox" name="${name}" value="${key}"> ${esc(label)}</label>`).join("")}</div>`;
/** The Private Brief. No name on this form is ever sent: page code reads it in place. */
export const briefForm = () => `<form class="brief form" data-brief autocomplete="off">
  <fieldset class="money"><legend>The most you would pay</legend><div class="row"><label><span class="sr">Amount</span><input name="ceiling" inputmode="numeric" placeholder="6,000,000"></label><label class="tick"><input type="radio" name="currency" value="GBP" checked> Pounds</label><label class="tick"><input type="radio" name="currency" value="USD"> Dollars</label></div></fieldset>
  <fieldset><legend>Where</legend>${ticks("places", PLACES)}</fieldset>
  <label class="short">Fewest bedrooms<input name="bedrooms" type="number" min="0" max="12" inputmode="numeric"></label>
  <fieldset><legend>What you would like</legend>${ticks("wants", Object.fromEntries(Object.entries(WANTS).filter(([key]) => key !== "stepFree")))}</fieldset>
  <fieldset><legend>What would rule a house out</legend>${ticks("wants", { stepFree: "No level access" })}${ticks("avoid", AVOID)}</fieldset>
  <p class="notes-only">The two boxes below are for your own notes. They do not change the matches. If you connect your own AI, the page asks before it sends any of this. Without one, nothing is sent.</p>
  <label>Why you are moving<textarea name="reasons" rows="4" maxlength="1200" placeholder="Write it as you would say it to someone you trust. It is for you. Nobody else reads it."></textarea></label>
  <label>Anything else<textarea name="other" rows="2" maxlength="1200"></textarea></label>
  <label class="tick keep-brief"><input type="checkbox" name="remember"> Keep this on this device after I close the tab</label>
  <p class="form-buttons"><button type="button" class="plain" data-brief-clear>Wipe the brief</button></p>
  <p class="form-status" role="status"></p>
</form>`;

/** Four notes from the house diary. early.js marks the season, and CSS brings that one forward. */
export const year = house => `<ul class="year">${Object.entries(house.seasons ?? {}).map(([season, note]) => `<li data-when="${season}"><h3>${season[0].toUpperCase()}${season.slice(1)}</h3><p>${esc(note.text)} <small>${month(note.date)}</small></p></li>`).join("")}</ul>`;
/** One diary note on the home page. The page changes it every day. */
export const today = (house, href) => `<p class="today" data-today><a href="${href}"><span>${esc(house.seasons.winter.text)}</span> <small>From the diary at ${esc(house.name)}, winter</small></a></p>`;

/** Both sides of a private brief, live, with an example already written in. */
export function sides({ houses, take, title, words, base }) {
  const example = EXAMPLES[take];
  const side = toldSide(example, houses);
  const tick = (name, key, label) => `<label class="tick"><input type="checkbox" name="${name}" value="${key}"${example[name].includes(key) ? " checked" : ""}> ${esc(label)}</label>`;
  return `<section class="sides" data-sides="${take}" aria-labelledby="sides-title">
  <header><h2 id="sides-title">${title}</h2><p>${words}</p></header>
  <form class="side side-yours form" autocomplete="off">
    <h3>Your side. It stays on this device.</h3>
    <label class="figure">The most you would pay, in ${example.currency === "USD" ? "dollars" : "pounds"}<input name="ceiling" inputmode="numeric" maxlength="13" value="${money({ amount: example.ceiling, currency: example.currency })}"></label>
    <label>Why you are looking <small>For your own notes. It does not change the matches.</small><textarea name="reasons" rows="3" maxlength="400">${esc(example.reasons)}</textarea></label>
    <fieldset><legend>What decides it</legend><div class="ticks">${tick("wants", "stepFree", "Level access")}${tick("wants", "quiet", "Quiet")}${take === "west" ? tick("avoid", "winterRoad", "No road that closes in winter") + tick("avoid", "predators", "No wolves or bears") : tick("avoid", "attached", "No shared walls") + tick("avoid", "listed", "Not listed")}</div></fieldset>
    <p class="side-note" data-sides-note>This is an example. Write over it.</p>
  </form>
  <div class="side side-theirs">
    <h3>All that the assistant is told</h3>
    <div data-sides-told aria-live="polite">${side.html}</div>
    <p class="side-acts"><button type="button" class="act" data-ask="What is my budget?">Try it: ask what your budget is</button> <a href="${base}brief/" data-sides-on>Write the whole brief</a></p>
  </div>
</section>`;
}

/** The door other sites' assistants use, opened from this page so that anyone can watch it. */
const KNOCKS = [
  ["search_houses", { office: "west", maxPrice: 9000000, currency: "USD" }, "Which western houses cost under nine million dollars?"],
  ["read_house", { houseId: "lantern-house" }, "Read me the record of Lantern House."],
  ["compare_houses", { firstId: "hard-winter", secondId: "old-place" }, "Set Hard Winter Ranch beside The Old Place."],
  ["match_brief", {}, "What is in this visitor’s private brief?"],
  ["request_viewing", { houseId: "snowline" }, "Book a viewing in this visitor’s name."],
];
export const knocking = () => `<div class="knock" data-knock>
  <ul class="ask-list">${KNOCKS.map(([name, args, words]) => `<li><button type="button" data-action="${name}" data-args="${esc(JSON.stringify(args))}">${words}</button></li>`).join("")}</ul>
  <div class="knock-answer" aria-live="polite"><p class="knock-call" data-knock-call>Choose one. The call goes through the same bridge that another site would load.</p><pre data-knock-reply tabindex="0" hidden></pre></div>
</div>`;

export const options = (houses, chosen, { places = true } = {}) => ["london", "west"].map(office => `<optgroup label="${OFFICES[office]}">${houses.filter(house => house.office === office).map(house => `<option value="${house.id}"${house.id === chosen ? " selected" : ""}>${esc(house.name)}${places ? `, ${esc(house.place)}` : ""}</option>`).join("")}</optgroup>`).join("");
export { dayInWords, OFFICES };

