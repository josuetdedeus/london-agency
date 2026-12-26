# Working on this repository

A static site for a made-up estate agency, Drove Homes: ten demonstration houses in London and England, paired with ten in Montana and Wyoming. One design. Plain HTML, CSS and JavaScript. Visitors need no build step; pages are generated ahead of time and committed.

## Commands

- `npm start`: serve and open the site. `PORT=8123 npm start -- --quiet` for a fixed port and no browser.
- `npm run build`: rebuild the pages and the agent network. Needs `npm run setup` once.
- `npm run adviser`: rebuild the buyer's site's agent network after a change to `adviser/second_reading.hocon`.
- `node community/make-site.mjs community/example-listings.csv --name "Harbour & Fell" --out community/example-site --no-runtime --replace`: rebuild the kit's example after a change to `community/template/`. Copy `reader.js` to `adviser/` too.
- `npm test`, `npm run test:browser`: run both before you push.
- `npm run conformance -- http://127.0.0.1:8123/ --local-site --scripted-only`: the official check.
- `node scripts/stills.mjs [house-id | cards | home]`: redraw model stills and share cards after a plan or a name changes. `node scripts/logo.mjs` redraws `design/logo.html`.

## Rules

- Never commit an API key.
- `site/runtime/` is the official runtime at the commit named in `scripts/setup.sh`. Never edit it.
- Never edit generated files by hand: `site/**/*.html`, `site/_redirects`, `site/houses.json`, `site/*.network.json`, `site/agent-mcp.json`, `site/.well-known/`, `site/bridge/action-bridge.html`, `site/bridge/agent-manifest.json`, `PHOTO_CREDITS.md`. Change `data/`, `scripts/templates/`, `settings.json` or `site/homes.hocon`, then build.
- The name lives in `settings.json` only. `scripts/pages.mjs` puts it everywhere else.
- `request_viewing` keeps `effect: "irreversible"`, so the browser always asks first.
- What a visitor writes in Find your house (`site/js/brief.js`) is read in the page only. `told()` is the single thing the assistant may see. If you change it, add a test.
- Only the three reads in `site/js/shared-reads.js` are shared with other sites. Keep it so.
- The manifest's description and sample queries must equal the ones in `homes.hocon`.

## Look

- Pictures first. The home page has fewer than 200 words, and a house page fewer than 60 before anything is opened. If a section feels full, take something out.
- London and England on the left, the West on the right, everywhere. The reason for the two places is 1871 and 1872, on About this site and nowhere else. Never say that a house is beside protected land unless its record does.
- Page off-white, deep green ink, one deep green, one sage, straw as the accent. Nothing else. The colour comes from the pictures.
- Blur is the signature, in two places: the foot of a full-width picture once the page has begun to move, and the bar. Never at rest, never between clips, never on words that somebody is reading. No more than those two over film that is playing.
- Nothing is in italics, in the site or in its documents. A headline in two parts uses the line break.
- The bar is clear over film and off-white over the page. Mark a full-width picture that reaches the top with `data-clear`. The shade for the bar is `.bar::after`, so it leaves with the bar. Never paint it on a picture.
- One curve (`--ease`) and two lengths (`--quick`, `--slow`). Animate transform and opacity only.
- White words over film need checking at the brightest frame, which means over pure white. `tests/browser/light.test.mjs` does it: `MEASURE=1` prints every figure. Shade goes behind words only, and the rest of a picture keeps its brightness.

## Words

Hotel plain: short, warm, exact. British English on both sides, with US units and dollars for western houses. No em dashes, no sales adjectives, no jokes, no explaining the website, no "not just this but that". `tests/repo.test.mjs` holds the list. The line at the foot of every page says that this is a demonstration, and the rest of that account is on About this site. Drawbacks live under Good to know and stay complete. Every fact has a source and a date. Do not invent real people, streets, architects or events.

## Pictures and film

Real photographs from Unsplash and clips from Pexels, loaded from their own addresses. Photographs have the one light grade in `site.css`. Film has none.

- **Film:** three files for each clip in `data/films.json`, 3840, 2560 and 1280 wide. A 4K file above 35 Mbit/s is left out by `parts.mjs`. `site/js/film-size.js` picks the size: on a desk never below 2560, and nothing is stored. A still is for the first paint only and never comes between two clips. A clip needs 1.6 seconds left after its `stay`, for the cross-fade.
- **Photographs:** `width` in `data/photos.json` is the width of the original, and nothing asks for more. Use `img()` or `picture()` with `fill`, the space the picture covers in vw and vh, so that `sizes` is true. To check one, read `w=` in `currentSrc`, because `naturalWidth` is in page pixels. `keep` and `fit` say which part to show.
- Each has its maker and a link in `data/photos.json` or `data/films.json`. One photograph belongs to one house. Never name a place for a clip unless `films.json` does.
