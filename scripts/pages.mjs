// Builds every page of both takes from data/ and the templates. The pages are committed, so
// nobody needs this script to run the site. Run it with "npm run pages".
//   node scripts/pages.mjs [--check]
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";

import * as london from "./templates/london.mjs";
import { frame } from "./templates/parts.mjs";
import { home } from "./templates/home.mjs";
import { find } from "./templates/find.mjs";
import { about } from "./templates/about.mjs";
import { DOORS, wordmark } from "./templates/brand.mjs";
import * as west from "./templates/west.mjs";
import { esc, PHOTO_NOTE } from "./templates/shared.mjs";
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
// The pages that have not been rebuilt yet still use the two old designs and the old name.
const site = { name: "Droveway", descriptor: { london: "Estate Agents", west: "Real Estate" }, show: "both", otherTypeAndColour: false };
// With one side only, that side takes the front door and the other is not built.
const TAKES = { both: [[london, west], [west, london]], london: [[london, west]], west: [[west, london]] }[site.show];
// Printed apostrophes in the words of a page. Tags, scripts and the exact text the assistant is given stay as they are.
const curled = html => html.split(/(<(?:pre|script|style|textarea)[\s\S]*?<\/(?:pre|script|style|textarea)>|<[^>]+>)/).map((part, i) => i % 2 ? part : part.replace(/([A-Za-z])'(?=[A-Za-z\s.,;:?!)]|$)/g, "$1\u2019")).join("");
const pageAt = (path, html) => {
  let text = site.otherTypeAndColour ? html : html.replaceAll("<span data-options></span>", "");
  if (site.show === "west") {
    path = path.replace(/^west\//, "");
    text = text.replace(/(href|data-twin)="\/west\//g, '$1="/');
  }
  write(path, curled(text));
};
if (site.show !== "both" && !check) {
  rmSync(new URL("site/west/", root), { recursive: true, force: true });
}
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

function page(take, { path, title, description, main, twin, status, image }) {
  const { before, after } = take.shell({ page: { path }, houses, site, twin: site.show === "both" ? twin : null });
  return `<!doctype html>
<html lang="en-GB" data-take="${take.id}" data-base="${site.show === "west" ? "/" : take.root}">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${CSP}">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="theme-color" content="${take.theme}">
<meta name="color-scheme" content="dark">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${site.url ?? ""}/share/${image ?? take.id}.jpg">
<meta property="og:type" content="website">
<meta name="twitter:card" content="summary_large_image">
${status ? '<meta name="robots" content="noindex">\n' : ""}<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://images.unsplash.com">
<link rel="preload" href="/fonts/${take.id}-text.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/css/shared.css">
<link rel="stylesheet" href="/css/${take.id}.css">
<link rel="stylesheet" href="/css/print.css" media="print">
<script src="/js/early.js"></script>
<script type="module" src="/js/app.js"></script>
</head>
<body>
<a class="skip" href="#main">Skip to the page</a>
${before}
<main id="main" tabindex="-1">
${main}
</main>
${after}
<aside class="office" id="office" aria-labelledby="office-title" hidden>
  <div class="office-top"><h2 id="office-title">${take.id === "london" ? "Ask the office" : "Ask"}</h2><button type="button" class="plain" data-close-office>Close</button></div>
  <p class="office-note" data-office-note>Reading the records.</p>
  <div class="office-warn" data-office-warn role="alertdialog" aria-labelledby="warn-title" aria-describedby="warn-text" hidden></div>
  <div id="agent-app"><div data-ns-slot="header"></div><div data-ns-slot="chat"></div><div data-ns-slot="agents"></div>
  <details class="office-key"><summary>Use your own AI model</summary><p>Optional. The office works without one. If you add a key, what you type here and the public records it reads go to the provider you choose. The key stays in this browser.</p><div data-ns-slot="settings"></div></details></div>
  <p class="office-foot"><a href="${take.root}left/">See what has left this page</a></p>
</aside>
<div class="offline" data-offline role="status" hidden>You are offline. The text still works. The photographs will return when you reconnect.</div>
</body>
</html>
`;
}

/** A page of the one design. */
function sheet({ path, title, description, main, status, image }) {
  const { before, after } = frame({ site: brand, houses });
  return `<!doctype html>
<html lang="en-GB" data-site="drove" data-base="/">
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
const heavy = wordmark(19);
write("brand/name-heavy.svg", `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${heavy.width} 100" preserveAspectRatio="none">${heavy.parts}</svg>\n`);
write("favicon.svg", `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 124"><style>path{fill:#2c3d2f}@media (prefers-color-scheme:dark){path{fill:#f6f1e9}}</style><path transform="translate(0 12)" d="${DOORS}"/></svg>\n`);
write("index.html", curled(sheet({ path: "/", title: `${brand.name} ${brand.descriptor}`, description: "Houses in London and the English country, and houses a long way from it in Montana and Wyoming. A demonstration. The houses are not for sale.", main: home({ houses, pools }) })));

const slim = ({ url, rect, by, credit, alt, caption, room, ratio, tone, id }) => ({ id, url, rect, by, credit, alt, caption, room, ratio, tone });
write("houses.json", `${JSON.stringify({ about: "The demonstration houses of Droveway. All fictional. Built from data/houses by scripts/pages.mjs.", photoNote: PHOTO_NOTE, houses: houses.map(house => ({ ...house, photos: house.photos.map(slim) })) })}\n`);

const names = Object.fromEntries(houses.map(house => [house.id, house.name]));
const photos = Object.entries(library).filter(([, item]) => item.house || USED_POOL().has(item.url)).map(([, item]) => ({ ...item, on: names[item.house] }));
function USED_POOL() {
  const html = [london, west].map(take => take.home({ houses, pools })).join("");
  return new Set(Object.values(pools).filter(item => html.includes(item.url)).map(item => item.url));
}

const creditFile = `# Photograph credits

Every photograph on this site comes from Unsplash and is used under its free licence (https://unsplash.com/license).
They show other real homes and places. None shows a house described here, because those houses are made up.
They are cropped to fit and are otherwise unaltered. The site loads them from Unsplash's own servers.
This file is written by scripts/pages.mjs from data/photos.json. The site's own credits page lists the same pictures.

| Used for | Photographer | What it shows | File |
|---|---|---|---|
${photos.map(photo => `| ${photo.on ?? "Home pages"} | [${photo.by}](${photo.credit}) | ${photo.alt} | ${photo.url} |`).join("\n")}
`;
write("../PHOTO_CREDITS.md", creditFile);

write("find/index.html", curled(sheet({ path: "/find/", title: `Find your house, ${brand.name}`, description: "Say what you can spend and what matters. Your answers stay on this device.", main: find() })));
write("about/index.html", curled(sheet({ path: "/about/", title: `About this site, ${brand.name}`, description: `${brand.name} is a demonstration. The houses are made up and not for sale.`, main: about({ site: brand, photos }) })));

const PAGES = [
  ["", "home", null, "Twenty demonstration houses in London, the English country, Montana and Wyoming, each with its drawbacks on record. Not for sale."],
  ["houses/", "index", "The houses", "All twenty demonstration houses, with prices, places and plans."],
  ["compare/", "compare", "Two houses, side by side", "Compare two demonstration houses fact by fact, drawbacks included."],
  ["brief/", "brief", "The private brief", "Weigh the houses against your own terms. Your answers never leave your browser."],
  ["day/", "day", "A day of viewings", "Put up to three houses into a sensible day."],
  ["kept/", "kept", "Kept houses", "The houses you have kept in this browser."],
  ["left/", "left", "What has left this page", "Every request this page has made to another computer, and what was in it."],
  ["agents/", "agents", "For other assistants", "The three questions another site's assistant may put to these houses, to try here."],
  ["colophon/", "colophon", "Colophon and credits", "How the site is made, and who took the photographs."],
];
for (const [take, other] of TAKES) {
  const base = take.root.slice(1);
  for (const [path, build, title, description] of PAGES) {
    if (build === "home" && take === london) continue;
    pageAt(`${base}${path}index.html`, page(take, {
      path: `${take.root}${path}`, twin: `${other.root}${path}`, description,
      title: build === "home" ? `${site.name} ${site.descriptor[take === west ? "west" : "london"]}` : `${title}, ${site.name}`,
      main: take[build]({ houses, pools, photos, site }),
    }));
  }
  houses.forEach((house, i) => {
    const same = houses.filter(item => item.office === house.office);
    const next = same[(same.indexOf(house) + 1) % same.length];
    pageAt(`${base}houses/${house.id}/index.html`, page(take, {
      path: `${take.root}houses/${house.id}/`, twin: `${other.root}houses/${house.id}/`,
      title: `${house.name}, ${house.place}. ${site.name}`, description: `${house.line} ${PHOTO_NOTE}`, image: house.id,
      main: take.house({ house, houses, next }),
    }));
  });
}
if (site.show !== "west") pageAt("404.html", page(london, { path: "/404", twin: "/west/", title: `Page missing, ${site.name}`, description: "This page does not exist.", main: london.missing(), status: 404 }));
if (site.show !== "london") pageAt("west/404.html", page(west, { path: "/west/404", twin: "/", title: `No road here, ${site.name}`, description: "This page does not exist.", main: west.missing(), status: 404 }));

if (check && stale.length) {
  console.error(`Out of date: ${stale.join(", ")}. Run "npm run pages".`);
  process.exit(1);
}
console.log(check ? "Pages are up to date." : `${stale.length} files written.`);
