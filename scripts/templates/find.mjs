// Find your house: the private brief as one calm panel. Page code reads it in place, and the
// form is never sent. The names of its fields are the ones site/js/brief.js reads.
import { arrow, film, headline } from "./parts.mjs";
import { esc } from "./record.mjs";
import { PLACES } from "../../site/js/brief.js";

const MATTER = [
  ["wants", "garden", "A garden"], ["wants", "land", "Land"], ["wants", "water", "Water"], ["wants", "quiet", "Quiet"], ["wants", "stock", "Livestock"],
  ["wants", "study", "A room to work in"], ["wants", "stepFree", "Level access"], ["wants", "old", "An old house"], ["wants", "modern", "A modern house"],
  ["avoid", "winterRoad", "Open road all winter"], ["avoid", "needsWork", "No work to do"], ["avoid", "attached", "No shared walls"],
];
const chips = (list, attributes = "") => `<div class="chips"${attributes}>${list.map(([name, value, words]) => `<label class="chip"><input type="checkbox" name="${name}" value="${value}"><span>${esc(words)}</span></label>`).join("")}</div>`;

/** What else a visitor may want to say. All of it stays here, and the page says so once. */
const further = `<details class="fold"><summary>More</summary><div class="fold-in">
<label class="field">Fewest bedrooms<input name="bedrooms" type="number" min="0" max="12" inputmode="numeric"></label>
${chips([["avoid", "listed", "Not a listed building"], ["avoid", "remote", "Not remote"], ["avoid", "predators", "No wolves or bears"]])}
<label class="field">Notes for yourself<textarea name="reasons" rows="3" maxlength="1200"></textarea></label>
<label class="chip"><input type="checkbox" name="remember"><span>Keep my answers after I close the tab</span></label></div></details>`;

export const findForm = ({ title = "h1", more = false } = {}) => `<form class="find-form" data-under="dark" data-find autocomplete="off">
${headline(["Find", "your house"], title).replace('class="headline', 'id="find-title" class="headline')}
<fieldset><legend>What can you spend?</legend><div class="spend"><input name="ceiling" inputmode="numeric" maxlength="16" aria-label="The most you can spend" placeholder="6,000,000"><label class="chip"><input type="radio" name="currency" value="GBP" checked><span>£</span></label><label class="chip"><input type="radio" name="currency" value="USD"><span>$</span></label></div></fieldset>
<fieldset><legend>Where?</legend>${chips(Object.entries(PLACES).map(([key, words]) => ["places", key, words.replace("countryside", "country")]))}</fieldset>
<fieldset><legend>Three things that matter</legend>${chips(MATTER, " data-three")}</fieldset>
${more ? "" : further}
<p class="find-end">${more ? `<a class="button solid" href="/find/"><span data-find-count>See your houses</span>${arrow}</a>` : `<a class="button solid" href="#found" data-find-go hidden><span data-find-count role="status"></span>${arrow}</a>`}<button type="button" class="plain" data-find-clear hidden>Clear</button></p>
<p class="small">Your answers stay on this device.</p>
</form>`;

/** The page of its own: the panel stays, and the houses arrive beside it as pictures. */
export const find = () => `<section class="finder" aria-labelledby="find-title"><div class="finder-panel">${findForm()}</div>
<div class="finder-out"><div class="finder-film" data-under="dark" data-find-empty>${film([["rain", 4, 0]], { eager: true })}</div><div id="found" data-find-results></div></div></section>`;
