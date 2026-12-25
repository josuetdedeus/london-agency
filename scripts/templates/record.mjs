// A house's record as HTML: facts, bills, drawbacks, plans and photographs, all from data/.
import { money, yearly } from "../../site/js/agency.js";
import { bounds, measure, planSvg, planWidth, roomSize, roomsOf } from "../../site/js/plan.js";

export { measure, money };
export const PHOTO_NOTE = "Demonstration house, not for sale. Photographs show other real homes.";

export const esc = text => String(text).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const isWest = house => house.office === "west";
export const area = house => {
  const size = measure(house);
  return isWest(house) ? `${size.squareFeet.toLocaleString("en-US")} sq ft` : `${size.squareMetres} sq m`;
};
export const month = date => {
  const [year, m] = date.split("-");
  return `${["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][Number(m) - 1]} ${year}`;
};

// A photograph with its own "rect" is always that one part of the picture, at every width.
// "keep" names the side to crop towards and the shape of the part worth keeping, and "fit" where to look in it.
const at = (photo, w, ratio) => photo.rect ? `${photo.url}?auto=format&amp;rect=${photo.rect}&amp;w=${w}&amp;q=75` : `${photo.url}?auto=format&amp;fit=crop&amp;w=${w}&amp;h=${Math.round(w / ratio)}${photo.keep ? `&amp;crop=${photo.keep.crop}` : ""}&amp;q=75`;
const kept = ({ keep }, ratio) => !keep ? ratio : ["left", "right"].includes(keep.crop) ? Math.min(ratio, keep.ratio) : Math.max(ratio, keep.ratio);
/**
 * A photograph from the library's own address, cropped only by its size.
 * :param ratio: Width over height of the space it fills. sizes: as in HTML.
 */
export function img(photo, { ratio = photo.ratio, sizes = "100vw", eager = false, widths = [640, 960, 1280, 1680, 2200], cls = "", alt = photo.alt } = {}) {
  if (photo.rect) ratio = photo.ratio;
  // The part that is kept is not the shape of its frame, so a larger file fills it.
  if (photo.keep) [ratio, sizes] = [kept(photo, ratio), photo.keep.ratio > 1.5 ? "(max-width: 860px) 240vw, 110vw" : sizes];
  const set = widths.map(w => `${at(photo, w, ratio)} ${w}w`).join(", ");
  const mid = widths[Math.min(2, widths.length - 1)];
  return `<img${cls && ` class="${cls}"`} src="${at(photo, mid, ratio)}" srcset="${set}" sizes="${sizes}" width="${mid}" height="${Math.round(mid / ratio)}" alt="${esc(alt)}" style="background-color:${photo.tone}${photo.fit ? `;object-position:${photo.fit}` : ""}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
}
export const by = photo => `<a class="credit" href="${photo.credit}" rel="noopener">${esc(photo.by)}</a>`;

/** The facts every house opens with. Its price and its land already stand under its name. */
export function keyFacts(house) {
  const size = measure(house);
  return [
    ["Bedrooms", size.bedrooms], ["Bathrooms", size.bathrooms], ["Floor area", area(house)],
    ["Built", house.built === 1590 ? "About 1590" : house.built], ["Tenure", house.tenure],
  ];
}
export const dl = (rows, cls = "") => `<dl class="pairs ${cls}">${rows.map(([label, value]) => `<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`).join("")}</dl>`;

/** Every fact with where it came from and when. */
export const factTable = house => `<table class="facts"><caption class="sr">Facts from the record of ${esc(house.name)}</caption><thead class="sr"><tr><th scope="col">Fact</th><th scope="col">What the record says</th><th scope="col">Source</th></tr></thead><tbody>${
  house.facts.map(item => `<tr><th scope="row">${esc(item.label)}</th><td>${esc(item.value)}</td><td class="source">${esc(item.source)}${item.date ? `, ${month(item.date)}` : ""}</td></tr>`).join("")}</tbody></table>`;

/** A year of the house's bills, their sum, and the repairs nobody has paid for yet. */
export function keeping(house) {
  const { total, lines, comesIn, notCounted, due } = yearly(house);
  const row = line => `<tr><th scope="row">${esc(line.label[0].toUpperCase() + line.label.slice(1))}</th><td class="sum">${line.amount}</td><td class="source">${esc(line.source)}, ${month(line.date)}</td></tr>`;
  return `<div class="keeping"><div class="keeping-side"><p class="keeping-sum">${total}</p><p class="keeping-note">A year. The total of every bill on file.${comesIn ? ` ${esc(comesIn.label[0].toUpperCase() + comesIn.label.slice(1))} brings in ${comesIn.amount}.` : ""}</p>${notCounted ? `<p class="keeping-note"><b>Not counted.</b> ${esc(notCounted)}</p>` : ""}<p class="keeping-note"><b>Repairs due.</b> ${esc(due.join(" "))} <small>Agency file, November 2026</small></p></div>
<table class="facts"><caption class="sr">Yearly bills at ${esc(house.name)}</caption><thead class="sr"><tr><th scope="col">Bill</th><th scope="col">Amount</th><th scope="col">Source</th></tr></thead><tbody>${lines.map(row).join("")}</tbody></table></div>`;
}

/** What a solicitor or a land agent asks on the first call, including what nobody knows yet. */
export const papers = house => `<h3>${isWest(house) ? "For your lawyer" : "For your solicitor"}</h3><table class="facts papers"><caption class="sr">${isWest(house) ? "For your lawyer" : "For your solicitor"}</caption><thead class="sr"><tr><th scope="col">Question</th><th scope="col">What we have</th><th scope="col">Source</th></tr></thead><tbody>${
  house.papers.map(item => `<tr><th scope="row">${esc(item.label)}</th><td>${esc(item.value)}</td><td class="source">${esc(item.source)}, ${month(item.date)}</td></tr>`).join("")}</tbody></table>`;

/** A way out to the buyer's adviser. It stays hidden unless this copy of the site has one. */
export const secondOpinion = (id = "") => `<p class="second" data-second="${id}" hidden><a href="/about/#second">${id ? "Read this from the buyer’s side" : "Open Second Reading"}</a></p>`;

export const worth = house => `<ul class="worth">${house.worth.map(item => `<li><p>${esc(item.text)}</p><p class="source">${esc(item.source)}, ${month(item.date)}</p></li>`).join("")}</ul>`;

/** The timber model with its floors, the rooms list and the plans, all from one record. */
export function rooms(house) {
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
  <div class="beside">${wide > 560 ? "" : plans}
  <div class="room-list">${levels.map((level, i) => `<section ${floor(i)}><h3>${esc(level.name)}</h3><ul>${level.rooms.filter(room => !["stair", "void"].includes(room.kind)).map(room => `<li><button type="button" data-room="${room.id}"><span class="room-name">${esc(room.name)}</span><span class="room-size">${roomSize(room, imperial)}</span></button>${room.note ? `<p>${esc(room.note)}</p>` : ""}</li>`).join("")}</ul></section>`).join("")}</div></div>
  </div>
${wide > 560 ? plans : ""}
</div>`;
}

/** Four notes from the house diary. */
export const year = house => `<ul class="year">${Object.entries(house.seasons ?? {}).map(([season, note]) => `<li data-when="${season}"><h3>${season[0].toUpperCase()}${season.slice(1)}</h3><p>${esc(note.text)} <small>${month(note.date)}</small></p></li>`).join("")}</ul>`;
/** The door other sites' assistants use, opened from this page so that anyone can watch it. */
const KNOCKS = [
  ["search_houses", { office: "west", maxPrice: 9000000, currency: "USD" }, "Which western houses cost under nine million dollars?"],
  ["read_house", { houseId: "lantern-house" }, "Read me the record of Lantern House."],
  ["compare_houses", { firstId: "hard-winter", secondId: "old-place" }, "Set Hard Winter Ranch beside The Old Place."],
  ["match_brief", {}, "What did this visitor write in Find your house?"],
  ["request_viewing", { houseId: "snowline" }, "Book a viewing in this visitor’s name."],
];
export const knocking = () => `<div class="knock" data-knock>
  <ul class="ask-list">${KNOCKS.map(([name, args, words]) => `<li><button type="button" data-action="${name}" data-args="${esc(JSON.stringify(args))}">${words}</button></li>`).join("")}</ul>
  <div class="knock-answer" aria-live="polite"><p class="knock-call" data-knock-call></p><pre data-knock-reply tabindex="0" hidden></pre></div>
</div>`;

