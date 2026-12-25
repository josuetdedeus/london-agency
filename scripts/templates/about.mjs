// About this site: the plain account of what is made up, what is real, and where it came from.
import { film, FILMS, headline } from "./parts.mjs";
import { by, esc, knocking, secondOpinion } from "./record.mjs";

export function about({ site, photos }) {
  const fold = (title, inside, id = "") => `<details class="fold"${id && ` id="${id}"`}><summary>${title}</summary><div class="fold-in">${inside}</div></details>`;
  return `<article class="about">
<header class="plain-head">${headline(["About", "this site"], "h1")}</header>
<div class="about-words">
<p class="about-lead">${site.name} is a demonstration. The agency, the houses, the prices and the records are made up. Nothing here is for sale.</p>
<p>The photographs and films are real, and they show other homes and other places. They carry one light colour grade and are otherwise as their makers left them.</p>
<p>What you write in <a href="/find/">Find your house</a> stays in this browser. An enquiry is recorded on your own page and sent to nobody. If you add a key for your own AI model, the page warns you before anything private is sent to it.</p>
<p>It is an entry for the Open Agentic Web Challenge. The assistant runs on the official Agentic Web runtime, unchanged.</p>
</div>
<div class="folds">
${fold("What stays on this device", `<div data-told aria-live="polite"></div><h3>What has left this page</h3><div data-ledger aria-live="polite"></div><p class="small">Without a key, Ask reads the records here and sends nothing. With your own key, what you type goes to the AI provider you chose, with the public records it reads.</p>`, "device")}
${fold("The records", `<p>Every fact on a house page gives a source and a month. Those are made up with the houses. The plans and the timber models are drawn from the same measurements.</p>`)}
${fold("For other assistants", `<p>Another site’s assistant may search these houses, read one record or compare two. It is refused anything private, and it cannot book. Try it.</p>${knocking()}<p class="small">It finds the door through <a href="/agent-manifest.json">the manifest</a> and <a href="/agent-mcp.json">the list of actions</a>.</p>`, "assistants")}
${fold("Second Reading", `<p>A second small site, by the same people, that reads our records for buyers and lists what they leave out.</p>${secondOpinion()}`, "second")}
${fold("For other agencies", `<p>The project includes a kit. It turns a spreadsheet of houses into a small site with the same kind of assistant.</p>`)}
${fold("The name", `<p>A drove is a herd on the move, and a drove road is the way it was walked. Both sides of this site had them.</p><p>In the eighteenth and early nineteenth centuries drovers walked cattle from Wales to be sold in England, London included. <a href="https://www.cambridge.org/core/services/aop-cambridge-core/content/view/S0080440100014869" rel="noopener">Transactions of the Royal Historical Society</a></p><p>In 1866 Nelson Story drove Texas longhorns north to Montana, along the Bozeman Trail. <a href="https://mhs.mt.gov/education/Textbook/Chapter8/chapter8.pdf" rel="noopener">Montana Historical Society</a></p>`)}
${fold("Photographers", `<ul class="credits">${photos.map(photo => `<li>${by(photo)} <span>${esc(photo.alt)}</span></li>`).join("")}</ul><p class="small">All from Unsplash, under its free licence.</p>`)}
${fold("Filmmakers", `<ul class="credits">${Object.values(FILMS).map(item => `<li><a class="credit" href="${item.page}" rel="noopener">${esc(item.by)}</a> <span>${esc(item.shows)}</span></li>`).join("")}</ul><p class="small">All from Pexels, under its free licence.</p>`)}
</div>
</article>`;
}

export const missing = () => `<section class="opening missing melt" data-under="dark">${film([["antelope", 1, 0]], { eager: true })}<div class="opening-words said">${headline(["No page", "at this address"], "h1")}<a class="button solid" href="/houses/"><span>See the houses</span></a></div></section>`;
