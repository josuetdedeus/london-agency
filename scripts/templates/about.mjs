// About this site: the plain account of what is made up, what is real, and where it came from.
import { film, FILMS, headline } from "./parts.mjs";
import { by, esc } from "./shared.mjs";

export function about({ site, photos }) {
  const fold = (title, inside) => `<details class="fold"><summary>${title}</summary><div class="fold-in">${inside}</div></details>`;
  return `<article class="about">
<header class="plain-head">${headline(["About", "this site"], "h1")}</header>
<div class="about-words">
<p class="about-lead">${site.name} is a demonstration. The agency, the houses, the prices and the records are made up. Nothing here is for sale.</p>
<p>The photographs and films are real, and they show other homes and other places. They carry one light colour grade and are otherwise as their makers left them.</p>
<p>What you write in <a href="/find/">Find your house</a> stays in this browser. An enquiry is recorded on your own page and sent to nobody. If you add a key for your own AI model, the page warns you before anything private is sent to it.</p>
<p>It is an entry for the Open Agentic Web Challenge. The assistant runs on the official Agentic Web runtime, unchanged.</p>
</div>
<div class="folds">
${fold("Photographers", `<ul class="credits">${photos.map(photo => `<li>${by(photo)} <span>${esc(photo.alt)}</span></li>`).join("")}</ul><p class="small">All from Unsplash, under its free licence.</p>`)}
${fold("Filmmakers", `<ul class="credits">${Object.values(FILMS).map(item => `<li><a class="credit" href="${item.page}" rel="noopener">${esc(item.by)}</a> <span>${esc(item.shows)}</span></li>`).join("")}</ul><p class="small">All from Pexels, under its free licence.</p>`)}
</div>
</article>`;
}

export const missing = () => `<section class="opening missing melt" data-under="dark">${film([["antelope", 1, 0]], { eager: true })}<div class="opening-words said">${headline(["Nothing", "out here"], "h1")}<a class="button solid" href="/houses/"><span>See the houses</span></a></div></section>`;
