// About this site: the plain account of what is made up, what is real, and where it came from.
import { film, FILMS, headline } from "./parts.mjs";
import { by, esc, knocking, secondOpinion } from "./record.mjs";

export function about({ site, photos }) {
  const fold = (title, inside, id = "") => `<details class="fold"${id && ` id="${id}"`}><summary>${title}</summary><div class="fold-in">${inside}</div></details>`;
  return `<article class="about">
<header class="plain-head">${headline(["About", "this site"], "h1")}</header>
<div class="about-words">
<p class="about-lead">${site.name} is a demonstration. The agency, the houses, the prices and the records are made up. Nothing here is for sale.</p>
<p>The photographs and films are real, and they show other homes and other places. The photographs carry one light colour grade. The films are as their makers left them.</p>
<p>What you write in <a href="/find/">Find your house</a> stays in this browser. An enquiry is recorded on your own page and sent to nobody. If you add a key for your own AI model, the page warns you before anything private is sent to it.</p>
<p>It is an entry for the Open Agentic Web Challenge. The assistant runs on the official Agentic Web runtime, unchanged.</p>
</div>
<section class="about-why" aria-labelledby="why">${headline(["Why London", "and the West"]).replace('class="headline', 'id="why" class="headline')}
<ol class="why"><li><b>1871</b><p>On 29 June the Hampstead Heath Act saved the Heath from building, and kept it open for good.</p><p class="source"><a href="https://gardenmuseum.org.uk/?p=225212" rel="noopener">Garden Museum</a>, <a href="https://www.oss.org.uk/?p=32052" rel="noopener">Open Spaces Society</a></p></li>
<li><b>1872</b><p>On 1 March Yellowstone became the first national park. It lies in what are now Wyoming and Montana, and a little of Idaho.</p><p class="source"><a href="https://www.archives.gov/milestone-documents/act-establishing-yellowstone-national-park" rel="noopener">US National Archives</a>, <a href="https://home.nps.gov/articles/000/president-grant-and-the-yellowstone-national-park-protection-act.htm" rel="noopener">National Park Service</a></p></li></ol>
<p class="why-end">Eight months apart, an old city and a new country made the same choice: to keep the wild land wild. ${site.name} looks for homes beside that kind of land.</p></section>
<div class="folds">
${fold("What stays on this device", `<div data-told aria-live="polite"></div><h3>What has left this page</h3><div data-ledger aria-live="polite"></div><p class="small">Without a key, Ask reads the records here and sends nothing. With your own key, what you type goes to the AI provider you chose, with the public records it reads.</p>`, "device")}
${fold("The records", `<p>Every fact on a house page gives a source and a month. Those are made up with the houses. The plans and the timber models are drawn from the same measurements.</p>`)}
${fold("For other assistants", `<p>Another site’s assistant may search these houses, read one record or compare two. It is refused anything private, and it cannot book. Try it.</p>${knocking()}<p class="small">It finds the door through <a href="/agent-manifest.json">the manifest</a> and <a href="/agent-mcp.json">the list of actions</a>.</p>`, "assistants")}
${fold("Second Reading", `<p>A second small site, by the same people, that reads our records for buyers and lists what they leave out.</p>${secondOpinion()}`, "second")}
${fold("For other agencies", `<p>The project includes a kit. It turns a spreadsheet of houses into a small site with the same kind of assistant.</p>`)}
${fold("The name", `<p>A drove is an old word for animals walked along a road together.</p>`)}
${fold("Photographers", `<ul class="credits">${photos.map(photo => `<li>${by(photo)} <span>${esc(photo.alt)}</span></li>`).join("")}</ul><p class="small">All from Unsplash, under its free licence.</p>`)}
${fold("Filmmakers", `<ul class="credits">${Object.values(FILMS).map(item => `<li><a class="credit" href="https://www.pexels.com/video/${item.id}/" rel="noopener">${esc(item.by)}</a> <span>${esc(item.shows)}</span></li>`).join("")}</ul><p class="small">All from Pexels, under its free licence.</p>`)}
</div>
</article>`;
}

export const missing = () => `<section class="opening missing melt" data-under="dark" data-clear>${film([["horse", 1, 0]], { eager: true })}<div class="opening-words said">${headline(["No page", "at this address"], "h1")}<a class="button solid" href="/houses/"><span>See the houses</span></a></div></section>`;
