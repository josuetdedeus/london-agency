# Working on this repository

A static site for a made-up estate agency, Droveway: twenty demonstration houses in two designs. Plain HTML, CSS and JavaScript. Visitors need no build step; pages are generated ahead of time and committed.

## Commands

- `npm start`: serve and open the site. `PORT=8123 npm start -- --quiet` for a fixed port and no browser.
- `npm run build`: rebuild the pages and the agent network. Needs `npm run setup` once.
- `npm run adviser`: rebuild the buyer's site's agent network after a change to `adviser/second_reading.hocon`.
- `node community/make-site.mjs community/example-listings.csv --name "Harbour & Fell" --out community/example-site --no-runtime --replace`: rebuild the kit's example after a change to `community/template/`. Copy `reader.js` to `adviser/` too.
- `npm test`, `npm run test:browser`: run both before you push.
- `npm run conformance -- http://127.0.0.1:8123/ --local-site --scripted-only`: the official check.
- `node scripts/stills.mjs [house-id]`: redraw model stills and share cards after a plan changes.

## Rules

- Never commit an API key.
- `site/runtime/` is the official runtime at the commit named in `scripts/setup.sh`. Never edit it.
- Never edit generated files by hand: `site/**/*.html`, `site/houses.json`, `site/*.network.json`, `site/agent-mcp.json`, `site/.well-known/`, `site/bridge/action-bridge.html`, `site/bridge/agent-manifest.json`, `PHOTO_CREDITS.md`. Change `data/`, `scripts/templates/`, `settings.json` or `site/droveway.hocon`, then build.
- `request_viewing` keeps `effect: "irreversible"`, so the browser always asks first.
- The private brief (`site/js/brief.js`) is read in the page only. `told()` is the single thing the assistant may see. If you change it, add a test.
- Only the three reads in `site/js/shared-reads.js` are shared with other sites. Keep it so.
- The manifest's description and sample queries must equal the ones in `droveway.hocon`.

## Words

British English in both designs, with US units and dollars for western houses. No em dashes, no sales adjectives, no "not just this but that". `tests/repo.test.mjs` holds the list. Every house page says that the house is a demonstration and that the photographs show other homes. Every fact has a source and a date. Do not invent real people, streets, architects or events.

## Pictures

Only real photographs from Unsplash, loaded from its own address, cropped by address and never recoloured. Each has a photographer and a link in `data/photos.json`. One photograph belongs to one house.
