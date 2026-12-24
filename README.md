# Droveway

A demonstration estate agency with twenty made-up houses: ten in London and the English country, ten in Montana and Wyoming. Every house has its drawbacks written down. The first is under its price in the list of houses, and the rest are on its own page. Nothing is for sale.

It is an entry for the Open Agentic Web Challenge.

## Look at it

You need [Node](https://nodejs.org) 22 or later. There is nothing to install or build.

- **Windows:** double-click `Start site.bat`.
- **Anything else:** run this in the folder.

```bash
npm start
```

The site opens in your browser. London is at the front door and The West is at `/west/`. A small switch at the top of every page moves between them and keeps you on the same house.

## What is unusual about it

**The private brief.** You tell the page what you could pay, why you are moving and what you will not put up with. Code in the page weighs the houses. The assistant is told only which houses fit, with a fixed set of public facts about each. Both home pages show the two sides at work: write on the left and read what the assistant hears on the right. Once you connect your own AI, the page checks each message on its way out, typed or filled in on a form, and asks before it sends a figure or a common private phrase. With no AI connected, nothing is sent at all. It cannot catch every way of saying such a thing. A page called *What has left this page* lists every request made to another computer since you opened the tab.

**Records that admit what they do not know.** Each fact has a source and a month. When a record is silent, the assistant says "The record does not say" and offers to have it asked at the viewing.

**One set of measurements.** The floor plan, the room list, the floor area and the timber model of each house are drawn from the same numbers, so they cannot disagree with one another.

**Other sites' assistants can ask questions.** Three public reads are shared through the official bridge: search, read and compare. The page at `/agents/` lets you put those questions through the same bridge, along with two that it refuses.

**A site that works for the buyer does ask.** *Second Reading* is a second small site on its own address. It reads a house's record through the bridge, checks it against eighteen questions a careful buyer asks, and prints what the record leaves out. Its assistant can hand a question to Droveway's own assistant, after showing you the exact words. It then asks for your private brief, and you can watch it be refused. `npm start` opens it beside the main site, and every house page links to it.

**Another agency can use it.** [community/](community/) turns any listings spreadsheet into a working site by the same rules.

## The assistant

It runs on the official Agentic Web runtime, copied without changes into `site/runtime`. The network is written in [site/droveway.hocon](site/droveway.hocon). It has two agents: the office, and a terms desk that explains words such as *freehold* and *water right* to buyers from another country.

It works without a key. In that mode a small reader written for this site stands in for the AI model, inside the same runtime, and answers from the records. It follows a conversation, reads "without" and "doesn't", and takes a viewing request over several messages. It is a set of rules, so an unusual question can still puzzle it, and then it says so. With your own key it uses the model you choose. The key goes only to that provider.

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
| `data/photos.json` | The photographs, with credits. |
| `settings.json` | The name, and whether to show both sides or one. |
| `site/` | The finished site. Any static host can serve it. |
| `scripts/` | Builds the pages, starts the local server, makes the stills and the sound. |
| `community/` | The record format, the script for other agencies, and an example site it made. |
| `adviser/` | Second Reading, the buyer's site. |

To keep one side only, set `"show"` in `settings.json` to `"london"` or `"west"` and run `npm run build`. That side moves to the front door and the switch goes.

## Putting the three sites online

`site/`, `adviser/` and `community/example-site/` each need an address of their own. The last two borrow `site/runtime` when run here, so copy that folder into each before you upload it. Then write the real addresses in three places:

- `site/neighbours.json`, as `{"adviser": "https://…/"}`. Leave it as `{}` and the links to the adviser stay hidden.
- `adviser/agencies.json`, and `allowed_peers` in `adviser/agent-manifest.json`.
- The partner addresses in `adviser/second_reading.hocon`. Then run `npm run adviser`.

## Credits

The photographs are from Unsplash and are credited in [PHOTO_CREDITS.md](PHOTO_CREDITS.md) and on the site. They show other real homes. The typefaces are under the SIL Open Font License, in `site/fonts/OFL.txt`. The models use [three.js](https://threejs.org), under the MIT licence. The music and the rain were made for this site by `scripts/sound.py`.
