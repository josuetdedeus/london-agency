// Builds every page from data/ and the templates. The pages are committed, so
// nobody needs this script to run the site. Run it with "npm run pages".
//   node scripts/pages.mjs [--check]
import { copyFileSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { frame, HAND } from "./templates/parts.mjs";
import { home } from "./templates/home.mjs";
import { house as housePage } from "./templates/house.mjs";
import { list } from "./templates/houses.mjs";
import { find } from "./templates/find.mjs";
import { about, missing } from "./templates/about.mjs";
import { DOORS, nameSvg, SHORT, wordmark } from "./templates/brand.mjs";
import { esc, PHOTO_NOTE } from "./templates/record.mjs";
import { checkPlan } from "../site/js/plan.js";

const root = new URL("../", import.meta.url);
const read = path => JSON.parse(readFileSync(new URL(path, root), "utf8"));
const check = process.argv.includes("--check");
const stale = [];
function write(path, text) {
  const url = new URL(`site/${path}`, root);
  let old = null;
  try {
    old = readFileSync(url, "utf8");
  } catch {}
  if (old === text) {
    return;
  }
  stale.push(path);
  if (!check) {
    mkdirSync(new URL(".", url), { recursive: true });
    writeFileSync(url, text);
  }
}

const brand = read("settings.json");
// The name is set in settings.json. These hand-written files print it too, so it is put into each of them here.
const full = `${brand.name} ${brand.descriptor}`;
for (const [path, place] of [
  ["site/agent-manifest.json", /("brand": ")[^"]*/], ["site/homes.hocon", /("site_name": ")[^"]*/], ["adviser/agencies.json", /("id": "homes", "name": ")[^"]*/],
  ["adviser/second_reading.hocon", /(4173\/homes": ")[^"]*/], ["adviser/index.html", /(<b data-agency>)[^<]*/g], ["Start site.bat", /(\ntitle )[^\r\n]*/],
]) {
  const text = readFileSync(new URL(path, root), "utf8");
  if (!text.match(place)) throw new Error(`${path} has lost the place where the name goes.`);
  write(`../${path}`, text.replace(place, `$1${full}`));
}
// Printed apostrophes in the words of a page. Tags, scripts and the exact text the assistant is given stay as they are.
const curled = html => html.split(/(<(?:pre|script|style|textarea)[\s\S]*?<\/(?:pre|script|style|textarea)>|<[^>]+>)/).map((part, i) => i % 2 ? part : part.replace(/([A-Za-z])'(?=[A-Za-z\s.,;:?!)]|$)/g, "$1\u2019")).join("");
const library = read("data/photos.json").photos;
const photo = ([id, room, caption]) => {
  const found = library[id];
  if (!found) {
    throw new Error(`No photograph ${id} in data/photos.json`);
  }
  return { id, room, caption, ...found };
};
const ORDER = [
  "weavers-house", "marsh-rectory", "fallow-court", "long-library", "tide-house", "halter-mews", "lantern-house", "sallow-hall", "pightle-farm", "narrow-house",
  "hard-winter", "dark-timber", "snowline", "small-hours", "old-place", "lame-horse", "cottonwood", "lodgepole", "timber-section", "sage-flat",
];
const files = readdirSync(new URL("data/houses/", root));
const houses = ORDER.map(id => read(`data/houses/${id}.json`)).map(house => ({ ...house, photos: house.photos.map(photo) }));
if (files.length !== houses.length) {
  throw new Error(`data/houses holds ${files.length} files and ORDER lists ${houses.length}.`);
}
for (const house of houses) {
  const faults = checkPlan(house);
  if (faults.length) {
    throw new Error(`${house.id}: ${faults.join("; ")}`);
  }
  if (house.answers.length !== house.questions.length) {
    throw new Error(`${house.id}: every question printed on the page needs its own lines in "answers".`);
  }
}
const pools = Object.fromEntries(Object.entries(library).filter(([, item]) => !item.house).map(([id, item]) => [id, { id, ...item }]));

// The visitor's AI key lives in this page's browser storage, so only this site's own scripts
// may run. connect-src stays open to https because visitors choose their own AI provider.
const CSP = [
  "default-src 'self'", "script-src 'self'", "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob: https://images.unsplash.com https://images.pexels.com", "media-src 'self' https://videos.pexels.com",
  "connect-src 'self' https: http://localhost:* http://127.0.0.1:*", "worker-src 'self' blob:", "frame-src 'self'", "object-src 'none'",
  "base-uri 'self'", "form-action 'self'", "require-trusted-types-for 'script'", "trusted-types agentify-website",
].join("; ");

/** A whole page: its head, the frame round it and the assistant's panel. */
function sheet({ path, title, description, main, status, image }) {
  const { before, after } = frame({ site: brand, houses, path });
  return `<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${CSP}">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="theme-color" content="#f6f1e9">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${brand.url ?? ""}/share/${image ?? "home"}.jpg">
<meta property="og:type" content="website">
<meta name="twitter:card" content="summary_large_image">
${status ? '<meta name="robots" content="noindex">\n' : ""}<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://images.pexels.com">
<link rel="preconnect" href="https://images.unsplash.com">
<link rel="preload" href="/fonts/drove-display.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/drove-text.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/css/site.css">
<script src="/js/early.js"></script>
<script type="module" src="/js/main.js"></script>
</head>
<body>
<a class="skip" href="#main">Skip to the page</a>
${before}
<main id="main" tabindex="-1">
${main}
</main>
${after}
<aside class="office" id="office" aria-labelledby="office-title" hidden>
  <div class="office-top"><h2 id="office-title">Ask</h2><button type="button" class="plain" data-close-office>Close</button></div>
  <p class="office-note" data-office-note>Reading the records.</p>
  <div class="office-warn" data-office-warn role="alertdialog" aria-labelledby="warn-title" aria-describedby="warn-text" hidden></div>
  <div id="agent-app"><div data-ns-slot="header"></div><div data-ns-slot="chat"></div><div data-ns-slot="agents"></div>
  <details class="office-key"><summary>Use your own AI model</summary><p>Optional. If you add a key, what you type here goes to the provider you choose. The key stays in this browser.</p><div data-ns-slot="settings"></div></details></div>
</aside>
<div class="offline" data-offline role="status" hidden>You are offline. The text still works. The pictures will return when you reconnect.</div>
</body>
</html>
`;
}
if (HAND && !check) copyFileSync(new URL(`data/brand/${HAND}`, root), new URL(`site/brand/${HAND}`, root));
const heavy = wordmark(19, SHORT);
write("brand/name-heavy.svg", `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${heavy.width} 100" preserveAspectRatio="none">${heavy.parts}</svg>\n`);
write("brand/name.svg", `${nameSvg({ weight: 7.5 }).replace("<svg", `<svg xmlns="http://www.w3.org/2000/svg" color="#2c3d2f"`)}\n`);
write("favicon.svg", `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 124"><style>path{fill:#2c3d2f}@media (prefers-color-scheme:dark){path{fill:#f6f1e9}}</style><path transform="translate(0 12)" d="${DOORS}"/></svg>\n`);

const slim = ({ url, rect, by, credit, alt, caption, room, ratio, tone, id, keep, fit, width }) => ({ id, url, rect, keep, fit, width, by, credit, alt, caption, room, ratio, tone });
write("houses.json", `${JSON.stringify({ about: `The demonstration houses of ${brand.name} ${brand.descriptor}. All fictional. Built from data/houses by scripts/pages.mjs.`, photoNote: PHOTO_NOTE, houses: houses.map(house => ({ ...house, photos: house.photos.map(slim) })) })}\n`);

const names = Object.fromEntries(houses.map(house => [house.id, house.name]));
const front = home({ houses, pools });
const photos = Object.values(library).filter(item => item.house || front.includes(item.url)).map(item => ({ ...item, on: names[item.house] }));

const creditFile = `# Photograph credits

Every photograph on this site comes from Unsplash and is used under its free licence (https://unsplash.com/license).
They show other real homes and places. None shows a house described here, because those houses are made up.
They are cropped to fit, and the pages lay one light colour grade over all of them. The site loads them from Unsplash's own servers.
This file is written by scripts/pages.mjs from data/photos.json. The page About this site lists the same pictures.

| Used for | Photographer | What it shows | File |
|---|---|---|---|
${photos.map(photo => `| ${photo.on ?? "Home page"} | [${photo.by}](${photo.credit}) | ${photo.alt} | ${photo.url} |`).join("\n")}
`;
write("../PHOTO_CREDITS.md", creditFile);

write("index.html", curled(sheet({ path: "/", title: `${brand.name} ${brand.descriptor}`, description: "Homes in London, the English country, Montana and Wyoming, near land that was kept wild. A demonstration. The houses are not for sale.", main: front })));
const PAGES = [
  ["houses/", `Houses, ${brand.name}`, "Twenty houses in London, the English country, Montana and Wyoming. A demonstration. Not for sale.", list({ houses })],
  ["find/", `Find your house, ${brand.name}`, "Say what you can spend and what matters. Your answers stay on this device.", find()],
  ["about/", `About this site, ${brand.name}`, `${brand.name} is a demonstration. The houses are made up and not for sale.`, about({ site: brand, photos })],
  ...houses.map(house => [`houses/${house.id}/`, `${house.name}, ${house.place}. ${brand.name}`, `${house.line} ${PHOTO_NOTE}`, housePage({ house, houses }), house.id]),
];
for (const [path, title, description, main, image] of PAGES) write(`${path}index.html`, curled(sheet({ path: `/${path}`, title, description, main, image })));
write("404.html", curled(sheet({ path: "/404", title: `Nothing here, ${brand.name}`, description: "This page does not exist.", main: missing(), status: 404 })));

// Every address the site has ever had still leads somewhere sensible. The host reads this file, and so does "npm start".
const MOVED = [["/brief/", "/find/"], ["/compare/", "/houses/"], ["/day/", "/houses/"], ["/kept/", "/houses/"], ["/left/", "/about/#device"], ["/agents/", "/about/#assistants"], ["/colophon/", "/about/"]];
write("_redirects", `# Written by scripts/pages.mjs.\n${MOVED.flatMap(([from, to]) => [[from, to], [`/west${from}`, to]]).map(([from, to]) => `${from} ${to} 301`).join("\n")}\n/west/* /:splat 301\n`);

if (check && stale.length) {
  console.error(`Out of date: ${stale.join(", ")}. Run "npm run pages".`);
  process.exit(1);
}
console.log(check ? "Pages are up to date." : `${stale.length} files written.`);
