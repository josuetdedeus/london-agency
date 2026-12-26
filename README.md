# Drove Homes

Homes at the edge of the wild. In 1871 London saved Hampstead Heath from building, and in 1872 Yellowstone became the first national park. This demonstration estate agency pairs ten made-up houses in London and England with ten in Montana and Wyoming. Nothing is for sale.

It is an entry for the Open Agentic Web Challenge.

## Look at it

You need [Node](https://nodejs.org) 22 or later. There is nothing to install or build.

- **Windows:** double-click `Start site.bat`.
- **Anything else:** run this in the folder.

```bash
npm start
```

The site opens in your browser. The photographs and films come from Unsplash and Pexels, so the computer needs to be online to show them.

## What is unusual about it

**It is mostly pictures.** A house page shows fewer than sixty words until you open something. The record, the plans, the bills and the drawbacks are all there, folded, under Details, Floor plans and model, Running costs, Good to know and Nearby.

**Your answers stay with you.** In Find your house you say what you can spend, what matters and, if you like, why you are moving. Code in the page weighs the houses. The assistant is told only which houses fit, with the same public facts about each whatever you ticked. Once you connect your own AI, the page checks each message on its way out and asks before it sends a figure or a common private phrase. It cannot catch every way of saying such a thing. With no AI connected, nothing is sent at all. About this site shows the exact words the assistant is given and lists every request made to another computer since you opened the tab.

**Records that admit what they do not know.** Each fact has a source and a month. When a record is silent, the assistant says "The record does not say" and offers to have it asked at the viewing.

**One set of measurements.** The floor plan, the room list, the floor area and the timber model of each house are drawn from the same numbers, so they cannot disagree with one another.

**Other sites' assistants can ask questions.** Three public reads are shared through the official bridge: search, read and compare. About this site lets you put those questions through the same bridge, along with two that it refuses.

**A site that works for the buyer does ask.** Second Reading is a small site on its own address. It reads a house's record through the bridge, checks it against eighteen questions a careful buyer asks, and prints what the record leaves out. Its assistant can hand a question to ours after showing you the exact words. It then asks for your private answers, and you can watch it be refused. `npm start` opens it beside the main site.

**Another agency can use it.** [community/](community/) turns any listings spreadsheet into a working site by the same rules.

## The assistant

It runs on the official Agentic Web runtime, copied without changes into `site/runtime`. The network is written in [site/homes.hocon](site/homes.hocon). It has two agents: one that reads the records, and one that explains words such as freehold and water right to buyers from another country.

It works without a key. In that mode a small reader written for this site stands in for the AI model, inside the same runtime, and answers from the records. It follows a conversation, reads "without" and "doesn't", and takes a viewing request over several messages. It is a set of rules, so an unusual question can still puzzle it, and then it says so. With your own key it uses the model you choose. The key goes only to that provider.

## Three things to change in a minute

- **The name.** Edit `settings.json`, then run `npm run setup` once and `npm run build`. The wordmark is drawn from the letters of the name. `npm run adviser` puts the name into the buyer's site too.
- **The handwriting.** Save real handwriting as `data/brand/handwriting.svg`, or `handwriting.png` with a clear background, then run `npm run pages`. It takes the place of the drawn note on the home page.
- **The sound.** Replace `site/sound/town.m4a` (rain on a window) or `site/sound/far.m4a` (a slow guitar).

## Checks

```bash
npm test
```

```bash
npm run test:browser
```

The second needs Playwright. [conformance-report.txt](conformance-report.txt) is the output of the official conformance check. One step was skipped: a request to a real AI model, which needs a key and a network we did not have while building. Everything else passes.

## Where things are

| Path | What it is |
|---|---|
| `data/houses/` | The twenty records. Edit these, then run `npm run build`. |
| `data/pairs.json` | The ten pairs, and the line each one shares. |
| `data/photos.json`, `data/films.json` | The photographs and films, with credits. |
| `settings.json` | The name. |
| `site/` | The finished site. Any static host can serve it. |
| `scripts/` | Builds the pages, starts the local server, makes the stills, the logo and the sound. |
| `design/` | The plan, and the name at every size. |
| `community/` | The record format, the script for other agencies, and an example site it made. |
| `adviser/` | Second Reading, the buyer's site. |

## Putting the three sites online

`site/`, `adviser/` and `community/example-site/` each need an address of their own. The last two borrow `site/runtime` when run here, so copy that folder into each before you upload it. Then write the real addresses in three places:

- `site/neighbours.json`, as `{"adviser": "https://…/"}`. Leave it as `{}` and the links to the buyer's site stay hidden.
- `adviser/agencies.json`, and `allowed_peers` in `adviser/agent-manifest.json`.
- The partner addresses in `adviser/second_reading.hocon`. Then run `npm run adviser`.

Old addresses are in `site/_redirects`, in the form Cloudflare Pages reads.

## Credits

The photographs are from Unsplash and the films from Pexels. Each photographer and filmmaker is named under About this site, and the photographs are listed in [PHOTO_CREDITS.md](PHOTO_CREDITS.md). They show other real homes and places. The typefaces are under the SIL Open Font License, in `site/fonts/OFL.txt`. The models use [three.js](https://threejs.org), under the MIT licence. The guitar and the rain were made for this site by `scripts/sound.py`.
