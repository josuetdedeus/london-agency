# Decisions

These were made without asking the owner, at the owner's request. Each can be undone.

## Name and look

**DROVE HOMES, one line of capitals.** H, M and S are drawn to match the other letters. A drove is an old word for animals walked along a road together. The name is a working one and sits in `settings.json`. We have not checked it against trademark registers.

**The two doors stay for the browser tab,** where ten letters would be a smudge. The name at every size is in `design/logo.html`.

**Why London and the West.** The Hampstead Heath Act of 29 June 1871 saved the Heath from building. Yellowstone became the first national park on 1 March 1872. The four sources are on About this site. We know them from search extracts and could not open the full pages. No house is said to be beside protected land unless its record says so.

**"Homes at the edge of the wild".** We also tried "Old houses beside wild land" and "Homes where the wild was kept" in the page. Not every house is old, and the second needs the history before it makes sense.

**One site, ten pairs.** Each pair shares one thing that both records say, such as water, a library or a road that closes. London and England are always on the left. The list is `data/pairs.json`.

**Six pairs on the home page and ten on the Houses page.** Ten full-width moments made the home page longer than anyone would scroll.

**One grade over the photographs, none over the film.** The grade is a few percent of colour and contrast in CSS. On a playing 4K film it cost frames and turned gold to olive.

**4K where the file allows it.** A desk starts with the 3840 file. A clip whose 4K file averages more than 35 Mbit/s starts at 2560. A phone starts at 2560 for a full screen and 1280 for a small one. A desk never goes below 2560.

**Lost frames are judged slowly.** The first two seconds of a clip, a hidden tab and a loading page are not counted. Two clips in a row must lose more than a quarter of their frames before the size goes down by one, and good clips bring it back. Nothing is stored. The code is `site/js/film-size.js`. The speed that the browser reports for the line is not used, because it is a guess.

**A cut is one clip fading into the next.** Both play for 1.6 seconds. If the next clip is not ready, the first one goes on. `tests/browser/motion.test.mjs` plays flat grey clips and measures every frame, so a cut can never dip.

**Photographs whose width we did not know are taken as 3840.** The user measured the smaller originals by house, and said that the rest are at least that wide.

**Film at the top of two houses only:** Sage Flat and Cottonwood Fork. Those clips are true to the house. Small Hours had a fire, and no good 4K clip of one was found, so it opens on its own photograph.

**The three facts of a house sit with its one sentence,** on green beside a picture. The brief put them after the pictures, where they left most of a screen empty.

**The split says three things.** London and The West, then a library and a horse, then a front door and a fire.

**The film opens on a sunrise,** then takes turns between London and the West: mansion houses, the Tetons, a London park, a misty valley, a rider. Six cuts of five to six seconds, with six fine lines to choose from.

**The shade for the bar is part of the bar.** Painted on the pictures, it stayed as a dark band when the bar had gone. The ending film carries no white words, so the bar over it is off-white.

**The letter has no history in it.** Hampstead Heath and Yellowstone are on About this site only, and Ask points there. The three lines are the user's, in `data/brand/note.json`.

**A photograph is asked for a little larger than its space.** Chrome may choose the next file down when it is close, so `sizes` adds 13 percent and the files are 25 percent apart.

**The shade behind white words is a neutral dark,** because a green one turned gold to olive.

**Dark Timber shows its whole picture.** In a wide window the photograph stands at full height on the right and melts into a soft copy of its own edge, with the name on the soft part. Cropped to the window, it lost the porch.

**The library title never leaves the screen.** On a desk it travels with the pictures and is whole at each end. On a phone it stands still above them.

**The last landscape ends the home page only.** It stands still and sharp while the green comes up over it. Other pages end with the name and the links.

**A house opens in full light.** Only its name has a shade behind it, dark enough for white words over a pure white picture. A dark photograph gets less.

**Two of the ten pairs on the Houses page meet edge to edge,** with their words across them. The other pictures there are lower than they were, so the page is shorter.

**One pair goes past sideways.** The library and the view move from side to side while the page is held still, so the pairs do not all have one shape. With less motion switched on, it stands still.

**The list says "London and England".** The brief asked for London. Four of the ten are in Norfolk, Suffolk, Oxfordshire and Rutland, and a buyer would call them that. The menu and the home page still say London.

**One bar on top, and no line down the page.** The line began at the rail and had nothing to start from without it. The bar goes up while the page is read and is back at the first move the other way. Pause and Sound are at the foot of every page, and beside the film where one opens the page.

**Find your house always shows houses.** If nothing fits, it shows the nearest three and says what each one misses. Each house that fits says which wishes it meets.

**The Narrow House shows its timber model among its pictures.** It has one photograph, because two others had paintings in them and the challenge bans third-party artwork.

**The parts of a house are closed until opened.** Without JavaScript they are all open, and they all print.

**The sound follows the side.** Rain for a house in town, a slow guitar for one in the West, a little of both on the home page. It is off until pressed.

**Keeping a list of houses went.** It needed a page, a button on every house and a sentence to explain it. Comparing two houses and planning a day are still there. Ask does both.

**The rate of 1.30 dollars to the pound** is fixed for the demonstration and used only to weigh houses priced in two currencies.

## The records

**The records keep their gaps.** No record gives a well's depth and few give a wiring test. The gaps stay, because real records have them.

**The yearly cost is only what is on file.** Two houses have no price for insurance, and the page says so under the total.

**A national park barn is not the ranch's barn.** Two of Sage Flat's pictures show Grand Teton National Park, and both captions say so.

**Lodgepole Camp's first picture is always one fixed part of the photograph.** It leaves out flagpoles, a path, a fence and a sign. The crop is the `rect` in `data/photos.json`.

## The assistant

**No key needed.** Most visitors have no AI key. Without one, a reader written for this site stands where the model would, inside the official runtime, so the same tools and the same confirmation apply. The panel says which of the two is answering.

**It says once that this is a demonstration.** The first message says so, and answers do not repeat it. A question about what we suggest, or what a sum will buy, searches all twenty houses and shows a picture of each one it names. It says it again when somebody wants to buy, asks if a house is real or asks for a viewing. The records it reads still carry the label.

**Two agents.** The second explains words such as fee simple or Grade II\*. It has no house facts and no tools, so it cannot be used to make a claim about a house.

**The assistant starts by itself, once the page is quiet.** The official check opens a page, touches nothing and expects a running assistant. It is fetched last, after everything a reader needs.

**Silence beats a near answer.** The reader without a key needs a line that holds the subject of the question. It will sometimes say that a record is silent when a clever reader would have found something.

**Viewings respect the light and the road.** Sunset is worked out from the house's place and the date, with no outside service.

## Privacy

**The answers can still be guessed at.** The assistant is told which houses fit, and someone could work out a range from that.

**Level access is a hard requirement and is not repeated.** If a visitor ticks it, houses without it are removed. The assistant is not told why, because the reason may be about health.

**The assistant hears the same facts about a house whatever the visitor ticked.** The first version gave reasons, and the reasons gave the visitor away. A test holds the rule.

**The privacy warning waits for an outside AI.** With no AI connected nothing is sent, so the panel says that quietly and answers the question.

**Every message to a visitor's AI passes one check on its way out,** typed or filled in on a form.

## Second Reading

**The buyer gets a site of their own.** It is on another address and works for the buyer. It finds the gaps in a record, and it shows a visitor's private answers being refused to somebody who really asks. It keeps its own plain, typed look, because it is meant to be somebody else's site.

**It is served on `localhost` and the agencies on `127.0.0.1`.** A browser treats those as two places, so a key saved on one site is not sent to the other.
